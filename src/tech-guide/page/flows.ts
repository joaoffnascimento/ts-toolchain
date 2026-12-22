import type { IFlow, IFlowStep } from '../model.ts';
import { el } from './dom.ts';
import { createSection, type IContext, type IView, nameOf, technologyChips, translate, words } from './parts.ts';
import { toHash } from './route.ts';
import { LAYER_NAMES } from './strings.ts';

function createStep(context: IContext, step: IFlowStep): HTMLElement {
  return el('li', {}, [
    el('p', { class: 'meta' }, [nameOf(context, LAYER_NAMES, step.layer)]),
    el('p', {}, [translate(context, step.text)]),
    technologyChips(context, step.technologies),
  ]);
}

function createFlow(context: IContext, flow: IFlow): HTMLElement {
  const steps = flow.steps.map((step) => createStep(context, step));
  return el('article', { class: 'flow', 'data-id': flow.id }, [
    el('h3', {}, [translate(context, flow.title)]),
    el('ol', { class: 'steps' }, steps),
  ]);
}

export function createFlows(context: IContext): IView {
  const text = words(context);
  const element = createSection(context, text.flows, text.flowsIntro);
  const links = context.data.flows.map((flow) => {
    return el('a', { href: toHash('flows', flow.id), 'data-id': flow.id }, [translate(context, flow.title)]);
  });
  const flows = context.data.flows.map((flow) => createFlow(context, flow));
  element.append(el('div', { class: 'picker' }, links), ...flows);
  const show = (id: string) => {
    const current = context.data.flows.some((flow) => flow.id === id) ? id : context.data.flows[0]?.id;
    for (const flow of flows) {
      flow.toggleAttribute('hidden', flow.getAttribute('data-id') !== current);
    }
    for (const link of links) {
      link.toggleAttribute('data-current', link.getAttribute('data-id') === current);
      link.setAttribute('aria-current', String(link.getAttribute('data-id') === current));
    }
  };
  return { element, show };
}
