import { recordObservation, setResultStatus } from '../test-results.js';

export function runWithPolling(
    runCheck,
    { interval = 100, timeout = 10000, parentBox } = {}
) {
    if (typeof runCheck !== 'function') return;
    let checkInterval;
    let timeoutId;
    const cancel = () => {
        if (checkInterval !== undefined) {
            clearInterval(checkInterval);
            checkInterval = undefined;
        }
        if (timeoutId !== undefined) {
            clearTimeout(timeoutId);
            timeoutId = undefined;
        }
    };
    const check = () => {
        let matched;
        try {
            matched = runCheck();
        } catch (error) {
            cancel();
            recordObservation(parentBox, undefined, undefined, error);
            setResultStatus(parentBox, 'fail', `검증 오류: ${error.message}`);
            return true;
        }
        if (!matched) return false;
        cancel();
        setResultStatus(parentBox, 'success');
        return true;
    };
    setResultStatus(parentBox, 'running', '검증 중');
    if (check()) return cancel;
    checkInterval = setInterval(check, interval);
    timeoutId = setTimeout(() => {
        timeoutId = undefined;
        cancel();
        setResultStatus(parentBox, 'fail');
    }, timeout);
    return cancel;
}
