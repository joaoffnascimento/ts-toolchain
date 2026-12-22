import { createDiagram } from './diagram.ts';
import { el } from './dom.ts';
import { createSection, type IContext, type IView, nameOf, paragraph, technologyChips, words } from './parts.ts';
import { toHash } from './route.ts';
import { LAYER_NAMES } from './strings.ts';

const LAYERS = Object.keys(LAYER_NAMES);
const DEFAULT_LAYER = 'domain';

function createLayerPanel(context: IContext, layer: string): HTMLElement {
  const ids = context.data.technologies.filter((item) => item.layer === layer).map((item) => item.id);
  const content = ids.length > 0 ? technologyChips(context, ids) : paragraph(words(context).noTechnology);
  return el('div', { class: 'layer-panel', 'data-layer': layer }, [
    el('h3', {}, [nameOf(context, LAYER_NAMES, layer)]),
    content,
  ]);
}

// The list replaces the drawing on narrow screens, where its labels would be unreadable.
function createLayerList(context: IContext): HTMLElement {
  const items = LAYERS.map((layer) => {
    const attributes = { href: toHash('architecture', layer), 'data-layer': layer };
    return el('li', {}, [el('a', attributes, [nameOf(context, LAYER_NAMES, layer)])]);
  });
  return el('ul', { class: 'layer-list' }, items);
}

function select(element: HTMLElement, layer: string): void {
  for (const link of element.querySelectorAll('a[data-layer]')) {
    const isCurrent = link.getAttribute('data-layer') === layer;
    link.toggleAttribute('aria-current', isCurrent);
    if (isCurrent) {
      link.setAttribute('aria-current', 'true');
    }
  }
  for (const panel of element.querySelectorAll('.layer-panel')) {
    panel.toggleAttribute('hidden', panel.getAttribute('data-layer') !== layer);
  }
}

export function createArchitecture(context: IContext): IView {
  const text = words(context);
  const element = createSection(context, text.architecture, text.architectureIntro);
  const picture = el('div', {}, [createLayerList(context)]);
  picture.prepend(createDiagram(context, text.architecture));
  const panels = LAYERS.map((layer) => createLayerPanel(context, layer));
  element.append(el('div', { class: 'split' }, [picture, el('div', {}, panels)]));
  return { element, show: (id) => select(element, LAYERS.includes(id) ? id : DEFAULT_LAYER) };
}
