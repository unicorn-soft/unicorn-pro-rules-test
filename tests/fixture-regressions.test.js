import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { Script, runInNewContext } from 'node:vm';

test('기존 및 신규 케이스의 모든 인라인 스크립트가 유효하다', async () => {
    for (const directory of ['scriptlet', 'extend-css']) {
        const url = new URL(`../src/filter/${directory}/`, import.meta.url);
        for (const file of await readdir(url)) {
            if (!file.endsWith('.json')) continue;
            const cases = JSON.parse(
                await readFile(new URL(file, url), 'utf8')
            );
            const ids = new Set();
            for (const item of cases) {
                assert.ok(!ids.has(item.id), `${file}: 중복 ID ${item.id}`);
                ids.add(item.id);
                for (const [, source] of (item.target ?? '').matchAll(
                    /<script\b[^>]*>([\s\S]*?)<\/script>/gi
                )) {
                    assert.doesNotThrow(
                        () => new Script(source),
                        `${file}: ${item.id}`
                    );
                }
            }
        }
    }
});

test('함수 주입은 유효한 코드를 만들며 주입 함수와 기존 함수가 모두 실행된다', async () => {
    const cases = JSON.parse(
        await readFile(
            new URL(
                '../src/filter/scriptlet/trusted-replace-node-text.json',
                import.meta.url
            ),
            'utf8'
        )
    );
    const item = cases.find((item) => item.id === '10');
    const [source, runner] = [
        ...item.target.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),
    ].map((match) => match[1]);
    const run = (code) => {
        let execute;
        const staged = {
            textContent: source,
            replaceWith(script) {
                runInNewContext(script.textContent, context);
            },
        };
        const context = {
            window: {},
            document: {
                currentScript: {
                    parentElement: { querySelector: () => staged },
                },
                head: { appendChild() {} },
                createElement: () => ({ remove() {} }),
            },
            queueMicrotask: (callback) => {
                execute = callback;
            },
        };
        runInNewContext(runner, context);
        assert.equal(context.window.rpnt_10, null);
        staged.textContent = code;
        execute();
        return context.window.rpnt_10;
    };
    assert.ok(
        item.scriptletParams[2].includes('{}') ||
            item.scriptletParams[2].includes('{')
    );
    assert.equal(run(source), 'false|true|preserved');
    assert.equal(
        run(source.replace(item.scriptletParams[1], item.scriptletParams[2])),
        'true|true|preserved'
    );
    assert.equal(
        run(
            source.replace(
                item.scriptletParams[1],
                item.scriptletParams[2].replace(
                    'window.rpnt_10_injected=true;',
                    'window.rpnt_10_injected=true;window.rpnt_10_control="changed";'
                )
            )
        ),
        'true|true|changed'
    );
    assert.throws(
        () =>
            new Script(
                source.replace(
                    item.scriptletParams[1],
                    item.scriptletParams[2].replace(
                        '(function rpntInjectionTest(',
                        '(funciton rpntInjectionTest('
                    )
                )
            ),
        /SyntaxError/
    );
});

test('remove-node-text의 정적 SCRIPT는 해당 카테고리에서만 실행된다', async () => {
    const html = await readFile(
        new URL('../public/scriptlet-test.html', import.meta.url),
        'utf8'
    );
    const scripts = [
        ...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi),
    ].map((match) => match[1]);
    const run = (search) => {
        const context = {
            window: {},
            URLSearchParams,
            location: { search },
            document: { currentScript: { remove() {} } },
        };
        scripts.forEach((source) => runInNewContext(source, context));
        return context;
    };
    const rpnt = run('?type=trusted-replace-node-text');
    assert.equal(rpnt.window.rpnt_4, undefined);
    assert.equal(rpnt.window.rpnt_10, undefined);
    assert.equal(rpnt.window.rnt_4, undefined);
    assert.equal(run('?type=remove-node-text').window.rnt_4, 'executed');
    const unrelated = run('?type=set-constant');
    for (const name of ['rpnt_4', 'rpnt_10', 'rnt_4'])
        assert.equal(name in unrelated.window, false);
});
