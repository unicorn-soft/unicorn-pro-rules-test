// JSON.stringify 자체를 시험하는 규칙이 결과 기록과 내보내기를 바꾸지 않게 한다.
let stringify = JSON.stringify;
let parse = JSON.parse;
if (typeof document !== 'undefined') {
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.setAttribute('sandbox', 'allow-same-origin');
    document.documentElement.appendChild(frame);
    stringify = frame.contentWindow.JSON.stringify;
    parse = frame.contentWindow.JSON.parse;
    frame.remove();
}

const results = new Map();
const bindings = new WeakMap();
const views = new Map();
let category = '';
let configuration = {};
let overview;

export function formatJSON(value) {
    return stringify(value, null, 2);
}

function snapshot(value) {
    const seen = new WeakSet();
    try {
        return parse(
            stringify(value, (_, item) => {
                if (item === undefined) return { type: 'undefined' };
                if (typeof item === 'function')
                    return { type: 'function', name: item.name };
                if (typeof item === 'bigint')
                    return { type: 'bigint', value: String(item) };
                if (typeof item === 'number' && !Number.isFinite(item))
                    return { type: 'number', value: String(item) };
                if (item instanceof ArrayBuffer)
                    return { type: 'ArrayBuffer', byteLength: item.byteLength };
                if (typeof Blob !== 'undefined' && item instanceof Blob)
                    return {
                        type: 'Blob',
                        size: item.size,
                        mimeType: item.type,
                    };
                if (typeof Document !== 'undefined' && item instanceof Document)
                    return {
                        type: 'Document',
                        text: item.body?.textContent ?? '',
                    };
                if (item && typeof item === 'object') {
                    if (seen.has(item)) return { type: 'circular' };
                    seen.add(item);
                }
                return item;
            })
        );
    } catch (error) {
        return { type: 'unavailable', reason: error.message };
    }
}

export function expectedValue(verification = '') {
    const [type, , ...parts] = verification.split(':');
    const expected = parts.join(':');
    if (type === 'textBlocked') return '';
    if (type === 'cookieValue' || type === 'storageValue') return parts[0] ?? '';
    if (type === 'arrayEmpty') return [];
    if (type === 'objectEmpty') return {};
    if (type === 'textBlockedEmpty') return 'responseType에 맞는 빈 응답';
    if (type === 'textBlockedRandom') return '원본과 다른 1~10자리 영숫자';
    if (type === 'surrogateLoaded')
        return '원본과 다른 비어 있지 않은 대체 응답';
    if (type === 'jsonEquals' || type === 'equals' || type === 'functionCall') {
        if (expected === 'undefined') return snapshot(undefined);
        try {
            return parse(expected);
        } catch (error) {}
    }
    return expected;
}

export function summarizeChecks(checks) {
    if (checks.length === 0)
        return { executionStatus: 'pending', verdict: null };
    const executionStatus = checks.some((c) => c.executionStatus === 'running')
        ? 'running'
        : checks.some((c) => c.executionStatus === 'pending')
          ? 'pending'
          : checks.some((c) => c.executionStatus === 'manual')
            ? 'manual'
            : 'completed';
    return {
        executionStatus,
        verdict:
            executionStatus === 'completed'
                ? checks.every((c) => c.verdict === 'pass')
                    ? 'pass'
                    : 'fail'
                : null,
    };
}

export function initializeResults(type, cases, context = {}) {
    category = type;
    configuration = snapshot(context);
    results.clear();
    views.clear();
    overview = undefined;
    for (const item of cases) {
        const exception = item.knownException;
        const beforeDefined =
            item.scriptlet &&
            Object.prototype.hasOwnProperty.call(item, 'beforeValue');
        results.set(String(item.id), {
            id: String(item.id),
            category: type,
            title: item.title,
            executionStatus: 'pending',
            verdict: null,
            actual: null,
            ...(item.scriptlet
                ? {
                      before: beforeDefined ? snapshot(item.beforeValue) : null,
                      beforeDefined,
                  }
                : {}),
            expected: expectedValue(item.verification),
            reason: '실행 대기',
            knownException: exception
                ? {
                      ...exception,
                      applies: exception.platforms.some((platform) =>
                          navigator.userAgent.includes(platform)
                      ),
                  }
                : null,
            checks: [],
        });
    }
}

export function bindResult(section, boxes, { titleBar, details, observations }) {
    const result = results.get(section.id.slice(2));
    if (!result) return;
    const panel = document.createElement('div');
    panel.className = 'test-result';
    const status = document.createElement('span');
    status.className = 'result-status';
    status.setAttribute('role', 'status');
    titleBar.appendChild(status);
    const reason = document.createElement('p');
    const table = document.createElement('table');
    table.className = 'result-table';
    const headers = table.createTHead().insertRow();
    for (const heading of ['관찰 항목', '기대값', '실제값']) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = heading;
        headers.appendChild(th);
    }
    const body = table.createTBody();
    details ??= section.querySelector('.case-details');
    if (!details) {
        details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = '결과 상세';
        details.appendChild(summary);
        section.appendChild(details);
    }
    const subject = document.createElement('p');
    subject.className = 'json-result-subject';
    const subjectLabel = document.createElement('strong');
    subjectLabel.textContent =
        observations?.length === 1 ? observations[0].label : result.title;
    subject.append('규칙을 적용한 뒤 확인할 값 ', subjectLabel);
    const targets = [
        ...new Set(
            boxes
                .map(({ verification }) => verification?.split(':')[1])
                .filter(Boolean)
        ),
    ];
    if (targets.length) {
        const identifier = document.createElement('code');
        identifier.textContent = targets.join(', ');
        subject.append(' (', identifier, ')');
    }

    const pre = document.createElement('pre');
    pre.setAttribute('aria-label', '전체 결과 JSON');
    details.append(subject, pre);
    panel.append(table, reason);
    section.insertBefore(
        panel,
        section.querySelector('.content-row') ?? details
    );
    const rows = [];
    views.set(result.id, { section, status, reason, pre, rows });
    boxes.forEach(({ box, name = 'result', verification, label }) => {
        const check = {
            name,
            executionStatus: 'pending',
            verdict: null,
            actual: null,
            expected: expectedValue(verification),
            reason: '실행 대기',
        };
        result.checks.push(check);
        bindings.set(box, { result, check, observations });
        const items = observations ?? [
            { label: label ?? (verification?.split(':')[1] || '수동 확인') },
        ];
        items.forEach(({ label: rowLabel, key }) => {
            const row = body.insertRow();
            const heading = document.createElement('th');
            heading.scope = 'row';
            heading.textContent = rowLabel;
            row.appendChild(heading);
            rows.push({
                check,
                key,
                expected: row.insertCell(),
                actual: row.insertCell(),
            });
        });
    });
    render(result);
}

function observationValue(value, key) {
    return key === undefined ? value : value?.[key];
}

function formatObservation(value) {
    if (value === undefined) return '기록 없음';
    if (value?.type === 'undefined') return 'undefined';
    const text = stringify(value);
    return text.length > 88 ? text.slice(0, 88) + '…' : text;
}

function displayStatus(result) {
    return result.executionStatus === 'completed'
        ? result.verdict === 'pass'
            ? 'success'
            : 'fail'
        : result.executionStatus;
}

function render(result) {
    if (result.checks.length) {
        Object.assign(result, summarizeChecks(result.checks));
        result.actual =
            result.checks.length === 1
                ? result.checks[0].actual
                : Object.fromEntries(
                      result.checks.map((c) => [c.name, c.actual])
                  );
        result.expected =
            result.checks.length === 1
                ? result.checks[0].expected
                : Object.fromEntries(
                      result.checks.map((c) => [c.name, c.expected])
                  );
        result.reason = result.checks.map((c) => c.reason).join(' / ');
    }
    const view = views.get(result.id);
    if (!view) return;
    const status = displayStatus(result);
    const statusChanged = view.section.dataset.status !== status;
    view.section.dataset.status = status;
    view.section.dataset.executionStatus = result.executionStatus;
    view.section.dataset.verdict = result.verdict ?? 'none';
    const labels = {
        pending: '실행 대기',
        running: '검증 중',
        manual: '수동 확인 필요',
        success: '성공',
        fail: '실패',
    };
    const statusText = labels[status];
    if (view.status.textContent !== statusText)
        view.status.textContent = statusText;
    let reasonText = result.reason === statusText ? '' : result.reason;
    if (result.verdict === 'pass') {
        reasonText = result.checks
            .map((check) => check.reason)
            .filter(
                (reason) =>
                    reason !== '기대값과 일치' &&
                    !reason.startsWith('기대값 확인 · ')
            )
            .join(' / ');
    }
    if (result.knownException?.applies) {
        if (reasonText) reasonText += ' · ';
        reasonText += `공지 예외: ${result.knownException.reason}`;
    }
    view.reason.textContent = reasonText;
    view.reason.hidden = !reasonText;
    for (const { check, key, expected, actual } of view.rows) {
        const manual = check.executionStatus === 'manual' && key === undefined;
        expected.textContent =
            manual
                ? '설명 참조'
                : formatObservation(observationValue(check.expected, key));
        actual.textContent =
            manual
                ? '수동 확인'
                : !Object.hasOwn(check, 'error')
                  ? '측정 전'
                  : check.error
                    ? '조회 오류'
                    : formatObservation(observationValue(check.actual, key));
    }
    view.pre.textContent = formatJSON(result);
    if (statusChanged) renderResultOverview();
}

function observationReason(check, observations, status) {
    if (!observations || check.error || !Object.hasOwn(check, 'error')) return;
    if (status === 'success') {
        const labels = observations.map(({ label }) => label).join(', ');
        return `기대값 확인 · ${labels}`;
    }
    if (status === 'fail') {
        const differences = observations.flatMap(({ label, key }) => {
            const expected = observationValue(check.expected, key);
            const actual = observationValue(check.actual, key);
            if (stringify(expected) === stringify(actual)) return [];
            return `${label} (기대 ${formatObservation(expected)}, 실제 ${formatObservation(actual)})`;
        });
        if (differences.length)
            return `기대값과 다름 · ${differences.join(' / ')}`;
    }
}

export function recordObservation(box, actual, expected, error = null) {
    const binding = bindings.get(box);
    if (!binding) return;
    const observation = {
        actual: snapshot(actual),
        expected:
            expected === undefined
                ? binding.check.expected
                : snapshot(expected),
        error: error ? String(error.message ?? error) : null,
    };
    const key = stringify(observation);
    if (key === binding.observationKey) return;
    binding.observationKey = key;
    Object.assign(binding.check, observation);
    render(binding.result);
}

export function setResultStatus(
    box,
    status,
    reason,
    { keepVisible = false } = {}
) {
    if (!box) return;
    box.dataset.status = status;
    box.toggleAttribute('success', status === 'success' && !keepVisible);
    const binding = bindings.get(box);
    if (!binding) return;
    const executionStatus =
        status === 'success' || status === 'fail'
            ? 'completed'
            : status === 'unsupported'
              ? 'manual'
              : status;
    Object.assign(binding.check, {
        executionStatus,
        verdict:
            executionStatus === 'completed'
                ? status === 'success'
                    ? 'pass'
                    : 'fail'
                : null,
        reason:
            reason ??
            observationReason(binding.check, binding.observations, status) ??
            (status === 'success'
                ? '기대값과 일치'
                : status === 'fail'
                  ? `제한 시간 안에 조건을 만족하지 못함${binding.check.error ? ': ' + binding.check.error : ''}`
                  : '검증 중'),
    });
    render(binding.result);
}

export function recordStartupFailure(error) {
    for (const result of results.values()) {
        result.checks.length = 0;
        Object.assign(result, {
            executionStatus: 'pending',
            verdict: null,
            reason: `실행 환경 준비 실패: ${error.message}`,
        });
        render(result);
    }
}

export function getTestResults() {
    return parse(
        stringify({
            schemaVersion: 1,
            category,
            configuration,
            environment: navigator.userAgent,
            results: [...results.values()],
        })
    );
}

function renderResultOverview() {
    if (!overview) return;
    const { summary, empty, list } = overview;
    const counts = { success: 0, fail: 0, pending: 0, running: 0, manual: 0 };
    for (const result of results.values()) counts[displayStatus(result)]++;
    const text = [
        `성공 ${counts.success}`,
        `실패 ${counts.fail}`,
        `대기 ${counts.pending}`,
        `검증 중 ${counts.running}`,
        `수동 확인 ${counts.manual}`,
    ].join(' · ');
    if (summary.textContent !== text) summary.textContent = text;
    empty.hidden = !list.hasAttribute('data-failures-only') || counts.fail > 0;
}

export function addResultOverview(container, list) {
    const summary = document.createElement('p');
    summary.className = 'results-summary';
    summary.setAttribute('role', 'status');
    const filter = document.createElement('button');
    filter.type = 'button';
    filter.textContent = '실패만 보기';
    filter.setAttribute('aria-pressed', 'false');
    filter.addEventListener('click', () => {
        const filtered = list.toggleAttribute('data-failures-only');
        filter.setAttribute('aria-pressed', String(filtered));
        filter.textContent = filtered ? '모든 케이스 보기' : '실패만 보기';
        renderResultOverview();
    });
    const empty = document.createElement('p');
    empty.className = 'results-empty';
    empty.textContent = '현재 실패한 케이스가 없습니다.';
    overview = { summary, empty, list };
    container.append(summary, filter, empty);
    renderResultOverview();
}

export function addExportButton(container) {
    const button = document.createElement('button');
    button.type = 'button';
    button.id = 'exportResults';
    button.textContent = 'JSON 결과 내보내기';
    button.addEventListener('click', () => {
        const url = URL.createObjectURL(
            new Blob([formatJSON(getTestResults())], {
                type: 'application/json',
            })
        );
        const link = document.createElement('a');
        link.href = url;
        link.download = `${category}-results.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
    container.appendChild(button);
}
