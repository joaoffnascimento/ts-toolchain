import type { ITechnology } from '../model.ts';
import { el } from './dom.ts';
import { localizeName, matchesName } from './names.ts';
import {
  block,
  createSection,
  decisionList,
  fileList,
  type IContext,
  type IView,
  nameOf,
  paragraph,
  scrollToSelected,
  translate,
  words,
} from './parts.ts';
import { toHash } from './route.ts';
import { CATEGORY_NAMES, LAYER_NAMES } from './strings.ts';

interface IFilters {
  readonly search: HTMLInputElement;
  readonly category: HTMLSelectElement;
  readonly layer: HTMLSelectElement;
}

function alternatives(context: IContext, technology: ITechnology): HTMLElement {
  const items = technology.alternatives.map((alternative) => {
    const name = el('strong', {}, [localizeName(context.lang, alternative.name)]);
    return el('li', {}, [name, ` — ${translate(context, alternative.reason)}`]);
  });
  return el('ul', {}, items);
}

function createPanel(context: IContext, technology: ITechnology): HTMLElement {
  const text = words(context);
  const optional = [
    technology.alternatives.length > 0 ? block(text.alternatives, alternatives(context, technology)) : '',
    block(text.files, fileList(technology.evidence)),
    technology.adrs.length > 0 ? block(text.records, decisionList(context, technology.adrs)) : '',
  ];
  return el('div', { class: 'panel', id: `tech-panel-${technology.id}` }, [
    block(text.pain, paragraph(translate(context, technology.pain))),
    block(text.why, paragraph(translate(context, technology.why))),
    block(text.tradeoff, paragraph(translate(context, technology.tradeoff))),
    ...optional,
  ]);
}

function versionLabel(context: IContext, technology: ITechnology): string {
  const text = words(context);
  if (technology.practice) {
    return text.practice;
  }
  if (!technology.platform) {
    return technology.version;
  }
  return technology.platform === 'node' ? text.builtInNode : text.builtInBrowser;
}

function createToggle(context: IContext, technology: ITechnology): HTMLElement {
  const attributes = { type: 'button', class: 'title', 'aria-controls': `tech-panel-${technology.id}` };
  const toggle = el('button', attributes, [
    el('span', {}, [localizeName(context.lang, technology.name)]),
    el('span', { class: 'version' }, [versionLabel(context, technology)]),
  ]);
  toggle.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    location.hash = toHash('stack', isOpen ? '' : technology.id);
  });
  return toggle;
}

function createCard(context: IContext, technology: ITechnology): HTMLElement {
  const category = nameOf(context, CATEGORY_NAMES, technology.category);
  const layer = nameOf(context, LAYER_NAMES, technology.layer);
  return el('li', { class: 'card', 'data-id': technology.id }, [
    el('h3', {}, [createToggle(context, technology)]),
    el('p', { class: 'meta' }, [`${category} · ${layer}`]),
    paragraph(translate(context, technology.role)),
    createPanel(context, technology),
  ]);
}

function createSelect(context: IContext, kind: 'category' | 'layer'): HTMLSelectElement {
  const names = kind === 'category' ? CATEGORY_NAMES : LAYER_NAMES;
  const used = new Set(context.data.technologies.map((technology) => technology[kind]));
  const options = Object.keys(names)
    .filter((key) => used.has(key))
    .map((key) => el('option', { value: key }, [nameOf(context, names, key)]));
  return el('select', {}, [el('option', { value: '' }, [words(context).all]), ...options]);
}

function createToolbar(context: IContext, filters: IFilters): HTMLElement {
  const text = words(context);
  return el('div', { class: 'toolbar' }, [
    el('label', {}, [text.search, filters.search]),
    el('label', {}, [text.category, filters.category]),
    el('label', {}, [text.layer, filters.layer]),
  ]);
}

function matches(technology: ITechnology, filters: IFilters): boolean {
  const isNamed = matchesName(technology.name, filters.search.value);
  const isCategory = !filters.category.value || technology.category === filters.category.value;
  return isNamed && isCategory && (!filters.layer.value || technology.layer === filters.layer.value);
}

function showCard(card: Element, isOpen: boolean): void {
  card.classList.toggle('is-open', isOpen);
  card.querySelector('button')?.setAttribute('aria-expanded', String(isOpen));
  card.querySelector('.panel')?.toggleAttribute('hidden', !isOpen);
}

function createFilter(context: IContext, cards: HTMLElement[]) {
  const filters: IFilters = {
    search: el('input', { type: 'search' }),
    category: createSelect(context, 'category'),
    layer: createSelect(context, 'layer'),
  };
  const count = el('p', { class: 'count', role: 'status' });
  const apply = () => {
    const visible = context.data.technologies.map((technology) => matches(technology, filters));
    cards.forEach((card, index) => {
      card.toggleAttribute('hidden', !visible[index]);
    });
    count.textContent = `${visible.filter(Boolean).length} ${words(context).shown}`;
  };
  return { filters, count, apply };
}

function reset(filters: IFilters): void {
  filters.search.value = '';
  filters.category.value = '';
  filters.layer.value = '';
}

export function createStack(context: IContext): IView {
  const element = createSection(context, words(context).stack, words(context).stackIntro);
  const cards = context.data.technologies.map((technology) => createCard(context, technology));
  const { filters, count, apply } = createFilter(context, cards);
  element.append(createToolbar(context, filters), count, el('ul', { class: 'cards' }, cards));
  element.addEventListener('input', apply);
  apply();
  const show = (id: string) => {
    for (const card of cards) {
      showCard(card, card.getAttribute('data-id') === id);
    }
    const selected = cards.find((card) => card.getAttribute('data-id') === id);
    // A link to a filtered out card must still show it.
    if (selected?.hidden) {
      reset(filters);
      apply();
    }
    scrollToSelected(selected);
  };
  return { element, show };
}
