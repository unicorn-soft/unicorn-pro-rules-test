import { recordObservation } from '../test-results.js';
import { noXhrIfMockResponses } from '../mocks/handlers.js';
import { runWithPolling } from './polling.js';

const targetToPath = {
    'window.nxif_noXhrIfTestData1': '/api/block1',
    'window.nxif_noXhrIfTestData2': '/api/track-analytics',
    'window.nxif_noXhrIfTestData3': '/api/put-data',
    'window.nxif_noXhrIfTestData4': '/api/block4',
    'window.nxif_noXhrIfTestData5': '/api/block-implicit',
    'window.nxif_noXhrIfTestData6': '/api/block-json',
    'window.nxif_noXhrIfTestData7': '/api/block-buffer',
    'window.nxif_noXhrIfTestData8': '/api/block-blob',
    'window.nxif_noXhrIfTestData9': '/api/block-doc',
    'window.nxif_noXhrIfTestData10': '/api/post-data',
    'window.nxif_noXhrIfTestData11': '/api/block-rand',
    'window.nxif_noXhrIfTestData12': '/api/block-method-rand',
};

export function verifyNoXhrIf(targetEl, verification, parentBox) {
    const parts = verification.split(':');
    const type = parts[0];
    const target = parts[1];
    const expected = parts.slice(2).join(':');

    const checkMatch = (actualValue) => {
        const isEmptyBlocked = () => {
            const path = targetToPath[target];
            const expectedServerResponse = path && noXhrIfMockResponses[path];

            if (typeof actualValue === 'string') {
                return actualValue.length === 0;
            }

            if (
                actualValue &&
                typeof actualValue === 'object' &&
                !Array.isArray(actualValue) &&
                !(actualValue instanceof ArrayBuffer) &&
                !(actualValue instanceof Blob) &&
                !(actualValue instanceof Document)
            ) {
                return Object.keys(actualValue).length === 0;
            }

            if (
                typeof ArrayBuffer !== 'undefined' &&
                actualValue instanceof ArrayBuffer
            ) {
                return actualValue.byteLength === 0;
            }

            if (typeof Blob !== 'undefined' && actualValue instanceof Blob) {
                return actualValue.size === 0;
            }

            if (
                typeof Document !== 'undefined' &&
                actualValue instanceof Document
            ) {
                const text =
                    actualValue.body && actualValue.body.textContent
                        ? actualValue.body.textContent.trim()
                        : '';
                return text.length === 0;
            }
            return false;
        };

        const isRandomBlocked = () => {
            const path = targetToPath[target];
            const expectedServerResponse = path && noXhrIfMockResponses[path];
            if (typeof actualValue !== 'string') return false;

            const isRandomString = /^[a-z0-9]{1,10}$/i.test(actualValue);
            const isDifferentFromServer =
                expectedServerResponse &&
                actualValue !== expectedServerResponse;
            return isRandomString && isDifferentFromServer;
        };

        if (type === 'textBlocked') {
            // Backward compatible: treat as "empty blocked".
            return isEmptyBlocked();
        }

        if (type === 'textBlockedEmpty') {
            return isEmptyBlocked();
        }

        if (type === 'textBlockedRandom') {
            return isRandomBlocked();
        }

        if (type === 'surrogateLoaded') {
            const path = targetToPath[target];
            const expectedServerResponse = path && noXhrIfMockResponses[path];

            if (typeof actualValue === 'string') {
                return (
                    actualValue.length > 0 &&
                    expectedServerResponse &&
                    actualValue !== expectedServerResponse
                );
            }

            if (
                actualValue &&
                typeof actualValue === 'object' &&
                !Array.isArray(actualValue) &&
                !(actualValue instanceof ArrayBuffer) &&
                !(actualValue instanceof Blob) &&
                !(actualValue instanceof Document)
            ) {
                return (
                    Object.keys(actualValue).length > 0 &&
                    expectedServerResponse &&
                    JSON.stringify(actualValue) !==
                        JSON.stringify(expectedServerResponse)
                );
            }
            return false;
        }

        if (type === 'jsonEquals') {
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
