# shadcn-devtools

Try everything [ui.shadcn.com/create](https://ui.shadcn.com/create) offers on your own running app. A small button in the corner of the page opens a panel; what you press shows at once, with your data, and with the menu or dialog you have open.

- **Look**: style, base color, theme, chart color, fonts, icons, radius, menus. Light and dark, shuffle with locks, undo and redo.
- **By others**: ten more styles, among them Brut UI, Neobrutal UI, materialcn and ui95, and 42 themes of tweakcn.
- **Fine-tune**: every color in OKLCH with its text contrast, radius, spacing, letter spacing, shadows.
- **Use it**: copy the preset code, the `shadcn apply` command or the CSS; paste a code or an address of create; or write the look into your files and take it back later.

What it holds to:

- **Trying changes no file.** Components are restyled in the dev server's memory. Reset, and nothing is left.
- **Writing is a step of its own.** It lists the files first, changes only classes and variables, and can be taken back even after you edited those files: your later edits stay.
- **Your own changes stay.** A component you edited by hand keeps your classes in every style.
- **Development only.** A production build is the same with and without it.

## Add it

```ts
// vite.config.ts
import { shadcnDevtools } from "shadcn-devtools/vite"

export default defineConfig({
  plugins: [react(), tailwindcss(), shadcnDevtools()],
})
```

```ts
// next.config.ts
import { withShadcnDevtools } from "shadcn-devtools/next"

export default withShadcnDevtools(nextConfig)
```

That is all there is to add, and to take out. Needs Tailwind CSS 4 and Vite, or Next.js 16 (Turbopack or webpack). Not published yet.

## Work on it

```bash
pnpm install
pnpm dev        # the Vite example
pnpm dev:next   # the Next.js example on http://localhost:5320
pnpm test
pnpm upstream   # has shadcn changed or added a style? (--update makes data/ again)
```

After a change in `src/`, run `pnpm build` and start the dev server again.

How it works, what was measured and what it cannot do: [docs/how-it-works.md](docs/how-it-works.md).

Independent project. Styles, themes and components come from [shadcn-ui/ui](https://github.com/shadcn-ui/ui) (MIT, [licence](data/LICENSE-shadcn-ui.md)); the icons from Lucide, Tabler, Phosphor, Hugeicons and Remix Icon ([licences](data/icons/LICENSES.md)); the looks and themes by others from the projects named in [their licences](data/community/LICENSES.md).
