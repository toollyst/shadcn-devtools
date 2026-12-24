# shadcn-devtools

Try the styles, themes, fonts and radius of [shadcn/ui](https://ui.shadcn.com/create) on your own running app. A small button in the corner of the page opens a panel; what you press shows at once.

- **No file is changed.** Components are restyled in the dev server's memory. Reset, or stop using it, and nothing is left.
- **Your own changes stay.** A component you edited by hand keeps your classes in every style.
- **Development only.** `vite build` gives the same files with and without it.

```ts
// vite.config.ts
import { shadcnDevtools } from "shadcn-devtools/vite"

export default defineConfig({
  plugins: [react(), tailwindcss(), shadcnDevtools()],
})
```

That line is all there is to add, and to take out. Needs Vite and Tailwind CSS 4. Not published yet.

## Work on it

```bash
pnpm install
pnpm dev        # the example app on http://localhost:5173
pnpm test
pnpm upstream   # has shadcn changed or added a style? (--update makes data/ again)
```

How it works, what it cannot do and what comes next: [docs/how-it-works.md](docs/how-it-works.md).

Independent project. Styles, themes and components come from [shadcn-ui/ui](https://github.com/shadcn-ui/ui) (MIT, [licence](data/LICENSE-shadcn-ui.md)).
