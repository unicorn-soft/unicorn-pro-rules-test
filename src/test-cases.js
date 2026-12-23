import basicCases from './filter/extend-css/basic.json';
import styleCases from './filter/extend-css/style.json';
import removeCases from './filter/extend-css/remove.json';

import setConstantCases from './filter/scriptlet/set-constant.json';
import jsonPruneCases from './filter/scriptlet/json-prune.json';
import jsonPruneXhrCases from './filter/scriptlet/json-prune-xhr-response.json';
import jsonPruneFetchCases from './filter/scriptlet/json-prune-fetch-response.json';
import trustedReplaceFetchCases from './filter/scriptlet/trusted-replace-fetch-response.json';
import trustedReplaceNodeCases from './filter/scriptlet/trusted-replace-node-text.json';
import trustedReplaceOutboundCases from './filter/scriptlet/trusted-replace-outbound-text.json';
import abortScriptCases from './filter/scriptlet/abort-current-inline-script.json';
import noXhrCases from './filter/scriptlet/no-xhr-if.json';
import noFetchCases from './filter/scriptlet/no-fetch-if.json';
import spoofCssCases from './filter/scriptlet/spoof-css.json';
import hideInShadowDomCases from './filter/scriptlet/hide-in-shadow-dom.json';
import injectCssInShadowDomCases from './filter/scriptlet/inject-css-in-shadow-dom.json';
import removeInShadowDomCases from './filter/scriptlet/remove-in-shadow-dom.json';
import removeNodeTextCases from './filter/scriptlet/remove-node-text.json';
import trustedJsonEditFetchRequestCases from './filter/scriptlet/trusted-json-edit-fetch-request.json';
import trustedJsonEditXhrRequestCases from './filter/scriptlet/trusted-json-edit-xhr-request.json';
import setCookieCases from './filter/scriptlet/set-cookie.json';
import trustedSetCookieCases from './filter/scriptlet/trusted-set-cookie.json';
import setLocalStorageItemCases from './filter/scriptlet/set-local-storage-item.json';
import trustedSetLocalStorageItemCases from './filter/scriptlet/trusted-set-local-storage-item.json';

const testCase = {
    basic: basicCases,
    style: styleCases,
    remove: removeCases,

    'set-constant': setConstantCases,
    'json-prune': jsonPruneCases,
    'json-prune-xhr-response': jsonPruneXhrCases,
    'json-prune-fetch-response': jsonPruneFetchCases,
    'trusted-replace-fetch-response': trustedReplaceFetchCases,
    'trusted-replace-node-text': trustedReplaceNodeCases,
    'trusted-replace-outbound-text': trustedReplaceOutboundCases,
    'abort-current-inline-script': abortScriptCases,
    'no-xhr-if': noXhrCases,
    'no-fetch-if': noFetchCases,
    'spoof-css': spoofCssCases,
    'hide-in-shadow-dom': hideInShadowDomCases,
    'inject-css-in-shadow-dom': injectCssInShadowDomCases,
    'remove-in-shadow-dom': removeInShadowDomCases,
    'remove-node-text': removeNodeTextCases,
    'trusted-json-edit-fetch-request': trustedJsonEditFetchRequestCases,
    'trusted-json-edit-xhr-request': trustedJsonEditXhrRequestCases,
    'set-cookie': setCookieCases,
    'trusted-set-cookie': trustedSetCookieCases,
    'set-local-storage-item': setLocalStorageItemCases,
    'trusted-set-local-storage-item': trustedSetLocalStorageItemCases,
};

export const EXTENDED_CSS_LABELS = {
    basic: '요소 숨김',
    style: '스타일 변경',
    remove: '요소 제거',
};

export default testCase;
