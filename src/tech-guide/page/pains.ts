import type { IPain } from '../model.ts';
import { el } from './dom.ts';
import { localizeName } from './names.ts';
import {
  block,
  createSection,
  fileList,
  type IContext,
  type IView,
  paragraph,
  scrollToSelected,
  technologyChips,
  translate,
  words,
} from './parts.ts';
import { toHash } from './route.ts';

function createPanel(context: IContext, pain: IPain): HTMLElement {
  const text = words(context);
  return el('div', { class: 'panel', id: `pain-panel-${pain.id}` }, [
    block(text.solvedBy, technologyChips(context, pain.solvedBy)),
    block(text.proof, paragraph(translate(context, pain.proof))),
    block(text.files, fileList(pain.evidence)),
  ]);
}

function createPain(context: IContext, pain: IPain): HTMLElement {
  const toggle = el('button', { type: 'button', class: 'title', 'aria-controls': `pain-panel-${pain.id}` }, [
    translate(context, pain.title),
  ]);
  toggle.addEventListener('click', () => {
    const isOpen = toggle.getAttribute('aria-expanded') === 'true';
    location.hash = toHash('pains', isOpen ? '' : pain.id);
  });
  return el('li', { class: 'pain', 'data-id': pain.id }, [
    el('h3', {}, [toggle]),
    paragraph(translate(context, pain.description)),
    createPanel(context, pain),
  ]);
}

function createMap(context: IContext): HTMLElement {
  const items = context.data.technologies.map((technology) => {
    const link = el('a', { class: 'chip', href: toHash('stack', technology.id) }, [
      localizeName(context.lang, technology.name),
    ]);
    return el('li', { 'data-id': technology.id }, [link]);
  });
  return el('aside', {}, [el('h4', {}, [words(context).technologies]), el('ul', { class: 'chips' }, items)]);
}

function showPain(item: Element, isOpen: boolean): void {
  item.classList.toggle('is-open', isOpen);
  item.querySelector('button')?.setAttribute('aria-expanded', String(isOpen));
  item.querySelector('.panel')?.toggleAttribute('hidden', !isOpen);
}

function highlight(map: HTMLElement, solvers: ReadonlyArray<string> | undefined): void {
  for (const item of map.querySelectorAll('li')) {
    const isSolver = solvers?.includes(item.getAttribute('data-id') ?? '') ?? false;
    item.classList.toggle('is-highlighted', isSolver);
    item.classList.toggle('is-dimmed', solvers !== undefined && !isSolver);
  }
}

export function createPains(context: IContext): IView {
  const text = words(context);
  const element = createSection(context, text.pains, text.painsIntro);
  const items = context.data.pains.map((pain) => createPain(context, pain));
  const map = createMap(context);
  element.append(el('div', { class: 'split' }, [el('ol', { class: 'pain-list' }, items), map]));
  const show = (id: string) => {
    for (const item of items) {
      showPain(item, item.getAttribute('data-id') === id);
    }
    highlight(map, context.data.pains.find((pain) => pain.id === id)?.solvedBy);
    scrollToSelected(items.find((item) => item.getAttribute('data-id') === id));
  };
  return { element, show };
}
