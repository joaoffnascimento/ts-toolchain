import type { IPageData, IText } from '../model.ts';
import { el, type IChild } from './dom.ts';
import { localizeName } from './names.ts';
import { toHash } from './route.ts';
import { type ELang, EN, PT } from './strings.ts';

export interface IContext {
  readonly data: IPageData;
  readonly lang: ELang;
}

export interface IView {
  readonly element: HTMLElement;
  /** Reflects the id part of the URL. */
  readonly show: (id: string) => void;
}

export function words(context: IContext): typeof EN {
  return context.lang === 'pt' ? PT : EN;
}

export function translate(context: IContext, text: IText): string {
  return text[context.lang];
}

export function nameOf(context: IContext, names: Record<string, readonly [string, string]>, key: string): string {
  return names[key]?.[context.lang === 'pt' ? 1 : 0] ?? key;
}

export function createSection(context: IContext, title: string, intro: string): HTMLElement {
  return el('section', { class: 'view', 'aria-label': title, lang: context.lang === 'pt' ? 'pt-BR' : 'en' }, [
    el('h2', {}, [title]),
    el('p', { class: 'intro' }, [intro]),
  ]);
}

export function block(label: string, content: IChild): HTMLElement {
  return el('div', { class: 'block' }, [el('h4', {}, [label]), content]);
}

export function paragraph(value: string): HTMLElement {
  return el('p', {}, [value]);
}

export function technologyChips(context: IContext, ids: ReadonlyArray<string>): HTMLElement {
  const chips = ids.map((id) => {
    const found = context.data.technologies.find((technology) => technology.id === id);
    const name = localizeName(context.lang, found?.name ?? id);
    return el('li', {}, [el('a', { class: 'chip', href: toHash('stack', id) }, [name])]);
  });
  return el('ul', { class: 'chips' }, chips);
}

export function fileList(paths: ReadonlyArray<string>): HTMLElement {
  // The page sits in docs/tech-guide/, two folders below the root of the project.
  const items = paths.map((path) => el('li', {}, [el('a', { class: 'file', href: `../../${path}` }, [path])]));
  return el('ul', { class: 'files' }, items);
}

export function decisionList(context: IContext, ids: ReadonlyArray<string>): HTMLElement {
  const items = ids.map((id) => {
    const title = context.data.decisions.find((decision) => decision.id === id)?.title ?? '';
    return el('li', {}, [el('a', { href: toHash('decisions', id) }, [`ADR-${id} ${title}`])]);
  });
  return el('ul', { class: 'files' }, items);
}

export function scrollToSelected(node: Element | null | undefined): void {
  // "instant" respects readers who asked for reduced motion without a second code path.
  node?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
}
