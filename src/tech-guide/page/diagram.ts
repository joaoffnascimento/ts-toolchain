import { svg } from './dom.ts';
import { type IContext, nameOf } from './parts.ts';
import { toHash } from './route.ts';
import { LAYER_NAMES } from './strings.ts';

interface IShape {
  readonly layer: string;
  readonly points: string;
  readonly labelAt: readonly [number, number];
}

// Drawn from the outside in, so that each inner hexagon sits on top of the outer ones.
const SHAPES: ReadonlyArray<IShape> = [
  { layer: 'adapters-in', points: '360,40 205,40 115,220 205,400 360,400', labelAt: [245, 72] },
  { layer: 'adapters-out', points: '360,40 515,40 605,220 515,400 360,400', labelAt: [475, 72] },
  { layer: 'application', points: '262,100 458,100 522,220 458,340 262,340 198,220', labelAt: [360, 132] },
  { layer: 'domain', points: '312,164 408,164 440,220 408,276 312,276 280,220', labelAt: [360, 225] },
  { layer: 'web', points: '4,188 100,188 100,252 4,252', labelAt: [52, 225] },
  { layer: 'infrastructure', points: '620,188 716,188 716,252 620,252', labelAt: [668, 225] },
  { layer: 'configurations', points: '205,406 355,406 355,446 205,446', labelAt: [280, 431] },
  { layer: 'tooling', points: '365,406 515,406 515,446 365,446', labelAt: [440, 431] },
];

const SHORT_NAMES: Record<string, readonly [string, string]> = {
  'adapters-in': ['Inbound', 'Entrada'],
  'adapters-out': ['Outbound', 'Saída'],
  infrastructure: ['Infra', 'Infra'],
};

function createShape(context: IContext, shape: IShape): Element {
  const names = shape.layer in SHORT_NAMES ? SHORT_NAMES : LAYER_NAMES;
  const [x, y] = shape.labelAt;
  const attributes = { href: toHash('architecture', shape.layer), 'data-layer': shape.layer };
  return svg('a', { ...attributes, 'aria-label': nameOf(context, LAYER_NAMES, shape.layer) }, [
    svg('polygon', { points: shape.points }),
    svg('text', { x: String(x), y: String(y), 'text-anchor': 'middle' }, [nameOf(context, names, shape.layer)]),
  ]);
}

export function createDiagram(context: IContext, label: string): Element {
  const shapes = SHAPES.map((shape) => createShape(context, shape));
  return svg('svg', { viewBox: '0 0 720 450', class: 'diagram', role: 'group', 'aria-label': label }, shapes);
}
