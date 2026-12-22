export const VIEWS = ['pains', 'stack', 'architecture', 'flows', 'decisions'] as const;
export type EView = (typeof VIEWS)[number];

export interface IRoute {
  readonly view: EView;
  readonly id: string;
}

export function parseRoute(hash: string): IRoute {
  const [name = '', id = ''] = hash.replace(/^#/, '').split('/');
  const view = VIEWS.find((candidate) => candidate === name) ?? 'pains';
  return { view, id };
}

export function toHash(view: EView, id = ''): string {
  return id ? `#${view}/${id}` : `#${view}`;
}
