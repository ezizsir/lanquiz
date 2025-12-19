import {
  Attributes,
  ClassAttributes,
  ComponentChildren,
  ComponentType,
  HTMLAttributes,
  JSX,
  SVGAttributes
} from "preact";

export const HTMLElement:
  | ((
      type: keyof JSX.IntrinsicElements
    ) => <P extends HTMLAttributes<T>, T extends HTMLElement>(
      props: (ClassAttributes<T> & P) | null,
      ...children: ComponentChildren[]
    ) => VNode<ClassAttributes<T> & P>)
  | ((
      type: keyof JSX.IntrinsicElements
    ) => <P extends SVGAttributes<T>, T extends SVGElement>(
      props: (ClassAttributes<T> & P) | null,
      ...children: ComponentChildren[]
    ) => VNode<ClassAttributes<T> & P>)
  | ((
      type: string
    ) => (
      props: (ClassAttributes<T> & HTMLAttributes & SVGAttributes) | null,
      ...children: ComponentChildren[]
    ) => VNode<(ClassAttributes<T> & HTMLAttributes & SVGAttributes) | null>)
  | (<P>(
      type: ComponentType<P> | string
    ) => (
      props: (Attributes & P) | null,
      ...children: ComponentChildren[]
    ) => VNode<Attributes & P>);
