import type { IDecision } from '../model.ts';
import { el } from './dom.ts';
import { createSection, type IContext, type IView, scrollToSelected, technologyChips, words } from './parts.ts';

function createDecision(context: IContext, decision: IDecision): HTMLElement {
  const text = words(context);
  const cited = context.data.technologies.filter((item) => item.adrs.includes(decision.id)).map((item) => item.id);
  const citedBy = cited.length > 0 ? [el('p', { class: 'meta' }, [text.citedBy]), technologyChips(context, cited)] : [];
  return el('li', { class: 'decision', 'data-id': decision.id }, [
    el('h3', {}, [el('a', { href: `../adr/${decision.file}` }, [`ADR-${decision.id} ${decision.title}`])]),
    el('p', { class: 'meta' }, [`${text.status}: ${decision.status}`]),
    ...citedBy,
  ]);
}

export function createDecisions(context: IContext): IView {
  const text = words(context);
  const element = createSection(context, text.decisions, text.decisionsIntro);
  const items = context.data.decisions.map((decision) => createDecision(context, decision));
  element.append(el('ul', { class: 'decisions' }, items));
  const show = (id: string) => {
    for (const item of items) {
      item.classList.toggle('is-open', item.getAttribute('data-id') === id);
    }
    scrollToSelected(items.find((item) => item.getAttribute('data-id') === id));
  };
  return { element, show };
}
