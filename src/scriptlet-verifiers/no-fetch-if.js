import { recordObservation } from '../test-results.js';
import { runWithPolling } from './polling.js';

export function verifyNoFetchIf(targetEl, verification, parentBox) {
    const parts = verification.split(':');
    const type = parts[0];
    const target = parts[1];
    const expected = parts.slice(2).join(':');

    const checkMatch = (actualValue) => {
        if (type === 'textBlocked') {
            return actualValue === '';
        } else if (type === 'jsonEquals') {
            return JSON.stringify(actualValue) === expected;
        }
        return false;
    };

    const runCheck = () => {
        try {
            const actualValue = eval(target);
            recordObservation(parentBox, actualValue);
            if (actualValue === null || actualValue === undefined) return false;

            if (checkMatch(actualValue)) {
                return true;
            }
        } catch (e) {
            recordObservation(parentBox, undefined, undefined, e);
        }
        return false;
    };

    runWithPolling(runCheck, { parentBox });
}
