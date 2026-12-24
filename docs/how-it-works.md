# How it works

Colours and radius are CSS variables: the panel sets them in one `<style>` element. Fonts come from Google Fonts, in the browser. The style is the hard part, because an installed component carries the finished classes of one style.

## Two ways, measured

The example app has 63 components installed by the shadcn CLI in `base-vega`, one of them (`badge`) changed by hand. It was shown in Luma both ways and compared with a copy on which the real `shadcn apply` had been run: every computed property of all 160 elements of the page, transitions and animations left out.

| | Elements that differ from real Luma |
|---|---|
| Nothing done (Vega) | 95 of 160 |
| A. CSS from outside, on `data-slot` | 33 of 160 |
| **B. Components restyled by the dev server** | **0 of 160** |

**A cannot** tell the variants of `button`, `badge`, `toggle`, `alert`, `item`, `marker` and `sidebar` apart (they set no `data-variant` or `data-size`), reach the 134 of 444 rules that belong to no `data-slot`, take away the old style's classes, or know a class of yours from one of the component's.

**B is what this is.** For every string of classes in every component, `data/components.json` holds what each style makes of it. The plugin finds those strings in your file, works out what you added and took out, and puts the same change on the new style's string.

Compared as source with `shadcn apply` for all 7 other styles: 63 of 63 files the same in five of them, 62 of 63 in Luma and Rhea.

## The parts

| | |
|---|---|
| `src/core` | Restyling a component, wrapping icons, editing CSS variables. Text in, text out. |
| `src/server/devtools.ts` | The same under every dev server: what is shown, writing to files and taking back, answering the panel at `/__shadcn-devtools/`. |
| `src/vite.ts` | A Vite plugin. Changed components go to the browser in one hot update, so state and open menus stay. |
| `src/next.ts`, `src/loader.ts` | A loader for Turbopack and webpack. The panel's requests are taken from the server that `next dev` runs anyway, before Next sees them: no other server or port, no file such as `proxy.ts` in the app. |
| `src/client` | The panel, in a Shadow DOM. |
| `src/runtime` | The wrapper around the app's icons. |

What it keeps lies in the app's `node_modules/.cache/shadcn-devtools`: the look shown last, and the way back of what was written.

**Menus.** Inverted and translucent menus are classes that the shadcn CLI puts in when it installs. They are put in, and taken out, in the same way as a style.

**Icons.** Each icon the app imports by name from one of the five libraries gets a wrapper, which draws the same icon of the library chosen. Which are the same comes from shadcn's own list (175) and beyond it from equal names; one without a counterpart stays. Icons are shown only, not written: that needs another package.

**Shadows and spacing.** Tailwind writes shadows into the classes themselves, so the stylesheet is made once more, with shadows read from variables, when the first of them is moved.

## The panel

It lives in a shadow root, in the browser's top layer. A look is a template, which is a style of create or by others, and the settings changed in it (`Look` in `src/client/look.ts`). Before one is chosen it is the style that the app has. Another template comes as it is, and what was changed in the last one is forgotten, but for the steps to undo. A theme by others is a setting too, which puts off the colors, fonts and sizes that it brings itself (`changed`). Rows with nothing changed name where theirs comes from.

Base color, theme and chart color also take a color of one's own, which stands in the look as itself (`src/client/made.ts`). A theme is that very color, with words on it that can be read, a lighter one on dark ground where it would be lost, and five for charts. A base color tints the neutral greys as much as the tinted ones of create, each as light as before. A code of create cannot carry them, and the panel says so.

How it behaves, and after whom:

- A list opens on the way down of the press, and an option can be taken by holding and letting go over it, as in the menus of the system. The keyboard goes through it with the focus staying in the field to find.
- An option that one rests on is tried on in the app after 80 ms (120 ms for a template, which the dev server has a part in). Taking it is one step to undo; Escape, or a press elsewhere, brings back what was there. The theme picker of VS Code does the same after 200 ms (`tryOn`, `takeOff`, `wear` in `src/client/dress.ts`).
- The classes of all the styles of create come into the stylesheet when the panel is first opened (`getWarm`), so that already the first of them shows at once, and not after a second or two.
- A list opens in the place of the value, and the name before it stays in sight: with a few options the one chosen lies on the value, as in Base UI's Select (`alignItemWithTrigger`) and the menus of macOS; with many the value turns into the field to find, with the options below, or above where there is more room (`over` in `src/client/index.ts`). Values and options begin at one line.
- The panel is as high as what is in it, at most 486, and always stands in the corner, also while a section folds.
- Scrollbars are drawn over the content and take no room, as in the Scroll Area of Base UI and Radix: seen while one points at a list or scrolls it (`src/client/scroll.ts`). The scrolling itself is the browser's.
- Lists unfold from the value in 160 ms and go in 100, with nothing moving when the keyboard opened them (Emil Kowalski's animation standards; Rauno Freiberg's and Vercel's interface guidelines). All of it is in `src/client/motion.ts`.
- Each section has a title and folds; which ones is remembered (`turned` in `src/client/state.ts`). A row only says its part in it: Body and Headings under Typography. All values stand in one line at the left, numbers too, with their slider to the right, and the name of a font is written in that font.
- Each template has a mark: that of create, or one drawn after its button for the looks by others (`src/client/marks.ts`).
- A dot marks what is not as the template has it. Rows that became another by a template, a shuffle or an undo light up for a moment.

It is drawn as HTML and laid over what stands there with only the differences changed (`morph` in `src/client/ui.ts`), so a held slider and the scrolling stay.

The dev server has one look to serve. With the app open in two browsers, the look chosen last goes for both: each choice has its time, and the server tells it on (`Chosen` in `src/protocol.ts`).

## Writing and taking back

The change of a style also runs backwards. Vega to any style and back gives the very same file for all 62 unedited components. Before anything is written, each file is kept as it was and as it will be. To take it back:

- a file not touched since becomes just what it was;
- in one edited since, the classes and variables that were written go back one by one, and all else stays. A variable changed since keeps the new value.

Tested in `test/apply.test.ts`, and by hand in both examples.

Only the page's own origin or one on this computer may ask, and writing works only when the app is open at `localhost` or an IP address.

## Checked

- Production builds with and without: Vite, all files the same; Next.js, all JavaScript and CSS the same (its pages carry a new build id each time).
- Vite 8, Next.js 16.5 with Turbopack and with webpack, server components, a workspace with its components in `packages/ui`.
- Styles against the real `shadcn apply`: above.

## What it cannot do yet

- A component is known by its file name: a renamed `button.tsx` is left alone.
- Old `new-york` components are found and restyled by likeness; in 57 of them the average was 0.89, and `accordion` and `select` come out only in part. The panel names what was not fully switched. The still older `default` style and Tailwind prefixes are not handled.
- Classes that a style adds where yours has no `className` at all: one place, the copy button of `code-block` in Luma and Rhea.
- Next.js with the pages router needs a `pages/_document` for the panel to appear.
- Radix, React Aria and UI SDK have their data but were not tried in a running app. React Router, TanStack Start and Astro, neither.
- Fonts come from Google Fonts, in the browser; the name of the font chosen is all that is asked for.

## Data

`data/` is part of the package; the tool never asks shadcn for anything. `pnpm upstream` is for us: it compares the shadcn commit that `data/` was made from with the newest, and says which styles are new, changed or gone. Styles and bases are read from shadcn's own lists, so a new one comes in by itself. `.github/workflows/upstream.yml` does this weekly and opens a pull request, once the repository is on GitHub. Icons are made by `scripts/build-icons.ts`, by hand.

## Styles by others

Survey of shadcn's registry directory, 24 December 2026: 673 registries, 606 answered.

- 91 offer themes: only variables, easy to add.
- 169 have at least 6 of 12 basic components drawn in their own way.
- 39 of those export every name our `button`, `card`, `input`, `dialog`, `tabs` and `badge` export (at least four of the six were there to compare), so the dev server could serve theirs in place of yours. Among them cupertinoui, neobrutal-ui, materialcn, ui95, glasscn, neon-ui.

Of the MIT ones, the classes of 11 line up with ours well enough to be further styles here. Ten are in: Blode, Brut UI, glasscn, herocn, materialcn, Neobrutal UI, SortUI, ui95, Uiable, VectorStudio. s7ui was tried and left out, as it draws its own glyphs in place of icons. Beside them are 42 themes of tweakcn (Apache-2.0).

`scripts/gather-community.ts <a checkout of tweakcn>` reads their registries, by hand and not by the weekly look. It checks that the repository's licence is MIT and takes text only: classes, variables, CSS and names of fonts. None of their code is run or kept, nor any address of a file elsewhere. What it gathered is in `data/community/`, with the licences. `build-data.ts` then lays it beside ours:

- each string goes to the one of ours in the same function that is most alike; several strings on one element become one;
- a component of which less than 60 of 100 strings are found, or that they do not have, takes the official style nearest to theirs (`materialcn` has the most of these);
- only classes change. Where they have another element inside, such as a sliding mark behind a tab, yours has none.

Such a look also brings its own Tailwind theme and rules, so the stylesheet is compiled again when you go to or from one. Written to files, its rules stand in one block with its name, address and licence, and go out in one piece. `components.json` keeps the style it had, as shadcn does not know these. For the same reason the code of create cannot carry them, and the panel says so.

Glasscn has no colours of its own and Brut UI no dark ones.

## The showcase page

`site/` shows every component of shadcn/ui and AI Elements with the panel beside them, as a page without a server (`.github/workflows/site.yml` puts it on GitHub Pages). What the dev server does to an app when a look is chosen is done there ahead, for this page only, by `site/looks.ts`:

- The page is an app itself, with the sidebar, the bar and the search of shadcn/ui, so all around a component follows the look, too. `site/src/gallery/places.ts` is its menu; a component left out of it, or in it twice, stops the page.
- Each class string of a component becomes a call that picks one of its values, worked out for every look with the same `restyle` as in an app. Components ask for the look shown now, so they are drawn anew and keep what was typed or opened in them.
- Each look by others has a stylesheet of its own, loaded when it is first shown. Sheet and classes change in one go.
- `site/src/devtools/link.ts` stands in the place of `src/client/link.ts`, so the panel is the very one of an app. It has no files to write to, and says so.

A string that would be read only once and so not follow makes the build fail.
