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

## Undo after applying

The same change runs backwards. Vega to any style and back gives the very same file for all 62 unedited components, and a file edited after the change keeps the edit when it goes back (`test/restyle.test.ts`). So applying to files, when it comes, can be undone without losing later work.

## What it cannot do yet

- Vite only, tried on Vite 8 with React and Base UI. Next.js needs a loader of its own.
- A component is known by its file name: a renamed `button.tsx` is left alone.
- Components from before these styles (`new-york`, `default`) and Tailwind prefixes are not handled.
- Classes that a style adds where yours has no `className` at all: one place, the copy button of `code-block` in Luma and Rhea.
- Not tried: components in `packages/ui` of a monorepo, server rendering, Radix, React Aria and UI SDK in a running app (their data is there).

## Data

`data/` is part of the package; the tool never asks shadcn for anything. `pnpm upstream` is for us: it compares the shadcn commit that `data/` was made from with the newest, and says which styles are new, changed or gone. Styles and bases are read from shadcn's own lists, so a new one comes in by itself.

## Styles by others

Survey of shadcn's registry directory, 24 December 2026: 673 registries, 606 answered.

- 91 offer themes: only variables, easy to add.
- 169 have at least 6 of 12 basic components drawn in their own way.
- 39 of those export every name our `button`, `card`, `input`, `dialog`, `tabs` and `badge` export (at least five of the six were there to compare), so the dev server could serve theirs in place of yours. Among them cupertinoui, neobrutal-ui, materialcn, ui95, glasscn, neon-ui.

Not looked at yet: their licences, whether their props fit too, and what they need installed.

## Next

1. The rest of create: base colour, chart colour, menu, icons, light and dark, shuffle, undo, preset codes in and out.
2. Styles and themes by others, after checking licences.
3. Fine adjustment of each token, and copying the result as CSS.
4. Applying to files, as a step of its own, with undo.
5. Next.js, monorepos, and `pnpm upstream` on a schedule.
