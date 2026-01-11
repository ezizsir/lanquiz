import { ClassAttributes, ComponentChildren, JSX } from "preact";

export const HTMLElement: <T extends keyof JSX.IntrinsicElements>(
  type: T
) => (
  props: (ClassAttributes<HTMLElement> & JSX.IntrinsicElements[T]) | null,
  ...children: ComponentChildren[]
) => VNode<ClassAttributes<HTMLElement> & JSX.IntrinsicElements[T]>;
