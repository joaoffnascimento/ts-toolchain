import type { z } from 'zod';

function formatPath(path: ReadonlyArray<PropertyKey>): string {
  const joined = path.reduce<string>((result, part) => {
    return typeof part === 'number' ? `${result}[${part}]` : `${result}.${String(part)}`;
  }, '');
  return joined.replace(/^\./, '') || 'guide.json';
}

function describeFix(issue: z.core.$ZodIssue): string {
  if (issue.code === 'too_small' && issue.origin === 'string') {
    return 'is empty; write the text';
  }
  if (issue.code === 'too_small') {
    return `needs at least ${issue.minimum} item(s); add more`;
  }
  if (issue.code === 'too_big') {
    return `takes at most ${issue.maximum} item(s); keep the most relevant`;
  }
  if (issue.code === 'invalid_type') {
    return `is missing or not ${issue.expected}; add it with that type`;
  }
  if (issue.code === 'invalid_union') {
    return 'must be a text or { "en": "...", "pt": "..." } with both filled';
  }
  if (issue.code === 'unrecognized_keys') {
    return `has unknown field(s) ${issue.keys.join(', ')}; remove them or fix the spelling`;
  }
  if (issue.code === 'invalid_value') {
    return `must be one of: ${issue.values.join(', ')}`;
  }
  return issue.message;
}

export function formatIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => `${formatPath(issue.path)}: ${describeFix(issue)}`);
}
