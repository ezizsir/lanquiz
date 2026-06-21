// Workaround because jsdom has no fetch api of its own: https://github.com/jsdom/jsdom/issues/1724
export const jsdomCookie = {
  /** @type {string[]} Output of Headers.getSetCookie(). */
  setCookie: []
};
