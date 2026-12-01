import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
import {
    expectedValue,
    summarizeChecks,
    formatJSON,
    initializeResults,
    bindResult,
    recordObservation,
    setResultStatus,
    getTestResults,
} from '../src/test-results.js';
import { runWithPolling } from '../src/scriptlet-verifiers/polling.js';
import { verifyTrustedJsonEditRequest } from '../src/scriptlet-verifiers/trusted-json-edit-request.js';

function box() {
    const attributes = new Set();
    return {
        dataset: {},
        toggleAttribute(name, value) {
            value ? attributes.add(name) : attributes.delete(name);
        },
        setAttribute(name) {
            attributes.add(name);
        },
        removeAttribute(name) {
            attributes.delete(name);
        },
        hasAttribute(name) {
            return attributes.has(name);
        },
    };
}

test('대기·수동·실행 중 결과는 완료된 성공이나 실패로 집계하지 않는다', () => {
    assert.deepEqual(summarizeChecks([]), {
        executionStatus: 'pending',
        verdict: null,
    });
    const pass = { executionStatus: 'completed', verdict: 'pass' };
    assert.deepEqual(summarizeChecks([pass, { executionStatus: 'pending' }]), {
        executionStatus: 'pending',
        verdict: null,
    });
    assert.deepEqual(summarizeChecks([pass, { executionStatus: 'running' }]), {
        executionStatus: 'running',
        verdict: null,
    });
    assert.deepEqual(summarizeChecks([pass, { executionStatus: 'manual' }]), {
        executionStatus: 'manual',
        verdict: null,
    });
    assert.equal(summarizeChecks([pass, pass]).verdict, 'pass');
    assert.equal(
        summarizeChecks([
            pass,
            { executionStatus: 'completed', verdict: 'fail' },
        ]).verdict,
        'fail'
    );
});

test('기대값은 JSON 내부의 콜론, 빈 문자열, undefined를 구분한다', () => {
    assert.deepEqual(
        expectedValue('jsonEquals:window.result:{"url":"https://example.com"}'),
        { url: 'https://example.com' }
    );
    assert.equal(expectedValue('textBlocked:window.result'), '');
    assert.equal(
        expectedValue('cookieValue:sc_invalid:original:sc_basic:accepted'),
        'original'
    );
    assert.equal(
        expectedValue('storageValue:slsi_invalid:original:slsi_basic:accepted'),
        'original'
    );
    assert.deepEqual(expectedValue('equals:window.result:undefined'), {
        type: 'undefined',
    });
});

test('시험 대상 JSON.stringify가 내보낼 결과를 변조하지 못한다', () => {
    const original = JSON.stringify;
    try {
        JSON.stringify = () => 'modified';
        assert.equal(JSON.parse(formatJSON({ isAd: true })).isAd, true);
    } finally {
        JSON.stringify = original;
    }
});

test('카드 관찰 행과 판정은 JSON과 일치한다', (t) => {
    const element = () => ({
        ...box(),
        children: [],
        append(...children) {
            this.children.push(...children);
        },
        appendChild(child) {
            this.append(child);
        },
        insertBefore(child, sibling) {
            this.children.splice(this.children.indexOf(sibling), 0, child);
        },
        querySelector: () => null,
        insertCell() {
            const child = element();
            this.append(child);
            return child;
        },
        insertRow() {
            return this.insertCell();
        },
        createTHead() {
            return this.insertCell();
        },
        createTBody() {
            return this.insertCell();
        },
    });
    globalThis.document = { createElement: element };
    if (!globalThis.navigator) {
        globalThis.navigator = { userAgent: 'node' };
        t.after(() => {
            delete globalThis.navigator;
        });
    }
    t.after(() => {
        delete globalThis.document;
    });

    const verification =
        'jsonEquals:window.result:{"before":0,"after":"site-value"}';
    initializeResults('set-constant', [
        {
            id: '12',
            title: '숫자로 고정한 속성에 문자열 대입',
            scriptlet: 'set-constant',
            beforeValue: { before: { type: 'undefined' }, after: 'site-value' },
            verification,
        },
    ]);
    const section = element();
    section.id = 's_12';
    const title = element();
    const target = box();
    bindResult(section, [{ box: target, verification }], {
        titleBar: title,
        observations: [
            { label: '사이트 대입 전', key: 'before' },
            { label: '사이트 대입 후', key: 'after' },
        ],
    });
    const [panel, details] = section.children;
    const [status] = title.children;
    const [table, reason] = panel.children;
    assert.equal(status.textContent, '실행 대기');
    const [, subject, fullJSON] = details.children;
    assert.equal(details.children.length, 3);
    assert.equal(
        subject.children[1].textContent,
        '숫자로 고정한 속성에 문자열 대입'
    );
    assert.equal(subject.children[3].textContent, 'window.result');
    const rows = () =>
        table.children[1].children.map((row) =>
            row.children.map((cell) => cell.textContent)
        );
    assert.deepEqual(rows(), [
        ['사이트 대입 전', '0', '측정 전'],
        ['사이트 대입 후', '"site-value"', '측정 전'],
    ]);

    recordObservation(target, { before: undefined, after: 'site-value' });
    setResultStatus(target, 'fail');
    assert.deepEqual(rows(), [
        ['사이트 대입 전', '0', 'undefined'],
        ['사이트 대입 후', '"site-value"', '"site-value"'],
    ]);
    assert.equal(status.textContent, '실패');
    assert.equal(
        reason.textContent,
        '기대값과 다름 · 사이트 대입 전 (기대 0, 실제 undefined)'
    );
    const result = getTestResults().results[0];
    assert.equal(fullJSON.textContent, formatJSON(result));

    recordObservation(target, { before: 0, after: 'site-value' });
    setResultStatus(target, 'success');
    assert.equal(status.textContent, '성공');
    assert.equal(reason.hidden, true);
    assert.equal(section.dataset.verdict, 'pass');
    assert.equal(getTestResults().results[0].verdict, 'pass');
    assert.equal(
        getTestResults().results[0].reason,
        '기대값 확인 · 사이트 대입 전, 사이트 대입 후'
    );
    assert.equal(rows()[0][2], '0');

    setResultStatus(target, 'success', '규칙 실행과 대조값 유지 확인');
    assert.equal(reason.hidden, false);
    assert.equal(reason.textContent, '규칙 실행과 대조값 유지 확인');
});

test('폴링은 성공 후 타임아웃으로 뒤집히지 않는다', async () => {
    const parentBox = box();
    runWithPolling(() => true, { parentBox, interval: 1, timeout: 10 });
    await delay(25);
    assert.equal(parentBox.dataset.status, 'success');
    assert.equal(parentBox.hasAttribute('success'), true);
});

test('시간 초과와 실행 오류는 실패를 기록한다', async () => {
    const timeout = box();
    const error = box();
    runWithPolling(() => false, {
        parentBox: timeout,
        interval: 1,
        timeout: 10,
    });
    runWithPolling(
        () => {
            throw new Error('실행 오류');
        },
        { parentBox: error }
    );
    await delay(25);
    assert.equal(timeout.dataset.status, 'fail');
    assert.equal(error.dataset.status, 'fail');
});

test('공통 요청 JSON 검증기는 객체 키 순서와 무관하게 비교한다', (t) => {
    const parentBox = box();
    globalThis.qaRequestBody = { nested: { b: 2, a: 1 }, array: [1, 2] };
    t.after(() => delete globalThis.qaRequestBody);
    verifyTrustedJsonEditRequest(
        'jsonEquals:globalThis.qaRequestBody:{"array":[1,2],"nested":{"a":1,"b":2}}',
        parentBox
    );
    assert.equal(parentBox.dataset.status, 'success');
});
