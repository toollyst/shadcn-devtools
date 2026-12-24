# Architecture

How the parts fit together, for whoever changes the code. For the reasons and measurements behind it, see [how-it-works.md](how-it-works.md).

## The idea in one minute

An installed shadcn/ui component carries the finished Tailwind classes of one style. To show another style, the dev server swaps those classes in memory before it gives the file out:

```tsx
// button.tsx on disk (Vega)          what the browser gets (Luma)
cva("… rounded-md …")          →      cva("… rounded-4xl …")
```

Everything else (colors, radius, spacing, fonts) is CSS variables, which the panel sets in the page itself.

So there are two halves:

- **The dev server half** knows the files. It restyles components, compiles the stylesheet, and writes to files when asked to.
- **The browser half** is the panel. It knows the chosen look, sets the variables, and tells the dev server which style to serve.

```mermaid
flowchart LR
  subgraph browser [Browser]
    panel["Panel<br>src/client"]
    app["Your app"]
  end
  subgraph server [Dev server]
    plug["Vite plugin or Next.js loader<br>src/vite.ts, src/next.ts, src/loader.ts"]
    dev["Devtools<br>src/server/devtools.ts"]
    core["Text in, text out<br>src/core"]
  end
  data[("data/*.json")]
  files[("Your files")]

  panel -- "sets variables, fonts, icons" --> app
  panel -- "POST preview, apply, undo" --> dev
  dev -- "events: state" --> panel
  files -- read --> plug --> dev --> core
  data --> dev
  plug -- "restyled components, hot update" --> app
  dev -- "only on apply and undo" --> files
```

## Source layout

| Path | What is in it | May use |
|---|---|---|
| `src/core/` | Finding and swapping class strings, wrapping icons, editing CSS variables | Text only |
| `src/server/devtools.ts` | One class, `Devtools`, the same under every dev server | Node |
| `src/vite.ts` | The Vite plugin | Node, Vite |
| `src/next.ts`, `src/loader.ts` | The Next.js wrapper, and its loader for Turbopack and webpack | Node |
| `src/client/` | The panel | The browser |
| `src/runtime/` | The wrapper that the app's icons get | React, from the app |
| `src/protocol.ts` | The types of everything the two halves say to each other | Types only |
| `src/vendor/preset.ts` | shadcn's own code for preset codes, copied by `pnpm data` | |
| `types/` | The public types, written by hand | |
| `data/` | What each style makes of each class string, and themes, fonts, icons. Generated | |
| `scripts/` | Building, making `data/`, checking the package | Node |
| `site/` | The [showcase page](how-it-works.md#the-showcase-page) | |
| `examples/` | Two apps to try it on. Their components are shadcn's originals, but for one edited `badge` | |

`scripts/build.ts` bundles `src/` into:

| File in `dist/` | From | Runs in |
|---|---|---|
| `client.js` | `src/client/index.ts` | The browser, as `/__shadcn-devtools/client.js` |
| `vite.mjs`, `next.mjs` | `src/vite.ts`, `src/next.ts` | Your config |
| `loader.cjs` | `src/loader.ts` | Workers of Turbopack or webpack |
| `icon.mjs`, `swap.mjs`, `store.mjs` | `src/runtime/` | Your app |

## What happens when a template is chosen

```mermaid
sequenceDiagram
  participant P as Panel
  participant D as Devtools
  participant B as Bundler
  participant A as App in the browser
  P->>P: setLook(): keep the look, one step to undo
  P->>A: dress(): variables and fonts, at once
  P->>D: POST preview { style: "luma", … }
  D->>D: checkedPreview(), write preview.json
  D->>B: onChange(): these files are no longer current
  B->>D: transform() for each component
  D->>D: detect() which style it has, restyle() to the new one
  B->>A: hot update, so that state and open menus stay
  D->>P: events: the new state
```

1. **`detect()`** compares a file's class strings with `data/components.json` to find the base (Base UI, Radix, …) and style it was installed in. Below a score of 0.5 the file is left alone.
2. **`restyle()`** pairs each string in the file with the one shadcn installed. The difference between the two is what you changed. It puts the same difference on the new style's string.
3. **The stylesheet** gets the classes of all official styles when the panel is first opened (`getWarm()`). The first choice would take a second or two otherwise.

## The two dev servers

| | Vite | Next.js |
|---|---|---|
| Panel gets into the page by | `transformIndexHtml` | The loader, which adds a script to the `<body>` of the root layout (`src/core/panel.ts`) |
| Files are changed in | The plugin's `transform` | The loader, in other processes than the server |
| Requests are answered by | A middleware | `http.Server`, before Next.js sees them (`listen()` in `src/next.ts`) |
| A new style reaches the bundler by | `onChange()`, as one hot update | `preview.json`, which each component depends on; webpack is told by `onChange()` |
| Component files are known from | What the page has asked for, and the files beside those | A walk through the project (`projectFiles()`) |

As the loader runs in processes of its own, the two sides of Next.js share their state through files. That is why the cache folder matters.

## The cache folder

`node_modules/.cache/shadcn-devtools` in the app. It is safe to delete, but then a written look can no longer be taken back.

| File | Holds |
|---|---|
| `preview.json` | What is served now: style, menus, whether shadows can be tuned |
| `chosen.json` | The whole look as the panel had it, and when it was chosen |
| `applied.json` | Each written file as it was before and after, for taking it back |
| `warm` | Exists once the classes of all styles are in the stylesheet |
| `nudge.css` | An empty file that the stylesheet imports. Rewriting it makes Tailwind compile again |
| `icon.mjs`, `swap.mjs`, `store.mjs`, `loader.cjs` | Copies from `dist/`, put here so that they find the app's own React, and so that Turbopack can read them |

## The protocol

All of it is under `/__shadcn-devtools/`. The types are in `src/protocol.ts`.

| Request | Body | Answer |
|---|---|---|
| `GET client.js` | | The panel |
| `GET icons/<library>.json` | | The drawings of an icon library |
| `GET events` | | Server-sent events, each a whole `ServerState` |
| `POST preview` | `PreviewRequest` | `{}`. The new state comes over `events` |
| `POST warm` | | `{}` |
| `POST apply` | `ApplyRequest` | `ApplyAnswer`. With `dry: true` it only lists the files |
| `POST undo` | | `ApplyAnswer` |

What keeps other sites out, as these requests can write files:

- An `Origin` has to be the app itself or this computer. Others get a 403.
- Every POST needs the header `x-shadcn-devtools`, which a page of another site cannot send.
- `apply` and `undo` also need the app to be open at `localhost` or an IP address.

Two browsers can have the app open, but there is one look to serve. Each choice carries its time (`Chosen`), and the last one goes for both.

The panel listens to `events` only while its tab is visible. A browser opens at most six connections to one server, so listening in every tab would block the seventh.

## The panel

It is plain TypeScript without a framework, in a shadow root, so that neither the app's styles nor its version of React matter.

| File | Role |
|---|---|
| `index.ts` | Starts it, draws it, and handles every press and key |
| `state.ts` | The one `state` object, and what is remembered in `localStorage` |
| `look.ts` | From a `Look` to variables, CSS and preset codes. No DOM |
| `made.ts` | Themes made from one color. No DOM |
| `dress.ts` | Puts the look on the app, and reads what the app has by itself |
| `views.ts` | The HTML of each view, as strings |
| `ui.ts` | Small pieces of HTML, and `morph()`, which changes only what differs |
| `link.ts` | The requests above. The showcase page has its own version of this file |
| `css.ts`, `motion.ts`, `scroll.ts`, `marks.ts`, `icons.ts`, `color.ts` | The panel's style, movement, scrollbars, template marks, icon swapping, and reading colors through the browser |

Two types to know:

- **`Look`** (`look.ts`) is what was chosen. **`null` means "as the template or the app has it"**, so `OWN`, with nothing but `null`, is the untouched app.
- **`Own`** (`look.ts`) is what the app has by itself, read by `readOwn()` in `dress.ts`. It is also `null` where the app matches none of the presets, for example with a primary color of its own.

A press always takes the same way: something in `ACTS` or a handler in `index.ts` changes `state`, then `draw()` builds the HTML from `state` and morphs it in. Nothing else changes the panel.

## Writing and taking back

`planned()` works out every change without writing, for both the dry run and the real one. `apply()` first saves each file's before and after to `applied.json`, then writes.

`undo()` compares each file with what was written:

| The file now | What happens |
|---|---|
| Is just as it was written | It becomes exactly what it was before |
| Was edited since | Classes and variables go back one by one, and your edits stay |
| Cannot be matched any more | It is left alone and named in `kept` |

## Where to change what

| To change | Look in |
|---|---|
| Which classes a style gives a component | Nowhere by hand: `data/` is generated, see [CONTRIBUTING.md](../CONTRIBUTING.md#take-over-what-is-new-in-shadcnui) |
| How your own classes are kept | `mergeClasses()` in `src/core/restyle.ts` |
| Which strings in a file count as classes | `collectSites()` in `src/core/sites.ts` |
| Which files are components | `isComponent()` in `src/server/devtools.ts` |
| What is written to the stylesheet | `planned()` in `src/server/devtools.ts`, `editCss()` in `src/core/css.ts` |
| Colors, radius, fonts and shadows of a look | `show()` in `src/client/look.ts` |
| Text and layout of the panel | `src/client/views.ts` |
| Size and colors of the panel | `src/client/css.ts` |
| How the app's own look is recognized | `readOwn()` in `src/client/dress.ts` |
| Which icons stand for each other | `scripts/build-icons.ts`, which makes `data/icons/` |
