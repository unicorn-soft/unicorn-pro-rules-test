import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { verifyNoFetchIf } from '../src/scriptlet-verifiers/no-fetch-if.js';

async function cases(type) {
    const file = new URL(
        `../src/filter/scriptlet/${type}.json`,
        import.meta.url
    );
    return JSON.parse(await readFile(file, 'utf8'));
}

test('set-constant 12번은 같은 속성의 고정 전후를 실제로 확인한다', async () => {
    const fixture = (await cases('set-constant')).find(({ id }) => id === '12');
    const source = fixture.target.match(/<script>([\s\S]*?)<\/script>/)[1];
    const unfiltered = {};
    runInNewContext(source, { window: unfiltered });
    assert.equal(unfiltered.set_typeMismatchResult.before, undefined);
    const filtered = { set_typeMismatchValue: 0 };
    runInNewContext(source, { window: filtered });
    assert.equal(
        JSON.stringify(filtered.set_typeMismatchResult),
        '{"before":0,"after":"site-value"}'
    );
});

test('no-fetch-if는 변경된 다른 문자열을 차단 성공으로 보지 않는다', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
    for (const body of ['', '다른 규칙이 바꾼 응답']) {
        globalThis.qaFetchResponse = body;
        let passed = false;
        verifyNoFetchIf(null, 'textBlocked:globalThis.qaFetchResponse', {
            dataset: {},
            toggleAttribute(name, active) {
                if (name === 'success') passed = active;
            },
        });
        t.mock.timers.tick(10000);
        assert.equal(passed, body === '');
    }
    delete globalThis.qaFetchResponse;
});
