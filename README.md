# shadcn-devtools

Try any [shadcn/ui](https://ui.shadcn.com) look on your own running app, then write the one you like to your files.

**[Open the live demo](https://toollyst.github.io/shadcn-devtools/)**

[![The panel open on a dashboard, restyled in Brut UI](https://raw.githubusercontent.com/toollyst/shadcn-devtools/main/docs/images/panel.png)](https://toollyst.github.io/shadcn-devtools/)

[ui.shadcn.com/create](https://ui.shadcn.com/create) shows a look on a sample page. This shows it on your pages, with your data and with the dialog you have open. It is a panel in the corner of the page while the dev server runs.

- **Trying changes no file.** Components are restyled in the dev server's memory.
- **Writing is a separate step.** It lists the files first and only changes classes and variables. You can take it back, even after you edited those files.
- **Your own changes stay.** A component you edited by hand keeps your classes in every style.
- **Development only.** Nothing of it is in a production build.

## Install

> Not on npm yet. Until the first release, build the package from this repository as described in [CONTRIBUTING.md](CONTRIBUTING.md#try-it-in-an-app-of-your-own).

```bash
npm install -D shadcn-devtools
```

Then add one line to your config.

**Vite**

```ts
// vite.config.ts
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { shadcnDevtools } from "shadcn-devtools/vite"

export default defineConfig({
  plugins: [react(), tailwindcss(), shadcnDevtools()],
})
```

**Next.js** (Turbopack or webpack)

```ts
// next.config.ts
import type { NextConfig } from "next"
import { withShadcnDevtools } from "shadcn-devtools/next"

const nextConfig: NextConfig = {}

export default withShadcnDevtools(nextConfig)
```

Start the dev server and open your app. The button in the bottom right corner opens the panel. There are no options to set.

| Needs | Version |
|---|---|
| Node.js | 20.19 or newer |
| Tailwind CSS | 4 |
| Vite | 6, 7 or 8 |
| or Next.js | 16, app router |
| shadcn/ui components | in your project, as `shadcn add` installs them |

## Use

1. **Choose a template.** Rest on one to see it in the app, press to take it. There are the official styles and ten by the community, among them Brut UI, Neobrutal UI, materialcn and ui95.
2. **Change the details.**
   - Base color, theme and chart color, each from a preset or a color of your own
   - Fonts and letter spacing
   - Icons, radius and spacing
   - Menus and shadows
   - Every single color, with the contrast of its text
3. **Press "Use this look".** From there you can:
   - write it to your files, after seeing which ones would change
   - copy the `shadcn apply` command, the preset code or the CSS

Worth knowing:

- **Shuffle** gives you a random look. Lock what should stay.
- **Undo and redo** cover every change in the panel.
- **"…"** switches between light and dark, moves the panel to the other side, hides it, and loads a preset code from ui.shadcn.com/create.
- **Icons are shown but not written**, as they need another package. The `shadcn apply` command takes care of that, but it reinstalls your components.

### Take a written look back

Open "Use this look" and take it back there. Files you have not touched since become exactly what they were. In files you edited, only the written classes and variables go back.

### Remove it

Take the line out of your config and uninstall the package. What it remembers is in `node_modules/.cache/shadcn-devtools`, which you can delete.

## What it cannot do yet

- It knows a component by its file name, so a renamed `button.tsx` is left alone.
- Older components in the `new-york` style are switched only in part in some cases. The panel names them before it writes.
- The even older `default` style and Tailwind prefixes are not supported.
- With the Next.js pages router, the panel needs a `pages/_document`.
- Radix, React Aria and UI SDK components are supported in the data, but have been tried less than Base UI.

Something looks wrong? See [troubleshooting](docs/troubleshooting.md).

## Documentation

| If you want to | Read |
|---|---|
| fix a problem in your app | [docs/troubleshooting.md](docs/troubleshooting.md) |
| set up the repository and change something | [CONTRIBUTING.md](CONTRIBUTING.md) |
| understand how the parts fit together | [docs/architecture.md](docs/architecture.md) |
| know why it is built this way, with measurements | [docs/how-it-works.md](docs/how-it-works.md) |
| publish a version | [docs/releasing.md](docs/releasing.md) |

## License

[MIT](LICENSE). This is an independent project, not part of shadcn/ui.

It carries work by others under their own licenses:

- Styles, themes and components from [shadcn-ui/ui](https://github.com/shadcn-ui/ui) ([MIT](data/LICENSE-shadcn-ui.md))
- Icons from Lucide, Tabler, Phosphor, Hugeicons and Remix Icon ([licenses](data/icons/LICENSES.md))
- Community looks and themes ([licenses](data/community/LICENSES.md))
