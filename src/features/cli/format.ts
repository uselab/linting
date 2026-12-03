import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import * as clack from '@clack/prompts';
import type { CommitOffer } from './commit-offer';

const runScript = (projectDir: string, script: string): boolean =>
  spawnSync(`npm run ${script}`, { cwd: projectDir, stdio: 'ignore', shell: true }).status === 0;

/** Whether the project has the `format` and `format:check` scripts (added by the prettier preset). */
export const hasFormatScripts = (projectDir: string): boolean => {
  const file = path.join(projectDir, 'package.json');
  if (!existsSync(file)) {
    return false;
  }
  try {
    const data: { scripts?: Record<string, string> } = JSON.parse(readFileSync(file, 'utf8'));
    return Boolean(data.scripts?.['format'] && data.scripts['format:check']);
  } catch {
    return false;
  }
};

/** Whether `npm run format:check` finds no formatting issues. */
export const isFormatted = (projectDir: string): boolean => runScript(projectDir, 'format:check');

/** Runs `npm run format`. Returns whether it succeeded. */
export const runFormat = (projectDir: string): boolean => runScript(projectDir, 'format');

/**
 * Formats the whole project first. Skipped when the project has no format scripts or
 * `format:check` finds nothing; otherwise the change is offered as a commit.
 */
export const formatFirst = async (projectDir: string, commits: CommitOffer): Promise<void> => {
  if (!hasFormatScripts(projectDir)) {
    return;
  }
  const spinner = clack.spinner();
  spinner.start('Checking formatting');
  if (isFormatted(projectDir)) {
    spinner.stop('Formatting is fine');
    return;
  }
  spinner.stop('Formatting issues found');
  await commits.step('Formatted the code', () => {
    spinner.start('Formatting the code');
    const formatted = runFormat(projectDir);
    spinner.stop(formatted ? 'Formatted the code' : 'Formatting failed');
  });
};
