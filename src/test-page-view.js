import { EXTENDED_CSS_LABELS } from './test-cases.js';
import {
    initializeTestNavigation,
    setTestGuideDefault,
} from './test-navigation.js';
import { STORAGE_COOKIE_TYPES } from './storage-test-state.js';
import {
    createCosmeticSection,
    observeCosmeticCases,
} from './cosmetic-test-cases.js';

const CSS_RESULTS = {
    basic: '규칙이 적용되면 각 카드의 대상 요소가 숨겨집니다.',
    style: '규칙이 적용되면 대상 요소의 글자 크기나 배경색이 바뀝니다.',
    remove: '규칙이 적용되면 각 카드의 대상 요소가 페이지에서 제거됩니다.',
};

let testCards;
const readCosmeticCases = [];

export function mountTestPage(rules, type) {
    const layout = document.createElement('section');
    layout.className = 'test-layout';
    const panel = document.createElement('main');
    panel.className = 'test-content';
    // DIV 텍스트를 제거하는 테스트 규칙에서 카드 목록 전체를 보호한다.
    testCards = document.createElement('section');
    testCards.className = 'test-cards';
    testCards.appendChild(rules);
    panel.appendChild(testCards);
    layout.appendChild(panel);
    const root = location.pathname.endsWith('/cookie-scope/scriptlet-test.html')
        ? '../'
        : './';
    initializeTestNavigation(layout, panel, type, root);
    document.body.appendChild(layout);

    const cssLabel = EXTENDED_CSS_LABELS[type];
    const heading = rules.querySelector('.copy-title');
    heading.textContent = cssLabel ? `Cosmetic 규칙 · ${cssLabel}` : type;
    const hint = rules.querySelector('.copy-desc');
    const isStorage = STORAGE_COOKIE_TYPES.has(type);
    hint.textContent = cssLabel
        ? CSS_RESULTS[type]
        : isStorage
          ? '규칙을 적용한 뒤 사이드바에서 이 테스트를 다시 선택하세요.'
          : '한 유형의 규칙만 적용한 뒤 새로고침해 결과를 확인하세요.';

    const guide = document.createElement('details');
    guide.className = 'test-guide';
    const summary = document.createElement('summary');
    summary.textContent = '테스트 방법';
    const steps = document.createElement('ol');
    steps.className = 'copy-desc test-steps';
    for (const instruction of [
        cssLabel
            ? '이 페이지의 규칙을 복사하세요.'
            : '확인할 케이스의 규칙을 복사하세요.',
        '유니콘 Pro의 사용자 규칙에 붙여넣고 저장한 뒤 켜세요.',
        isStorage
            ? '사이드바에서 같은 항목을 다시 선택하고 카드 안내에 따라 결과를 확인하세요.'
            : '이 페이지를 새로고침하고 결과를 확인하세요.',
    ]) {
        const step = document.createElement('li');
        step.textContent = instruction;
        steps.appendChild(step);
    }
    guide.append(summary, steps);
    hint.after(guide);
    setTestGuideDefault(guide);
}

export function mountCosmeticCase(testCase) {
    const header = createCaseHeader(testCase.id, testCase.title);
    const readCase = createCosmeticSection(testCase, testCards, header);
    readCosmeticCases.push(readCase);
    if (readCosmeticCases.length === 1) observeCosmeticCases(readCosmeticCases);
    else readCase();
}

export function createCaseHeader(id, title) {
    const header = document.createElement('div');
    header.className = 'title';
    const heading = document.createElement('h2');
    heading.id = `case-title-${id}`;
    heading.textContent = `${id}. ${title}`;
    header.appendChild(heading);
    return header;
}

export function mountScriptletCase(
    card,
    title,
    rule,
    { consoleCommand, comparison, verification }
) {
    card.className = 'scriptlet-card';

    const actions = document.createElement('div');
    actions.className = 'case-actions';
    const ruleRow = document.createElement('div');
    ruleRow.className = 'case-rule-row';
    const ruleText = document.createElement('pre');
    ruleText.className = 'case-rule';
    ruleText.textContent = rule;
    ruleRow.append(
        ruleText,
        createCopyButton(rule, '규칙 복사', 'copy-rule-button')
    );
    actions.appendChild(ruleRow);
    const action = title.querySelector('button');
    if (action) {
        action.dataset.runRequest = '';
        action.style.removeProperty('margin-left');
        actions.appendChild(action);
    }
    if (action || verification?.startsWith('probe')) {
        const hint = document.createElement('p');
        hint.className = 'run-hint';
        hint.textContent = '새로고침 후 실행 버튼 누르기';
        actions.appendChild(hint);
    }
    card.querySelector('.description').after(actions);

    const targetRow = card.querySelector('.content-row');
    if (targetRow && comparison) {
        targetRow.classList.add('comparison-row');
    } else if (targetRow) {
        targetRow.querySelector('.content-box').remove();
        const label = targetRow.querySelector('.target-box').firstChild;
        if (label?.nodeType === Node.TEXT_NODE) label.remove();
    }

    const description = card.querySelector('.description');
    for (const button of description.querySelectorAll(
        '.copy-console-command'
    )) {
        const command = button.previousElementSibling.textContent.trim();
        button.replaceWith(createCopyButton(command, '복사'));
    }
    const details = document.createElement('details');
    details.className = 'case-details';
    const summary = document.createElement('summary');
    summary.textContent = '결과 상세';
    details.appendChild(summary);
    if (consoleCommand) {
        const command = document.createElement('p');
        const code = document.createElement('code');
        code.textContent = consoleCommand;
        command.append(
            '콘솔에서 확인 ',
            code,
            ' ',
            createCopyButton(consoleCommand, '복사')
        );
        details.appendChild(command);
    }
    card.querySelector('.filter').replaceWith(details);

    const section = document.createElement('section');
    section.className = 'scriptlet-case';
    section.setAttribute('aria-labelledby', title.firstElementChild.id);
    section.append(title, card);
    testCards.appendChild(section);
}

function createCopyButton(value, label, className = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className;
    button.textContent = label;
    button.disabled = !navigator.clipboard;
    button.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(value);
            button.textContent = '복사 완료';
        } catch {
            button.textContent = '복사 실패';
        }
        setTimeout(() => {
            button.textContent = label;
        }, 1500);
    });
    return button;
}
