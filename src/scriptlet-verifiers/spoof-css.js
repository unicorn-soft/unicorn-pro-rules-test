import { recordObservation, setResultStatus } from '../test-results.js';

function readProperty(style, key) {
    try {
        return style[key];
    } catch (error) {
        return { error: String(error) };
    }
}

function readAppearance(element, style) {
    const rect = element.getBoundingClientRect();
    return `${style.getPropertyValue('opacity')} / ${rect.width}×${rect.height}px`;
}

export function verifySpoofCss(root, box) {
    const target = root.querySelector('.spoof-target');
    const control = root.querySelector('.spoof-control');
    try {
        const style = getComputedStyle(target);
        const baseline = getComputedStyle(control);
        const actual = {
            length: readProperty(style, 'length'),
            parentRule: readProperty(style, 'parentRule'),
            target: readAppearance(target, style),
            control: readAppearance(control, baseline),
            layout: `${target.offsetWidth}×${target.offsetHeight}px / ${control.offsetWidth}×${control.offsetHeight}px`,
        };
        const expected = {
            length: readProperty(baseline, 'length'),
            parentRule: readProperty(baseline, 'parentRule'),
            target: '0.4 / 156×48px',
            control: '0.8 / 120×48px',
            layout: '120×48px / 120×48px',
        };
        recordObservation(box, actual, expected);
        const validBaseline =
            Number.isInteger(expected.length) &&
            expected.length > 0 &&
            expected.parentRule !== undefined &&
            !expected.parentRule?.error;
        const passed =
            validBaseline &&
            Object.keys(expected).every((key) => actual[key] === expected[key]);
        setResultStatus(
            box,
            passed ? 'success' : 'fail',
            validBaseline
                ? undefined
                : '대조군의 length 또는 parentRule을 확인할 수 없습니다.',
            { keepVisible: true }
        );
    } catch (error) {
        recordObservation(box, undefined, undefined, error);
        setResultStatus(box, 'fail', `스타일 또는 배치 조회 실패 · ${error}`);
    }
}
