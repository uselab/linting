# @uselab/linting

Company-wide ESLint (flat config) and Prettier configuration for Uselab projects.
Composable presets for **JavaScript, TypeScript, Vue, React and Node**, plus a fixed [project structure, guided by the principles of Domain-Driven Design (DDD)](#project-structure-boundaries).

## Install

```sh
npm install -D @uselab/linting eslint prettier typescript jiti
```

All ESLint plugins are bundled. `prettier` and `typescript` are optional peers (`typescript` only for TS projects). `jiti` lets ESLint load `eslint.config.ts`.

## Quick start

```sh
npx @uselab/linting init [dir]
```

Run it in a git repository without uncommitted changes, so you can review and revert everything it does. `init` replaces the existing lint/format setup:

- detects the project (browser or Node, Vue, React, TypeScript, bundler, ...) and preselects presets, then asks you to confirm them (and the [query library](#query-libraries)), the [test file globs](#test-files), the [src folders](#project-structure-boundaries) and the lint scope ([`globalIgnores()`](#ignores));
- sets `"type": "module"` in `package.json` and writes `eslint.config.ts` / `.mts` (and `prettier.config.ts` / `.mts`). An existing `@uselab/linting` config is updated in place and custom entries are kept. When the project still has CommonJS code, you choose between **Refactor with Copilot** and **Keep type unchanged** (Refactor is the default). Copilot then converts the CommonJS code right after that question, before the other changes, with the same instructions, mode and model questions as [fix with Copilot](#analyze) and its own commit offer;
- removes other ESLint, Prettier, Biome, TSLint, XO, oxlint and dprint configs and their packages;
- updates `devDependencies` and adds the `lint`, `lint:fix`, `lint:analyze` scripts (plus `format`, `format:check` with `prettier` and `typecheck` with `typescript`);
- with `typescript` in a Vite project, adds `vite-plugin-checker`; with `aliases`, adds the [path aliases](#path-aliases) to the tsconfig and `vite.config.*`; sets `noImplicitAny`;
- stages the files it creates or renames with git, offers to [commit](#commit-prompts) the setup, and offers to run `npm install` and the [analysis](#analyze).

### Analyze

```sh
npx uselab-linting analyze [dir]
```

Lints the project like the `lint` script and lists the rules that report problems, most relevant first (errors without autofix, then warnings), with counts, files and code excerpts. In an interactive terminal it first runs `format:check` (when the project has the `format` scripts) and, if there are formatting issues, `format` over all code, offering a commit; it skips this when the code is already formatted. It then offers to run `lint:fix`, and auto-fixable problems are left out of the analysis.

In an interactive terminal you get one rule per cycle: the most relevant one (the top of the list). Choose what to do with it:

- **skip**: leave the rule as is (you fix it yourself) and show the next one;
- **fix with Copilot**: starts the [GitHub Copilot CLI](https://docs.github.com/en/copilot/how-tos/copilot-cli) (`copilot`, which must be installed; otherwise an error is shown and the rule is skipped) with a prompt to fix only the problems of this rule, without shortcuts such as disabling the rule. If it has difficulty, it asks you for permission to comment a problem out. Copilot verifies its work with `uselab-linting check <rule>`; Before Copilot starts you are told that you return to the CLI when it is done and that you leave it with `/exit`; you can then edit the instructions for Copilot (shown in a multi-line input; the fixed instructions about the commit message file and `/exit` are always added in front and cannot be edited) choose the Copilot mode (interactive, plan or autopilot; preselected per rule via `defaultMode`, plan for the three boundary rules; Esc goes back to the menu) and the model (one of the `defaultModels` of `copilot.config.json` followed by the models you used before in this project (remembered in `node_modules/.cache/uselab-linting/used-models.json`), or Other model: a list of all models from `copilot help config`, read each time, or a typed name; passed as `copilot --model`). Copilot may edit the files with problems without asking, other files need your permission. It writes a commit message that is used as the default in the commit offer. Type `/exit` when it is done; the flow then continues (commit offer, ESLint re-run, next rule). Rule-specific guidance for the prompt can be added per rule in the `rules` of `copilot.config.json` (rule id → `instructions`: list of lines, and optionally `defaultMode`; no double quotes or backticks, as the prompt goes through a shell);
- **ignore with comments**: add `eslint-disable-next-line` comments above the existing problems; the rule stays active for new code;
- **disable**: turn the rule off in a `// disable-rules` entry of the ESLint config;
- **edit ESLint ignore configuration**: change the `globalIgnores()` scope.

Esc stops and continues to the report. The report shows only the rule being asked about. After a change ESLint re-runs and the next top rule is offered. Remaining problems can be written to `LINT-ANALYSIS.md`. Exits with 1 when the final report contains errors.

### Check

```sh
npx uselab-linting check <rule> [dir] [--with-warnings]
```

Lints the project and lists only the errors of one rule (e.g. `@typescript-eslint/no-explicit-any`). Warnings are hidden unless you pass `--with-warnings`. Exits with 1 when there are any. Used by the Copilot fix action.

### Commit prompts

In an interactive terminal inside a git repository, `init` and `analyze` only change a clean working tree. Before the first change, existing uncommitted changes must be committed (a multiline commit message is required); answering No stops the CLI. After each step that changed files (the setup, formatting, `lint:fix`, disabling a rule, adding `eslint-disable` comments, editing the ignores, writing the report), git is checked and you are asked "Do you want me to commit the changes I made?"; on Yes you edit a multiline message (press Enter twice to submit) such as `Added eslint-disable-next-line comments for no-explicit-any`. When you answer No, the default message is added on a new line to the default of the next prompt; with several lines each one is prefixed with a dash. A later step that changes an already modified file is detected as a change too.

## Usage

Spread the presets you need into `eslint.config.ts`, after the [global ignores](#ignores). **`prettierPreset` must be last.**

### Vue + TypeScript

```ts
import { globalIgnores } from 'eslint/config';
import {
  aliasesPreset,
  boundariesPreset,
  browserPreset,
  javascriptPreset,
  nodePreset,
  prettierPreset,
  typescriptPreset,
  vuePreset,
} from '@uselab/linting';

export default [
  // Lint scope: all files are linted, except the defaults.
  globalIgnores(['**/dist/**', '**/node_modules/**', '**/*.tsbuildinfo']),
  ...javascriptPreset(),
  ...typescriptPreset(),
  ...vuePreset(),
  ...browserPreset({ files: ['src/**'] }), // browser globals for the app code
  ...nodePreset({ ignores: ['src/**'] }), // Node globals for everything else
  ...aliasesPreset(), // Vite resolves the path aliases
  ...boundariesPreset({ tsconfig: 'tsconfig.app.json' }), // optional
  ...prettierPreset,
];
```

### React + TypeScript

Same as Vue, with `...reactPreset()` instead of `...vuePreset()` (and without `aliasesPreset` unless a bundler resolves them).

### Node (TypeScript or JavaScript)

Use `...javascriptPreset()`, `...typescriptPreset()` (omit for plain JS), `...nodePreset()` and `...prettierPreset`.

### Overriding rules

Add your own config objects after the presets, before `prettierPreset`:

```ts
export default [
  ...javascriptPreset(),
  { files: ['src/legacy/**'], rules: { complexity: 'off' } },
  ...prettierPreset,
];
```

### Prettier

`init` writes a `prettier.config.ts` that spreads the shared config. Add overrides after the spread:

```ts
import type { Config } from 'prettier';
import uselab from '@uselab/linting/prettier';

const config: Config = { ...uselab, printWidth: 120 };

export default config;
```

Prettier loads TypeScript configs since 3.5 (Node 22.18+).

## Presets

| Preset                 | Contents                                                                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `javascript(options?)` | ESLint, import-x, sonarjs and unicorn picks plus house rules (no `null`, kebab-case filenames, size limits, ...). Option: `testFiles`.                                |
| `typescript(options?)` | `typescript-eslint` recommended, `type` over `interface`, inline type imports, no type assertions.                                                                    |
| `vue(options?)`        | `eslint-plugin-vue` recommended, house rules (block order, type-based props and emits, ...), `template-structure` rule.                                               |
| `vueA11y(options?)`    | `eslint-plugin-vuejs-accessibility` recommended. Opt-in in the config; the CLI preselects it when `vue` is detected.                                                  |
| `react(options?)`      | `@eslint-react` and `react-hooks` recommended, no inline `style`, no `props.x` in JSX.                                                                                |
| `query(options?)`      | Server state via a query library: no `fetch`, no HTTP clients (axios, ky, ...) outside `allow`. Options: `library`, `allow`. See [Query libraries](#query-libraries). |
| `browser(options?)`    | Browser globals and no imperative DOM mutation.                                                                                                                       |
| `node(options?)`       | Node globals.                                                                                                                                                         |
| `aliases(options?)`    | Bundler projects only: no `../x` imports; use [path aliases](#path-aliases).                                                                                          |
| `boundaries(options?)` | The fixed `app` / `features` / `support` [project structure](#project-structure-boundaries). Options: `srcDirs`, `tsconfig`.                                          |
| `prettier`             | `eslint-config-prettier`, a plain config array (no options): always last, applies to all files. Exclude files from formatting in `.prettierignore`.                   |

### Options for all presets

Every preset except `prettier` is a function and accepts the same base options (`PresetOptions`, exported from `@uselab/linting`). Presets with their own options extend it.

| Option    | Meaning                                                                                                                                     |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `files`   | Globs to restrict the preset to. They intersect with the files the preset targets itself (`browser`, `node` and `query` use them as scope). |
| `ignores` | Globs the preset skips.                                                                                                                     |

```ts
typescriptPreset({ files: ['src/**'], ignores: ['src/legacy/**'] });
```

### Query libraries

`queryPreset({ library })` bans `fetch` (and `window/globalThis/self.fetch`) and imports of axios, ky, got, superagent, node-fetch and ofetch, so requests go through a query library. Raw HTTP stays allowed in `allow` (default `['src/support/http/**']`).

| Framework | `library`                                     |
| --------- | --------------------------------------------- |
| Vue       | `vue-query` (default), `pinia-colada`, `swrv` |
| React     | `react-query` (default), `swr`, `rtk-query`   |

`init` selects `query` for Vue and React projects, preselects an already declared library, and adds the library packages to `dependencies`.

### Size limits

| Rule                      | Limit                                                                                                 |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| `max-lines`               | 500 per file, 800 for `.jsx`/`.tsx` (off for `.vue`, `eslint.config.*` and [test files](#test-files)) |
| `max-lines-per-function`  | 100, 200 for `.jsx`/`.tsx` (off for [test files](#test-files))                                        |
| `max-depth`               | 4, 5 for `.jsx`/`.tsx`                                                                                |
| `vue/max-lines-per-block` | `<template>` 200, `<script>` 300, `<style>` 300                                                       |

Blank lines are not counted.

### Ignores

Global ignores use ESLint's [`globalIgnores()`](https://eslint.org/docs/latest/use/configure/ignore), written out in `eslint.config.*` so the editor and `npm run lint` share one scope. `init` asks for the scope and appends the defaults `**/dist/**`, `**/node_modules/**` and `**/*.tsbuildinfo` (exported as `DEFAULT_IGNORES`).

```ts
// Opt-out: lint everything except legacy code.
globalIgnores(['legacy/**', '**/dist/**', '**/node_modules/**', '**/*.tsbuildinfo']),

// Opt-in: lint only src and test, except src/legacy (plus root config files).
globalIgnores([
  '**/*', // ignore everything...
  '!**/*/', // ...but look inside folders, so the patterns below can match
  '!*.{js,mjs,cjs,ts,mts,cts}', // root config files
  '!src/**',
  '!test/**',
  'src/legacy/**', // skip files within the linted globs
  '**/dist/**',
  '**/node_modules/**',
  '**/*.tsbuildinfo',
]),
```

Keep the defaults after your patterns, and opt-in exclusions after the globs they narrow. These only affect ESLint; use `.prettierignore` for Prettier.

### Test files

Test files have `max-lines` and `max-lines-per-function` turned off. There is no default: pass `testFiles` to enable it (the CLI suggests `test/**`):

```ts
...javascriptPreset({ testFiles: ['test/**', '**/*.{test,spec}.{js,ts}'] }),
```

### Disabling warnings

The `init` multiselect has an extra option, **disable eslint warnings** (enabled by default). It wraps the config in `disableWarnings([...])`, which sets every rule with severity `warn` (also `['warn', ...options]`) to `off`, so only errors are left. As it wraps the whole config, it also covers the rules of your own entries. With it enabled, the analysis contains no warnings. Without it, warnings are listed after the errors. The generated config looks like this:

```ts
import { globalIgnores } from 'eslint/config';
import { disableWarnings, javascriptPreset, prettierPreset } from '@uselab/linting';

export default disableWarnings([
  // Lint scope: all files are linted, except the defaults.
  globalIgnores(['**/dist/**', '**/node_modules/**', '**/*.tsbuildinfo']),
  ...javascriptPreset(),
  ...prettierPreset,
]);
```

### Path aliases

The `aliases` preset forbids parent-relative imports (`../x`); import via `@app`, `@features` and `@support` instead. Use it only when a bundler resolves the aliases (Vite, Nuxt, Next.js, webpack, ...). `node()` after `aliases` turns the rule off for Node files.

Define the aliases in the tsconfig that includes `src` (paths resolve relative to the tsconfig, no `baseUrl` needed):

```json
{
  "compilerOptions": {
    "paths": {
      "@app/*": ["./src/app/*"],
      "@features/*": ["./src/features/*"],
      "@support/*": ["./src/support/*"]
    }
  }
}
```

and the matching `resolve.alias` in `vite.config.ts` (`init` adds both):

```ts
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  resolve: {
    alias: {
      '@app': fileURLToPath(new URL('./src/app', import.meta.url)),
      '@features': fileURLToPath(new URL('./src/features', import.meta.url)),
      '@support': fileURLToPath(new URL('./src/support', import.meta.url)),
    },
  },
});
```

### Project structure (boundaries)

`boundaries()` enforces the Uselab project structure, guided by the principles of Domain-Driven Design (DDD): code is organised by business feature, each feature is a bounded context that only depends on itself and generic `support/` code, and `app/` composes the features. It is a company pattern, so the layout and its rules are fixed; you can only tell the preset **where** the src folders are and **which tsconfig** resolves their imports.

#### The layout

```text
src/
├── app/            # app shell: entry, routing, layout, pages composing features
├── features/
│   ├── cart/       # one folder per feature
│   └── orders/
├── support/        # generic helpers, UI components, API clients; no business features
└── env.d.ts        # only declaration files may live directly in src
```

Every source file in a src folder must be in `app/`, `features/` or `support/` (rule `uselab-layout/file-location`). Entry files such as `main.ts` belong in `app/`.

| From \ to       | `app/` | same feature | other feature | `support/` | elsewhere in src |
| --------------- | ------ | ------------ | ------------- | ---------- | ---------------- |
| `app/`          | ✅     | ✅           | ✅            | ✅         | ❌               |
| `features/<x>/` | ❌     | ✅           | ❌            | ✅         | ❌               |
| `support/`      | ❌     | ❌           | ❌            | ✅         | ❌               |

Imports are checked by `boundaries/dependencies` (static, `export ... from`, dynamic `import()`, `require()`), and path-style imports such as `/src/main.css` by `uselab-layout/import-location`. Files outside the src folders are not checked. Features share code through `app/` or by moving it to `support/`.

#### Multiple src folders

```ts
boundariesPreset({ srcDirs: ['apps/web/src', 'apps/admin/src'] });
```

Each src folder has its own layout and is isolated: files may not import from another src folder. Share code through a package.

#### Options

| Option     | Type                 | Default             | Description                                                     |
| ---------- | -------------------- | ------------------- | --------------------------------------------------------------- |
| `srcDirs`  | `string[]`           | `['src']`           | Src folders relative to the project root. They can't be nested. |
| `tsconfig` | `string \| string[]` | Detected per folder | tsconfig(s) used to resolve imports such as `@features/cart`.   |

#### Which tsconfig is used

Imports that can't be resolved are **silently not checked**, so the tsconfig with the `paths` must be used. Without the `tsconfig` option, the preset searches upward from each src folder for the `tsconfig.json` (or `tsconfig.app.json`) that includes it, following `references` of a solution-style config; otherwise it takes the nearest one. Pass `tsconfig` when your setup differs.

#### Running ESLint

Run ESLint from the project root, as the `lint` script does. In VS Code with the config in a subfolder, set `"eslint.workingDirectories": [{ "mode": "auto" }]`.

## Development

```sh
npm install
npm test          # vitest
npm run lint      # the package lints itself with its own presets
npm run build     # tsup -> dist/
```

To try changes in a test project, build, then link:

```sh
npm run build && npm link        # in this module (optionally: npx tsup --watch)
npm link @uselab/linting         # in the test project (repeat after every npm install there)
npx eslint .
```

Undo with `npm unlink @uselab/linting` in the test project and `npm unlink -g @uselab/linting` here.

`src/` follows the package's own [boundaries](#project-structure-boundaries) layout: `app/` holds the entry points, `features/` the `eslint-presets`, `prettier` and `cli`, and `support/` the shared code (ESLint plugins, `DEFAULT_IGNORES`, tsconfig detection).

Tests live in `test/` (`cli`, `plugins`, `rules`, `presets`, `prettier.test.ts`). House rules without options and imported rule sets are deliberately not tested in depth.

`npm install` also sets up a `pre-push` git hook (via `simple-git-hooks`) that runs `npm run quality` (build, typecheck, lint and tests) before every `git push`, aborting the push if any of them fail.

### Publishing a new version

1. `npm version patch` (or `minor` / `major`) — runs `npm run quality` first (aborting on failure), then bumps `package.json`, commits, tags the commit `vX.Y.Z`, and pushes the commit and tag to GitHub.
2. Pushing the `vX.Y.Z` tag triggers the [CI workflow](.github/workflows/ci.yml), which re-runs build, typecheck, lint and tests on GitHub. Wait for it to pass.
3. `npm publish` — builds `dist/` (via the `prepublishOnly` script) and publishes the package to npm.

## Contributing

Issues and pull requests are welcome. Run `npm test`, `npm run lint` and `npm run typecheck` before opening a pull request.

## License

[MIT](LICENSE) © Uselab
