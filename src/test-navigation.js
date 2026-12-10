import testCase, { EXTENDED_CSS_LABELS } from './test-cases.js';
import {
    STORAGE_COOKIE_TYPES,
    prepareStorageCookieTests,
} from './storage-test-state.js';

export function setTestGuideDefault(guide) {
    const desktop = matchMedia('(min-width: 768px)');
    guide.open = desktop.matches;
    desktop.addEventListener('change', ({ matches }) => {
        guide.open = matches;
    });
}

export function renderTestLinks(
    container,
    { scriptlet, activeType, root = './' }
) {
    const types = scriptlet
        ? Object.keys(testCase).filter(
              (type) => !Object.hasOwn(EXTENDED_CSS_LABELS, type)
          )
        : Object.keys(EXTENDED_CSS_LABELS);
    for (const type of types) {
        const link = document.createElement('a');
        const needsSetup = STORAGE_COOKIE_TYPES.has(type);
        const page = scriptlet
            ? (needsSetup ? 'cookie-scope/' : '') + 'scriptlet-test.html'
            : 'extend-css-test.html';
        link.href = `${root}${page}?type=${type}`;
        link.className = 'button-link';
        link.textContent = EXTENDED_CSS_LABELS[type] ?? type;
        if (type === activeType) link.setAttribute('aria-current', 'page');
        if (needsSetup)
            link.addEventListener('click', () =>
                prepareStorageCookieTests(type, testCase[type])
            );
        container.appendChild(link);
    }
}

function createTestToolbar(root) {
    const header = document.createElement('header');
    header.className = 'test-toolbar';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'test-menu-toggle';
    toggle.setAttribute('aria-controls', 'test-sidebar');
    toggle.innerHTML = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"
        stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/>
        <path d="M9 3v18"/></svg>`;

    const homeLink = document.createElement('a');
    homeLink.className = 'test-home-link';
    homeLink.href = root;
    homeLink.setAttribute('aria-label', '유니콘 테스트 홈');
    const logo = document.createElement('img');
    logo.src = `${root}unicorn-logo.svg`;
    logo.alt = '';
    logo.width = 20;
    logo.height = 20;
    homeLink.append(logo, '유니콘');

    header.append(homeLink, toggle);
    return { header, toggle };
}

export function initializeTestNavigation(layout, panel, type, root) {
    const sidebar = document.createElement('aside');
    sidebar.id = 'test-sidebar';
    sidebar.className = 'test-sidebar';
    const drawer = document.createElement('dialog');
    drawer.className = 'test-sidebar-drawer';
    drawer.setAttribute('aria-label', '테스트 유형');
    const sidebarBar = createTestToolbar(root);
    const mainBar = createTestToolbar(root);
    mainBar.header.classList.add('test-main-toolbar');
    const label = document.createElement('span');
    label.className = 'test-menu-label';
    label.textContent = '사이드바';
    mainBar.toggle.appendChild(label);
    sidebar.append(sidebarBar.header, renderTestLinksNav(type, root));
    layout.appendChild(drawer);
    const desktop = matchMedia('(min-width: 768px)');

    const updateToggles = (open) => {
        for (const { toggle } of [sidebarBar, mainBar]) {
            toggle.setAttribute('aria-expanded', String(open));
            toggle.title = open ? '사이드바 접기' : '사이드바 펼치기';
            toggle.setAttribute('aria-label', toggle.title);
        }
    };
    const setDesktopOpen = (open) => {
        sidebar.hidden = !open;
        mainBar.header.hidden = open;
        updateToggles(open);
    };
    const toggleSidebar = () => {
        if (desktop.matches) {
            const open = sidebar.hidden;
            setDesktopOpen(open);
            (open ? sidebarBar.toggle : mainBar.toggle).focus({
                preventScroll: true,
            });
        } else if (drawer.open) {
            drawer.close();
        } else {
            drawer.showModal();
            updateToggles(true);
            sidebarBar.toggle.focus();
        }
    };
    const placeNavigation = () => {
        if (desktop.matches) {
            if (drawer.open) drawer.close();
            layout.prepend(sidebar);
            panel.prepend(mainBar.header);
            setDesktopOpen(true);
        } else {
            layout.prepend(mainBar.header);
            drawer.appendChild(sidebar);
            sidebar.hidden = false;
            mainBar.header.hidden = false;
            updateToggles(drawer.open);
        }
    };

    for (const { toggle } of [sidebarBar, mainBar])
        toggle.addEventListener('click', toggleSidebar);
    drawer.addEventListener('close', () => {
        if (!desktop.matches) updateToggles(false);
    });
    drawer.addEventListener('click', (event) => {
        if (event.target === drawer) drawer.close();
    });
    desktop.addEventListener('change', placeNavigation);
    placeNavigation();
}

function renderTestLinksNav(type, root) {
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', '테스트 유형');
    for (const { label, scriptlet } of [
        { label: 'Cosmetic 규칙', scriptlet: false },
        { label: 'Scriptlet', scriptlet: true },
    ]) {
        const heading = document.createElement('h2');
        heading.textContent = label;
        const links = document.createElement('div');
        links.className = 'test-sidebar-links';
        renderTestLinks(links, { scriptlet, activeType: type, root });
        nav.append(heading, links);
    }
    return nav;
}
