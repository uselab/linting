import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CommitOffer } from '../../src/features/cli/commit-offer';

vi.mock('@clack/prompts', () => {
  const noop = (): void => {};
  return { spinner: () => ({ start: noop, stop: noop }) };
});

const { formatFirst, hasFormatScripts } = await import('../../src/features/cli/format');

describe('formatFirst', () => {
  let dir: string;
  let steps: string[];
  const commits: CommitOffer = {
    step: async (summary, change) => {
      steps.push(String(summary));
      return change();
    },
    begin: () => async () => {},
    ensureClean: async () => {},
  };

  const setup = (formatted: boolean) => {
    writeFileSync(
      path.join(dir, 'package.json'),
      JSON.stringify({
        scripts: {
          format: "node -e \"require('fs').writeFileSync('formatted.txt', 'x')\"",
          'format:check': `node -e "process.exit(${formatted ? 0 : 1})"`,
        },
      }),
    );
  };

  beforeEach(() => {
    dir = mkdtempSync(path.join(tmpdir(), 'uselab-format-'));
    steps = [];
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  it('formats as a commit step when format:check finds issues', async () => {
    setup(false);

    await formatFirst(dir, commits);

    expect(existsSync(path.join(dir, 'formatted.txt'))).toBe(true);
    expect(steps).toEqual(['Formatted the code']);
  });

  it('skips formatting when there are no formatting issues', async () => {
    setup(true);

    await formatFirst(dir, commits);

    expect(existsSync(path.join(dir, 'formatted.txt'))).toBe(false);
    expect(steps).toEqual([]);
  });

  it('skips formatting without format scripts', async () => {
    writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ scripts: {} }));

    await formatFirst(dir, commits);

    expect(hasFormatScripts(dir)).toBe(false);
    expect(steps).toEqual([]);
  });
});
