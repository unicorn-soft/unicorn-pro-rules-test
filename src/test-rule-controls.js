import { createRuleString } from './utils/createRuleString.js';

export function formatRuleList(categories) {
    return categories
        .flatMap(([type, cases]) => [
            `! type : ${type}`,
            ...cases.map(createRuleString).filter(Boolean),
        ])
        .join('\n');
}

export function bindRuleListControls(
    toggleButton,
    copyButton,
    rulesContainer,
    rulesText
) {
    toggleButton.addEventListener('click', () => {
        const isOpen = rulesContainer.classList.toggle('open');
        toggleButton.setAttribute('aria-expanded', String(isOpen));
        toggleButton.textContent = isOpen
            ? '테스트 규칙 닫기'
            : '테스트 규칙 보기';
    });

    if (navigator && navigator.clipboard) {
        copyButton.addEventListener('click', () => {
            navigator.clipboard
                .writeText(rulesText.trim())
                .then(() => alert('규칙이 복사되었습니다!'))
                .catch(() => {});
        });
    }
}
