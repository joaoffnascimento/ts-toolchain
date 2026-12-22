import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

function load(path: string) {
  return parse(readFileSync(new URL(`../../../.github/${path}`, import.meta.url), 'utf8'));
}

describe('reusable GitHub Actions', () => {
  it.each(['mutation', 'release'])('should expose %s through workflow_call when parsed', (name) => {
    const workflow = load(`workflows/${name}.yml`);

    expect(workflow.on).toHaveProperty('workflow_call');
    expect(Object.keys(workflow.jobs).length).toBeGreaterThan(0);
  });

  it('should give a shell to every run step when the action is composite', () => {
    const action = load('actions/setup/action.yml');
    const runSteps = action.runs.steps.filter((step: { run?: string }) => step.run);

    expect(action.runs.using).toBe('composite');
    expect(runSteps).toSatisfy((steps: { shell?: string }[]) => steps.every((step) => step.shell === 'bash'));
  });
});
