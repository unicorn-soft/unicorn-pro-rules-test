import './style/global.css';
import './style/index.css';
import testCase from './test-cases.js';
import { renderTestLinks, setTestGuideDefault } from './test-navigation.js';
import { bindRuleListControls, formatRuleList } from './test-rule-controls.js';

export default testCase;

document.addEventListener('DOMContentLoaded', () => {
    const guide = document.getElementById('home-test-guide');
    if (guide) setTestGuideDefault(guide);
    const rulesText = document.getElementById('rulesText');
    const toggleButton = document.getElementById('toggleButton');
    const copyButton = document.getElementById('copyButton');
    const rulesContainer = document.getElementById('rulesContainer');

    if (rulesText && toggleButton && copyButton && rulesContainer) {
        const rules = formatRuleList(Object.entries(testCase));
        rulesText.textContent = rules;
        bindRuleListControls(toggleButton, copyButton, rulesContainer, rules);
    }

    const extendedLinks = document.getElementById('extended-test-links');
    const scriptletLinks = document.getElementById('scriptlet-test-links');
    if (extendedLinks) renderTestLinks(extendedLinks, { scriptlet: false });
    if (scriptletLinks) renderTestLinks(scriptletLinks, { scriptlet: true });
});
