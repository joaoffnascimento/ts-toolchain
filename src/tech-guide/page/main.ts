import type { IPageData } from '../model.ts';
import { createArchitecture } from './architecture.ts';
import { createDecisions } from './decisions.ts';
import { el } from './dom.ts';
import { createFlows } from './flows.ts';
import { createHeader, createNavigation } from './header.ts';
import { createPains } from './pains.ts';
import type { IContext, IView } from './parts.ts';
import { type EView, parseRoute } from './route.ts';
import { createStack } from './stack.ts';
import type { ELang } from './strings.ts';

interface IPreferences {
  lang: ELang;
  isDark: boolean;
}

// Storage is unavailable in some private and file:// contexts; losing a preference there is acceptable.
function recall(key: string): string | null {
  try {
    return localStorage.getItem(`tech-guide.${key}`);
  } catch {
    return null;
  }
}

function remember(key: string, value: string): void {
  try {
    localStorage.setItem(`tech-guide.${key}`, value);
  } catch {
    // Same reason as recall.
  }
}

function readPreferences(): IPreferences {
  const lang = recall('lang') ?? (navigator.language.startsWith('pt') ? 'pt' : 'en');
  const theme = recall('theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  return { lang: lang === 'pt' ? 'pt' : 'en', isDark: theme === 'dark' };
}

function createViews(context: IContext): Record<EView, IView> {
  return {
    pains: createPains(context),
    stack: createStack(context),
    architecture: createArchitecture(context),
    flows: createFlows(context),
    decisions: createDecisions(context),
  };
}

function showRoute(views: Record<EView, IView>): void {
  const route = parseRoute(location.hash);
  for (const [name, view] of Object.entries(views)) {
    view.element.toggleAttribute('hidden', name !== route.view);
    view.show(name === route.view ? route.id : '');
  }
  for (const link of document.querySelectorAll('nav a')) {
    const isCurrent = link.getAttribute('data-view') === route.view;
    link.setAttribute('aria-current', isCurrent ? 'page' : 'false');
  }
}

function applyDocumentState(preferences: IPreferences): void {
  document.documentElement.lang = preferences.lang === 'pt' ? 'pt-BR' : 'en';
  document.documentElement.dataset.theme = preferences.isDark ? 'dark' : 'light';
}

interface IApp {
  readonly data: IPageData;
  readonly preferences: IPreferences;
  readonly element: HTMLElement;
  views?: Record<EView, IView>;
}

function themeName(preferences: IPreferences): string {
  return preferences.isDark ? 'dark' : 'light';
}

function setLanguage(app: IApp, lang: ELang): void {
  app.preferences.lang = lang;
  remember('lang', lang);
  render(app);
  focusControl(lang.toUpperCase());
}

function toggleTheme(app: IApp): void {
  app.preferences.isDark = !app.preferences.isDark;
  remember('theme', themeName(app.preferences));
  render(app);
  focusControl();
}

// Rendering replaces the controls, which would otherwise drop keyboard users back at the top.
function focusControl(label?: string): void {
  const buttons = [...document.querySelectorAll<HTMLElement>('.controls button')];
  const target = label ? buttons.find((item) => item.textContent === label) : buttons.at(-1);
  target?.focus();
}

function render(app: IApp): void {
  const { data, preferences } = app;
  applyDocumentState(preferences);
  const context = { data, lang: preferences.lang };
  app.views = createViews(context);
  const header = createHeader(context, {
    isDark: preferences.isDark,
    setLanguage: (lang) => setLanguage(app, lang),
    toggleTheme: () => toggleTheme(app),
  });
  const main = el(
    'main',
    {},
    Object.values(app.views).map((view) => view.element),
  );
  app.element.replaceChildren(header, createNavigation(context), main);
  showRoute(app.views);
}

function start(data: IPageData): void {
  const app: IApp = { data, preferences: readPreferences(), element: el('div', { class: 'page' }) };
  document.body.prepend(app.element);
  addEventListener('hashchange', () => {
    if (app.views) {
      showRoute(app.views);
    }
  });
  render(app);
}

start(JSON.parse(document.getElementById('guide-data')?.textContent ?? '{}'));
