import { h } from "preact";

/** @param {string} type */
export function HTMLElement(type) {
  /**
   * @param {any} props
   * @param {import("preact").ComponentChildren[]} children
   */
  return function element(props, ...children) {
    return h(type, props, ...children);
  };
}
