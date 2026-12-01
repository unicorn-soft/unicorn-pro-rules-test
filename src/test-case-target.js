export function createCase(htmlString) {
    const tmp = document.createElement('div');
    if (!htmlString) return tmp;

    tmp.innerHTML = htmlString;
    const node = tmp.childNodes[0];
    if (!node) return tmp;

    const scripts = Array.from(node.querySelectorAll('script'));
    scripts.forEach((script) => {
        try {
            const scriptText = script.textContent;
            script.remove();
            const s = document.createElement('script');
            for (const { name, value } of script.attributes) {
                s.setAttribute(name, value);
            }
            s.text = scriptText;
            node.appendChild(s);
        } catch (e) {}
    });

    attachShadowTemplates(node);
    node.classList.add('case');
    return node;
}

function attachShadowTemplates(root) {
    const templates = Array.from(
        root.querySelectorAll('template[shadowrootmode="open"]')
    );

    templates.forEach((template) => {
        const host = template.parentElement;
        if (!host || host.shadowRoot) return;

        try {
            const shadowRoot = host.attachShadow({ mode: 'open' });
            shadowRoot.appendChild(template.content);
            template.remove();
            attachShadowTemplates(shadowRoot);
        } catch (e) {}
    });
}
