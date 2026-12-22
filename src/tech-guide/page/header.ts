import { el } from './dom.ts';
import { type IContext, translate, words } from './parts.ts';
import { toHash, VIEWS } from './route.ts';
import type { ELang } from './strings.ts';

export interface IHeaderActions {
  readonly isDark: boolean;
  readonly setLanguage: (lang: ELang) => void;
  readonly toggleTheme: () => void;
}

function button(label: string, isPressed: boolean, onClick: () => void): HTMLElement {
  const node = el('button', { type: 'button', class: 'toggle', 'aria-pressed': String(isPressed) }, [label]);
  node.addEventListener('click', onClick);
  return node;
}

function createControls(context: IContext, actions: IHeaderActions): HTMLElement {
  const languages = (['en', 'pt'] as const).map((lang) => {
    return button(lang.toUpperCase(), context.lang === lang, () => actions.setLanguage(lang));
  });
  const text = words(context);
  const theme = button(actions.isDark ? text.light : text.dark, actions.isDark, actions.toggleTheme);
  return el('div', { class: 'controls' }, [
    el('div', { class: 'languages', role: 'group', 'aria-label': text.language }, languages),
    theme,
  ]);
}

export function createHeader(context: IContext, actions: IHeaderActions): HTMLElement {
  const { project } = context.data;
  return el('header', {}, [
    createControls(context, actions),
    el('h1', {}, [project.name]),
    el('p', { class: 'promise' }, [translate(context, project.promise)]),
  ]);
}

export function createNavigation(context: IContext): HTMLElement {
  const links = VIEWS.map((view) => el('a', { href: toHash(view), 'data-view': view }, [words(context)[view]]));
  return el('nav', { 'aria-label': words(context).sections }, links);
}
