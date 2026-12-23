import { worker } from './mocks/browser.js';
import './style/global.css';
import './style/test-page.css';
import testCase from './index.js';
import { createRuleString } from './utils/createRuleString.js';
import { createCase } from './test-case-target.js';
import { bindRuleListControls } from './test-rule-controls.js';
import {
    createCaseHeader,
    mountTestPage,
    mountScriptletCase,
    mountCosmeticCase,
} from './test-page-view.js';
import { verifyGlobalValue } from './scriptlet-verifiers/global-value-check.js';
import { verifyJsonPrune } from './scriptlet-verifiers/json-prune.js';
import { verifyTrustedReplaceBase } from './scriptlet-verifiers/trusted-replace.js';
import { verifyTrustedReplaceNodeText } from './scriptlet-verifiers/trusted-replace-node-text.js';
import { verifyNoXhrIf } from './scriptlet-verifiers/no-xhr-if.js';
import { verifyNoFetchIf } from './scriptlet-verifiers/no-fetch-if.js';
import { verifySpoofCss } from './scriptlet-verifiers/spoof-css.js';
import { verifyRemoveNodeText } from './scriptlet-verifiers/remove-node-text.js';
import { verifyTrustedJsonEditRequest } from './scriptlet-verifiers/trusted-json-edit-request.js';
import { verifyStorageCookie } from './scriptlet-verifiers/storage-cookie.js';
import {
    initializeResults,
    bindResult,
    setResultStatus,
    recordObservation,
    addExportButton,
    addResultOverview,
    getTestResults,
    recordStartupFailure,
} from './test-results.js';
import './style/test-results.css';

const STORAGE_COOKIE_TYPES = new Set([
    'set-cookie',
    'trusted-set-cookie',
    'set-local-storage-item',
    'trusted-set-local-storage-item',
]);

const COOKIE_VERIFICATION_TYPES = new Set([
    'cookieValue',
    'cookieTimeValue',
    'secureCookie',
    'cookieAttribute',
    'probeDontOverwriteCookie',
    'reloadCookie',
]);

const STORAGE_VERIFICATION_TYPES = new Set([
    'storageValue',
    'storageTimeValue',
    'reloadStorage',
]);

async function enableMocking() {
    if (location.pathname.endsWith('/extend-css-test.html')) return;

    // GitHub Pages(project pages)는 보통 /<repo>/ 경로에서 서비스됨.
    // MSW 기본값은 /mockServiceWorker.js 를 찾기 때문에, 현재 페이지 기준으로 url/scope를 명시한다.
    const serviceWorkerUrl = new URL(
        'mockServiceWorker.js',
        window.location.href
    ).pathname;
    const serviceWorkerScope = new URL('./', window.location.href).pathname;

    await worker.start({
        serviceWorker: {
            url: serviceWorkerUrl,
            options: {
                scope: serviceWorkerScope,
            },
        },
    });
}

(function () {
    const params = new URLSearchParams(location.search);
    const type = params.get('type');
    const currentCase = testCase[type];
    if (Array.isArray(currentCase) === false) return;
    if (params.has('storageProbe')) return;
    const isScriptlet = currentCase.some((c) => c.scriptlet);
    if (isScriptlet) {
        initializeResults(type, currentCase, {
            executionMode: 'product-rules',
        });
        window.getTestResults = getTestResults;
    }
    const activeRun = getActiveRun(type);
    renderRulesCopy(type, currentCase);
    const buildPage = () => {
        currentCase.forEach((c) => createTestSection(c, type, activeRun));
    };
    const failStartup = (error) => {
        const message = document.createElement('p');
        message.textContent = `테스트 준비 실패: ${error.message}`;
        document.body.appendChild(message);
        if (isScriptlet) recordStartupFailure(error);
    };
    if (
        STORAGE_COOKIE_TYPES.has(type) ||
        type === 'spoof-css' ||
        type === 'trusted-replace-node-text' ||
        type === 'remove-node-text'
    ) {
        buildPage();
    } else {
        enableMocking().then(buildPage).catch(failStartup);
    }

    if (navigator && navigator.clipboard) {
        window.copyId = null;
        document.addEventListener('click', (event) => {
            const el = event.target;
            if (
                el.classList.contains('filter-code') &&
                window.copyId === null
            ) {
                const textToCopy = el.textContent.trim();
                navigator.clipboard
                    .writeText(textToCopy)
                    .then(() => {
                        el.textContent = '복사 완료!';
                        window.copyId = setTimeout(() => {
                            el.textContent = textToCopy;
                            window.copyId = null;
                        }, 300);
                    })
                    .catch((err) => {});
            }
        });
    }
})();

function renderRulesCopy(type, currentCase) {
    if (!Array.isArray(currentCase) || currentCase.length === 0) return;

    const rules = [`! type : ${type}`];
    currentCase.forEach((c) => {
        const ruleString = createRuleString(c);
        if (ruleString) rules.push(ruleString);
    });
    const rulesText = rules.join('\n');

    const section = document.createElement('section');
    section.className = 'rules-copy-section';

    const title = document.createElement('h1');
    title.className = 'copy-title';
    title.textContent = `${type} 규칙 복사`;

    const desc = document.createElement('p');
    desc.className = 'copy-desc';
    desc.textContent =
        '이 카테고리의 규칙을 제품에 적용한 뒤 테스트하세요. 다른 카테고리의 규칙은 제거하세요. 적용 전 값은 테스트 케이스에 정의된 원본 값입니다.';

    const buttons = document.createElement('div');
    buttons.className = 'buttons';

    const toggleButton = document.createElement('button');
    toggleButton.type = 'button';
    toggleButton.textContent = '테스트 규칙 보기';

    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.textContent = '테스트 규칙 전체 복사';

    buttons.appendChild(toggleButton);
    buttons.appendChild(copyButton);

    if (STORAGE_COOKIE_TYPES.has(type)) {
        const resetButton = document.createElement('button');
        resetButton.type = 'button';
        resetButton.textContent = type.includes('cookie')
            ? '쿠키값 초기화'
            : 'localStorage 초기화';
        resetButton.addEventListener('click', () => {
            resetStorageCookieState(type, currentCase);
            const originalText = resetButton.textContent;
            resetButton.textContent = '초기화 완료';
            setTimeout(() => {
                resetButton.textContent = originalText;
            }, 1500);
        });
        buttons.appendChild(resetButton);
    }

    const rulesContainer = document.createElement('div');
    rulesContainer.className = 'rules-container';
    rulesContainer.id = 'test-rules';
    toggleButton.setAttribute('aria-controls', rulesContainer.id);
    const pre = document.createElement('pre');
    pre.textContent = rulesText;
    rulesContainer.appendChild(pre);

    bindRuleListControls(toggleButton, copyButton, rulesContainer, rulesText);

    section.appendChild(title);
    section.appendChild(desc);
    section.appendChild(buttons);
    section.appendChild(rulesContainer);
    if (currentCase.some((c) => c.scriptlet)) {
        const resultsHeader = document.createElement('section');
        resultsHeader.className = 'results-header';
        const heading = document.createElement('h2');
        heading.textContent = '테스트 결과';
        resultsHeader.appendChild(heading);
        addResultOverview(resultsHeader, document.body);
        addExportButton(resultsHeader);
        section.appendChild(resultsHeader);
    }

    mountTestPage(section, type);
}

function createTestSection(
    {
        id,
        title,
        desc,
        target,
        filter,
        checkStyle,
        testTarget,
        testTargetLabel,
        testControl,
        consoleCommand,
        scriptlet,
        scriptletParams,
        verification,
        showTarget,
        comparison,
        runOn,
        observations,
    },
    pageType,
    activeRun
) {
    if (!scriptlet) {
        mountCosmeticCase({
            id,
            title,
            desc,
            target,
            filter,
            checkStyle,
            testTarget,
            testTargetLabel,
            testControl,
        });
        return;
    }

    const section = document.createElement('section');
    section.id = `s_${id}`;

    const divTitle = createCaseHeader(id, title);
    if (pageType === 'trusted-replace-fetch-response' && String(id) === '9') {
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.id = 'trfr_9_btn';
        actionBtn.textContent = '요청 실행';
        divTitle.appendChild(actionBtn);
    }
    if (
        (pageType === 'json-prune-xhr-response' && String(id) === '9') ||
        (pageType === 'json-prune-fetch-response' && String(id) === '9')
    ) {
        const actionBtn = document.createElement('button');
        actionBtn.id =
            pageType === 'json-prune-xhr-response'
                ? 'jpxr_9_btn'
                : 'jpfr_9_btn';
        actionBtn.textContent =
            pageType === 'json-prune-xhr-response'
                ? '/api/data9 요청'
                : '/api/fetch-data9 요청';
        actionBtn.style.marginLeft = 'auto';
        actionBtn.style.fontSize = '12px';
        actionBtn.style.padding = '4px 8px';
        actionBtn.style.cursor = 'pointer';
        divTitle.appendChild(actionBtn);
    }
    if (pageType === 'trusted-json-edit-fetch-request' && String(id) === '14') {
        const actionBtn = document.createElement('button');
        actionBtn.id = 'tjefr_14_btn';
        actionBtn.textContent = '/api/edit-request-14 요청';
        actionBtn.style.marginLeft = 'auto';
        actionBtn.style.fontSize = '12px';
        actionBtn.style.padding = '4px 8px';
        actionBtn.style.cursor = 'pointer';
        divTitle.appendChild(actionBtn);
    }
    if (
        pageType === 'trusted-json-edit-xhr-request' &&
        ['14', '15'].includes(String(id))
    ) {
        const actionBtn = document.createElement('button');
        actionBtn.id = `tjexr_${id}_btn`;
        actionBtn.textContent =
            String(id) === '14' ? '/api/edit-xhr-request-14 요청' : '요청 실행';
        actionBtn.style.marginLeft = 'auto';
        actionBtn.style.fontSize = '12px';
        actionBtn.style.padding = '4px 8px';
        actionBtn.style.cursor = 'pointer';
        divTitle.appendChild(actionBtn);
    }
    if (pageType === 'trusted-replace-fetch-response' && String(id) === '7') {
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.id = 'trfr_7_btn';
        actionBtn.textContent = '요청 실행';
        divTitle.appendChild(actionBtn);
    }
    if (pageType === 'trusted-replace-fetch-response' && String(id) === '8') {
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.id = 'trfr_8_btn';
        actionBtn.textContent = '요청 실행';
        divTitle.appendChild(actionBtn);
    }
    if (pageType === 'no-xhr-if' && String(id) === '14') {
        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.id = 'nxif_14_btn';
        actionBtn.textContent = '요청 실행';
        actionBtn.style.fontSize = '12px';
        actionBtn.style.padding = '4px 8px';
        actionBtn.style.cursor = 'pointer';
        divTitle.appendChild(actionBtn);
    }
    section.appendChild(divTitle);

    const pDesc = document.createElement('p');
    pDesc.className = 'description';
    pDesc.innerHTML = desc;
    section.appendChild(pDesc);

    let targetEl = null;
    let comparisonBoxes = null;
    if (target) {
        const contentRow = document.createElement('div');
        contentRow.className = 'content-row';

        const targetBox = document.createElement('div');
        targetBox.className = 'box target-box';
        targetEl = createCase(target);

        const exampleBox = document.createElement('div');
        exampleBox.className = 'box content-box';

        if (showTarget && comparison) {
            const leftTarget = targetEl.querySelector(
                '[data-shadow-side="left"]'
            );
            const rightTarget = targetEl.querySelector(
                '[data-shadow-side="right"]'
            );

            targetBox.classList.add('shadow-dom-comparison-box');
            exampleBox.classList.add('shadow-dom-comparison-box');
            targetBox.textContent = comparison.leftLabel;
            exampleBox.textContent = comparison.rightLabel;

            if (leftTarget) targetBox.appendChild(leftTarget);
            if (rightTarget) exampleBox.appendChild(rightTarget);
            targetBox.appendChild(targetEl);

            comparisonBoxes = {
                left: targetBox,
                right: exampleBox,
            };
        } else {
            targetBox.textContent = STORAGE_COOKIE_TYPES.has(pageType)
                ? ''
                : '타겟';
            targetBox.appendChild(targetEl);
            exampleBox.textContent = '콘텐츠';
        }

        contentRow.appendChild(targetBox);
        contentRow.appendChild(exampleBox);

        section.appendChild(contentRow);
    }

    const filtersEl = document.createElement('div');
    filtersEl.className = 'filter';

    const h2Filter = document.createElement('h2');
    h2Filter.textContent = 'Filter';
    filtersEl.appendChild(h2Filter);

    const filterCode = document.createElement('div');
    filterCode.className = 'filter-code';

    filterCode.textContent = createRuleString({
        filter,
        scriptlet,
        scriptletParams,
    });

    filtersEl.appendChild(filterCode);

    section.appendChild(filtersEl);

    mountScriptletCase(section, divTitle, filterCode.textContent, {
        consoleCommand,
        comparison: Boolean(comparisonBoxes),
        verification,
    });

    if (targetEl && comparisonBoxes) {
        bindResult(
            section,
            [
                {
                    box: comparisonBoxes.left,
                    name: 'left',
                    label: comparison.leftLabel,
                    verification: comparison.leftVerification,
                },
                {
                    box: comparisonBoxes.right,
                    name: 'right',
                    label: comparison.rightLabel,
                    verification: comparison.rightVerification,
                },
            ],
            { titleBar: divTitle }
        );
        observeComparisonResult(
            targetEl,
            comparison.leftVerification,
            comparisonBoxes.left
        );
        observeComparisonResult(
            targetEl,
            comparison.rightVerification,
            comparisonBoxes.right
        );
    } else if (targetEl) {
        const box = targetEl.closest('.target-box');
        if (scriptlet)
            bindResult(section, [{ box, verification }], {
                titleBar: divTitle,
                observations,
            });
        const verify = () =>
            observeTargetDisplay(
                targetEl,
                checkStyle,
                verification,
                pageType,
                activeRun
            );
        const button =
            section.querySelector('[data-run-request]') ??
            divTitle.querySelector('button');
        if (runOn === 'button' && button) {
            setResultStatus(box, 'pending', '요청 실행 버튼을 누르세요');
            button.addEventListener('click', verify, { once: true });
        } else {
            verify();
        }
    } else if (scriptlet) {
        const box = document.createElement('div');
        box.className = 'box target-box';
        section.appendChild(box);
        bindResult(section, [{ box }], { titleBar: divTitle });
        recordObservation(box, null, pDesc.innerText);
        setResultStatus(
            box,
            'manual',
            '설명에 따라 실제 값과 속성을 수동으로 확인하세요'
        );
    }
}

function observeComparisonResult(targetEl, verification, box) {
    verifyGlobalValue(targetEl, verification, box);
}

function runStorageKey(type) {
    return `scriptlet-test-entry:${type}`;
}

function defaultCookiePath(pathname) {
    if (!pathname || pathname[0] !== '/') return '/';
    if (pathname.indexOf('/', 1) === -1) return '/';
    return pathname.slice(0, pathname.lastIndexOf('/')) || '/';
}

function deleteTestCookie(name) {
    const currentPath = defaultCookiePath(location.pathname);
    const paths = [...new Set(['/', currentPath, `${currentPath}/`])];
    const domains = ['', `; Domain=${location.hostname}`];
    const secure = window.isSecureContext ? '; Secure' : '';

    paths.forEach((path) => {
        domains.forEach((domain) => {
            document.cookie = `${name}=; Max-Age=0; Path=${path}${domain}${secure}`;
        });
    });
    document.cookie = `${name}=; Max-Age=0${secure}`;
}

function resetStorageCookieState(type, currentCase) {
    const isCookie = type.includes('cookie');
    const verificationTypes = isCookie
        ? COOKIE_VERIFICATION_TYPES
        : STORAGE_VERIFICATION_TYPES;
    const names = new Set();

    currentCase.forEach(({ setup = {}, verification = '' }) => {
        Object.keys(setup).forEach((name) => names.add(name));

        const [verificationType, name] = verification.split(':');
        if (verificationTypes.has(verificationType) && name) names.add(name);
    });

    names.forEach((name) => {
        if (isCookie) deleteTestCookie(name);
        else localStorage.removeItem(name);
    });

    sessionStorage.removeItem(runStorageKey(type));
}

function getActiveRun(type) {
    if (!STORAGE_COOKIE_TYPES.has(type)) return null;

    const storageKey = runStorageKey(type);
    try {
        const run = JSON.parse(sessionStorage.getItem(storageKey));
        if (run && run.type === type && Date.now() - run.startedAt <= 30000) {
            return { ...run, storageKey };
        }
    } catch (error) {}
    return null;
}

function observeTargetDisplay(
    targetEl,
    checkStyle,
    verification,
    pageType,
    activeRun
) {
    const parentBox = targetEl.closest('.target-box');
    if (!parentBox) return;

    if (verification) {
        observeScriptletResult(
            targetEl,
            verification,
            parentBox,
            pageType,
            activeRun
        );
    } else if (checkStyle) {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes') {
                    const targetStyle = getComputedStyle(mutation.target);
                    const result = Object.keys(checkStyle).every(
                        (key) => targetStyle[key] === checkStyle[key]
                    );

                    if (result) parentBox.setAttribute('success', '');
                    else parentBox.removeAttribute('success');
                }
            });
        });

        observer.observe(targetEl, {
            attributes: true,
            childList: true,
            subtree: true,
        });
    } else {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                mutation.removedNodes.forEach((node) => {
                    if (
                        node.nodeType === 1 &&
                        node.classList.contains('target')
                    )
                        parentBox.setAttribute('success', '');
                });
            });
        });

        observer.observe(parentBox, {
            childList: true,
            subtree: true,
        });
    }
}

function observeScriptletResult(
    targetEl,
    verification,
    parentBox,
    pageType,
    activeRun
) {
    const [verificationType] = verification.split(':');
    if (STORAGE_COOKIE_TYPES.has(pageType))
        return verifyStorageCookie(verification, parentBox, {
            pageType,
            activeRun,
        });

    switch (pageType) {
        case 'json-prune-xhr-response':
        case 'json-prune-fetch-response':
            if (verificationType === 'jsonEquals')
                return verifyJsonPrune(targetEl, verification, parentBox);
            return;
        case 'trusted-json-edit-fetch-request':
        case 'trusted-json-edit-xhr-request':
            if (verificationType === 'jsonEquals')
                return verifyTrustedJsonEditRequest(verification, parentBox);
            return;
        case 'trusted-replace-fetch-response':
        case 'trusted-replace-outbound-text':
            return verifyTrustedReplaceBase(verification, parentBox, {
                logLabel: pageType,
            });
        case 'trusted-replace-node-text':
            return verifyTrustedReplaceNodeText(
                targetEl,
                verification,
                parentBox
            );
        case 'no-xhr-if':
            return verifyNoXhrIf(targetEl, verification, parentBox);
        case 'no-fetch-if':
            return verifyNoFetchIf(targetEl, verification, parentBox);
        case 'spoof-css':
            return verifySpoofCss(targetEl, parentBox);
        case 'remove-node-text':
            return verifyRemoveNodeText(targetEl, verification, parentBox);
        default:
            return verificationType === 'jsonEquals'
                ? verifyJsonPrune(targetEl, verification, parentBox)
                : verifyGlobalValue(targetEl, verification, parentBox);
    }
}
