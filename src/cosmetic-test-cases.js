import { createRuleString } from './utils/createRuleString.js';
import { createCase } from './test-case-target.js';

export function createCosmeticSection(
    {
        id,
        desc,
        target,
        filter,
        checkStyle,
        testTarget = '.target',
        testTargetLabel,
        testControl,
    },
    content,
    header
) {
    const section = document.createElement('section');
    section.id = `s_${id}`;
    section.className = 'cosmetic-case';

    section.setAttribute('aria-labelledby', header.firstElementChild.id);
    const badge = document.createElement('span');
    badge.className = 'result-status';
    badge.setAttribute('role', 'status');
    header.appendChild(badge);

    const description = document.createElement('p');
    description.className = 'description';
    description.innerHTML = desc;

    const previews = document.createElement('div');
    previews.className = 'cosmetic-previews';
    const hides = checkStyle?.display === 'none';
    const previewStates = [];
    const sample = createCase(target);
    sample.classList.remove('case');
    const sharedPreview = testControl?.sharedPreview;
    const sharedTargets = sharedPreview
        ? [...sample.querySelectorAll(testTarget)]
        : null;
    const sharedControl = sharedPreview
        ? sample.querySelector(testControl.selector)
        : null;
    const hadTarget =
        sample.matches(testTarget) || Boolean(sample.querySelector(testTarget));
    const controlPreview = document.createElement('p');
    controlPreview.textContent = testControl?.label ?? '계속 보여야 하는 요소';
    for (const [label, item] of [
        [
            testTargetLabel
                ? `테스트 대상 · ${testTargetLabel}`
                : '테스트 대상',
            sample,
        ],
        ['대조 요소', controlPreview],
    ]) {
        const figure = document.createElement('figure');
        const caption = document.createElement('figcaption');
        caption.textContent = label;
        if (hides) {
            figure.className = 'cosmetic-hide-preview';
            const stateBadge = document.createElement('span');
            stateBadge.className = 'cosmetic-preview-state';
            caption.appendChild(stateBadge);
            const surface = document.createElement('div');
            surface.className = 'cosmetic-preview-surface';
            if (!sharedPreview) surface.appendChild(item);
            figure.append(caption, surface);
            previewStates.push({ figure, stateBadge });
        } else {
            figure.append(caption, item);
        }
        previews.appendChild(figure);
    }
    if (sharedPreview) {
        previews.classList.add('cosmetic-shared-previews');
        previews.appendChild(sample);
    }

    const styles = Object.entries(checkStyle ?? {});
    const formatStyles = (values) =>
        values
            .map(([key, value]) => {
                const property = key.replace(
                    /[A-Z]/g,
                    (letter) => '-' + letter.toLowerCase()
                );
                return `${property}: ${value}`;
            })
            .join(', ');
    const results = document.createElement('dl');
    results.className = 'cosmetic-observations';
    const observations = ['기대 동작', '현재 상태', '대조 요소 상태'].map(
        (label) => {
            const group = document.createElement('div');
            const term = document.createElement('dt');
            term.textContent = label;
            const value = document.createElement('dd');
            group.append(term, value);
            results.appendChild(group);
            return value;
        }
    );
    observations[0].textContent = hides
        ? '숨김'
        : checkStyle
          ? formatStyles(styles)
          : '제거됨';

    const filterSection = document.createElement('div');
    filterSection.className = 'filter';
    const filterTitle = document.createElement('h3');
    filterTitle.textContent = '규칙';
    const filterCode = document.createElement('div');
    filterCode.className = 'filter-code';
    filterCode.textContent = createRuleString({ filter });
    filterSection.append(filterTitle, filterCode);

    const card = document.createElement('div');
    card.className = 'cosmetic-card';
    card.append(description, previews, results, filterSection);
    section.append(header, card);
    content.appendChild(section);
    const targetPreview = previews.firstElementChild;
    const expectedState = hides ? '숨김' : '표시';

    return () => {
        const targets = sharedTargets ?? [
            ...targetPreview.querySelectorAll(testTarget),
        ];
        const control = sharedPreview
            ? sharedControl
            : testControl
              ? targetPreview.querySelector(testControl.selector)
              : controlPreview;
        if (testControl && !sharedPreview) {
            for (const element of targets) {
                if (element.dataset.cosmeticPart !== '숨길 대상')
                    element.dataset.cosmeticPart = '숨길 대상';
            }
            if (
                control &&
                control.dataset.cosmeticPart !== '계속 보일 조건 요소'
            )
                control.dataset.cosmeticPart = '계속 보일 조건 요소';
        }

        const readings = targets.map((element) => {
            const style = getComputedStyle(element);
            const state = cosmeticElementState(element, style);
            const matches =
                state === expectedState &&
                styles.every(([key, value]) => style[key] === value);
            return { style, state, matches };
        });
        const observed =
            readings.find(
                ({ state, matches }) =>
                    state === '표시' && (!checkStyle || !matches)
            ) ??
            readings.find(({ matches }) => !matches) ??
            readings[0];
        const targetState =
            observed?.state ?? (hadTarget ? '제거됨' : '대상 없음');
        const controlState = cosmeticElementState(control);
        const actual =
            !hides && styles.length > 0 && observed?.state === '표시'
                ? formatStyles(
                      styles.map(([key]) => [key, observed.style[key]])
                  )
                : targetState;
        const matches = checkStyle
            ? readings.length > 0 &&
              readings.every((reading) => reading.matches)
            : hadTarget && targets.length === 0;
        const passed = matches && controlState === '표시';
        const status = passed ? 'success' : 'fail';
        previewStates.forEach(({ figure, stateBadge }, index) => {
            const state = index === 0 ? targetState : controlState;
            const match = String(
                index === 0 ? Boolean(matches) : state === '표시'
            );
            if (figure.dataset.match !== match) figure.dataset.match = match;
            if (stateBadge.textContent !== state)
                stateBadge.textContent = state;
        });
        if (section.dataset.status !== status) {
            section.dataset.status = status;
            badge.textContent = passed ? '성공' : '실패';
        }
        if (observations[1].textContent !== actual)
            observations[1].textContent = actual;
        if (observations[2].textContent !== controlState)
            observations[2].textContent = controlState;
    };
}

function cosmeticElementState(element, style) {
    if (!element) return '대상 없음';
    if (!element.isConnected) return '제거됨';
    return element.getClientRects().length &&
        (style ?? getComputedStyle(element)).visibility === 'visible'
        ? '표시'
        : '숨김';
}

export function observeCosmeticCases(readCases) {
    const refresh = () => readCases.forEach((readCase) => readCase());
    const refreshWhenVisible = () => {
        if (!document.hidden) refresh();
    };
    // CSSOM에서 규칙을 추가하거나 지우면 DOM 변경 이벤트가 발생하지 않는다.
    setInterval(refreshWhenVisible, 250);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    refresh();
}
