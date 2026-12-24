# Contributing

## Set up

You need Node.js 24 (`.node-version`) and [pnpm](https://pnpm.io/installation). The pnpm version is fixed in `package.json`, and pnpm switches to it by itself.

```bash
git clone https://github.com/toollyst/shadcn-devtools.git
cd shadcn-devtools
pnpm install
pnpm dev
```

This opens the Vite example with the panel. Press the button in the bottom right corner.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Builds, then runs the Vite example |
| `pnpm dev:next` | Builds, then runs the Next.js example at http://localhost:5320 |
| `pnpm dev:site` | Runs the showcase page. Changes to the panel show at once here |
| `pnpm build` | Bundles `src/` into `dist/` |
| `pnpm typecheck` | Checks the types of `src/`, `scripts/` and `test/` |
| `pnpm test` | Runs the tests, in a few seconds and without a browser |
| `pnpm check:package` | Packs the package, installs it in copies of both examples outside of the repository, and uses it there |
| `pnpm upstream` | Says whether shadcn/ui has changed what `data/` is made from |

One test file, or one test by its name:

```bash
node --test test/apply.test.ts
```

```bash
node --test --test-name-pattern "Windows line ends" test/apply.test.ts
```

## The way to work

The examples use the built package, as a real app would. So after a change in `src/`, **run `pnpm build` and start the dev server again**. Without the restart the old code stays in memory.

| You change | Quickest way to see it |
|---|---|
| The panel (`src/client`) | `pnpm dev:site`, which reads the source and needs no build |
| Restyling, CSS or color rules (`src/core`, `src/client/look.ts`, `src/client/made.ts`) | `pnpm test` |
| Anything of the dev server (`src/server`, `src/vite.ts`, `src/next.ts`, `src/loader.ts`) | `pnpm dev` **and** `pnpm dev:next`, as the two work differently |

Before you open a pull request:

```bash
pnpm typecheck && pnpm test && pnpm build
```

CI runs these and more: both examples, the showcase page, and the packed package.

### Try it in an app of your own

```bash
pnpm install && npm pack
```

This gives `shadcn-devtools-<version>.tgz`. In your app:

```bash
npm install -D /path/to/shadcn-devtools-0.1.0.tgz
```

Then [add it to your config](README.md#install).

## Find your way

[docs/architecture.md](docs/architecture.md) shows how the parts talk to each other, and has a table of [where to change what](docs/architecture.md#where-to-change-what).

## Common tasks

### Fix a bug in restyling

1. Find the string of classes that comes out wrong, and the component it is in.
2. Add a test to `test/restyle.test.ts` that restyles that component and compares the string.
3. Fix it in `src/core/restyle.ts` (which strings belong together, what stays) or `src/core/sites.ts` (which strings are found in a file).
4. The test "going to any style and back gives the very same file" has to keep passing. Taking back what was written rests on it.

### Add a setting to the panel

For a setting that is a CSS variable, spacing is a good example to follow. Search for `spacing` in `src/client`:

1. Add it to `Tokens` and `NO_TOKENS` in `look.ts`.
2. Turn it into variables in `show()` in `look.ts`. Previewing, writing and copying all use what `show()` gives.
3. Draw its row in `settings()` in `views.ts`.
4. Test the variables in `test/look.test.ts`.

A setting that changes classes also needs the dev server: add it to `Preview` in `src/protocol.ts` and to `restyled()` in `src/server/devtools.ts`.

### Take over what is new in shadcn/ui

A workflow does this every Monday and opens a pull request. By hand:

```bash
pnpm upstream --update
```

Never edit `data/components.json`, `data/looks.json` or `data/others.json` by hand, as the next run writes them anew.

### Add a community look

1. Check that its repository has the MIT license.
2. Add it to `SOURCES` in `scripts/gather-community.ts`.
3. Get a checkout of [tweakcn](https://github.com/jnsahaj/tweakcn) and one of [shadcn-ui/ui](https://github.com/shadcn-ui/ui), then run:

   ```bash
   node scripts/gather-community.ts ../tweakcn && pnpm data ../shadcn-ui
   ```

4. Draw its mark in `src/client/marks.ts`.
5. Look at every component in it with `pnpm dev:site`.

[How community looks are matched to ours](docs/how-it-works.md#styles-by-others) explains what comes out and why.

### Add a component to the showcase page

Put the component in `site/src/components/ui`, its examples in `site/src/examples/ui`, and list it in `site/src/gallery/components.ts` and in the menu in `site/src/gallery/places.ts`. A component that is missing from the menu stops the page with an error, so none is forgotten.

## Style

- No semicolons, two spaces, as in the files around it.
- Comments say why, in plain English. What the code does should be clear from the code.
- `src/core`, `src/client/look.ts` and `src/client/made.ts` use no DOM and no files, so that they can be tested as they are.
- The package has no dependencies: what it needs is bundled into `dist/`. Add to `devDependencies` only.
- A fixed bug gets a test that failed before.
