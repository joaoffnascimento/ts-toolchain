export type IChild = Node | string;

function fill<T extends Element>(node: T, attributes: Record<string, string>, children: IChild[]): T {
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, value);
  }
  // Strings become text nodes, so guide data can never be parsed as markup.
  node.append(...children);
  return node;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Record<string, string> = {},
  children: IChild[] = [],
): HTMLElementTagNameMap[K] {
  return fill(document.createElement(tag), attributes, children);
}

export function svg(tag: string, attributes: Record<string, string>, children: IChild[] = []): Element {
  return fill(document.createElementNS('http://www.w3.org/2000/svg', tag), attributes, children);
}
