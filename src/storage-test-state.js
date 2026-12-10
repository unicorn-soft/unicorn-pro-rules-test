export const STORAGE_COOKIE_TYPES = new Set([
    'set-cookie',
    'trusted-set-cookie',
    'set-local-storage-item',
    'trusted-set-local-storage-item',
]);

function storageKeyFor(type) {
    return `scriptlet-test-entry:${type}`;
}

function clearTestCookie(name, paths) {
    const domains = ['', `; Domain=${location.hostname}`];
    const secure = window.isSecureContext ? '; Secure' : '';
    for (const path of new Set(paths)) {
        for (const domain of domains) {
            document.cookie = `${name}=; Max-Age=0; Path=${path}${domain}${secure}`;
        }
    }
}

export function prepareStorageCookieTests(type, cases) {
    if (!STORAGE_COOKIE_TYPES.has(type)) return;
    const isCookie = type.includes('cookie');
    const secure =
        type === 'trusted-set-cookie' && window.isSecureContext
            ? '; Secure'
            : '';

    for (const { setup = {} } of cases) {
        for (const [name, value] of Object.entries(setup)) {
            if (isCookie) {
                clearTestCookie(name, ['/']);
                if (value !== null)
                    document.cookie = `${name}=${value}; Path=/${secure}`;
            } else if (value === null) {
                localStorage.removeItem(name);
            } else {
                localStorage.setItem(name, value);
            }
        }
    }

    sessionStorage.setItem(
        storageKeyFor(type),
        JSON.stringify({ type, startedAt: Date.now() })
    );
}
