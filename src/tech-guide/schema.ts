import { z } from 'zod';

export const CATEGORIES = [
  'architecture',
  'runtime',
  'language',
  'server',
  'realtime',
  'media',
  'storage',
  'validation',
  'frontend',
  'testing',
  'quality',
  'observability',
  'delivery',
  'security',
] as const;

export const LAYERS = [
  'domain',
  'application',
  'adapters-in',
  'adapters-out',
  'configurations',
  'web',
  'tooling',
  'infrastructure',
] as const;

const EMPTY_TRADEOFF = /^\s*(none|nenhum[a]?|n\/a|-)\s*\.?\s*$/i;

const required = z.string().trim().min(1);
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use kebab-case, for example "large-uploads"');
const text = z.strictObject({ en: required, pt: required });
// A product has one name; a practice is a phrase, which needs one per language.
const name = z.union([required, text]);
const evidence = z.array(required).min(1);
const tradeoffText = required.refine((value) => !EMPTY_TRADEOFF.test(value), 'state a real cost, never "none"');

interface ISource {
  readonly packages?: unknown;
  readonly version?: unknown;
  readonly versionSource?: unknown;
  readonly platform?: unknown;
  readonly practice?: unknown;
}

const pain = z.strictObject({
  id,
  title: text,
  description: text,
  solvedBy: z.array(id).min(1),
  proof: text,
  evidence,
});

function hasOneSource(value: ISource): boolean {
  const isVersioned = value.version !== undefined && value.versionSource !== undefined;
  // A lone "version" or "versionSource" is a half declared source, not an absent one.
  const isHalf = !isVersioned && (value.version ?? value.versionSource) !== undefined;
  const declared = [value.packages, value.platform, value.practice].map((source) => source !== undefined);
  const sources = [...declared, isVersioned];
  return !isHalf && sources.filter(Boolean).length === 1;
}

const technology = z
  .strictObject({
    id,
    name,
    packages: z.array(required).min(1).optional(),
    version: required.optional(),
    versionSource: required.optional(),
    platform: z.enum(['browser', 'node']).optional(),
    practice: z.literal(true).optional(),
    category: z.enum(CATEGORIES),
    layer: z.enum(LAYERS),
    role: text,
    pain: text,
    why: text,
    tradeoff: z.strictObject({ en: tradeoffText, pt: tradeoffText }),
    alternatives: z.array(z.strictObject({ name, reason: text })),
    evidence: evidence.max(5),
    adrs: z.array(z.string().regex(/^\d{4}$/, 'use the four digits of the ADR file name')),
  })
  .refine(hasOneSource, 'declare exactly one of "packages", "version" with "versionSource", "platform" or "practice"')
  .refine((value) => !value.practice || value.adrs.length > 0, {
    path: ['adrs'],
    message: 'a practice needs at least one ADR; cite the decision that adopted it',
  });

const flow = z.strictObject({
  id,
  title: text,
  steps: z.array(z.strictObject({ layer: z.enum(LAYERS), text, technologies: z.array(id) })).min(1),
});

export const guideSchema = z.strictObject({
  project: z.strictObject({
    name: required,
    promise: text,
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'use a six digit colour such as "#0f766e"'),
  }),
  pains: z.array(pain).min(4),
  technologies: z.array(technology).min(8),
  flows: z.array(flow).min(1),
  uncovered: z.array(z.strictObject({ package: required, reason: text })).default([]),
});

export type IGuide = z.infer<typeof guideSchema>;
