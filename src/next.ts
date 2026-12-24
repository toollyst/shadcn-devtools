import fs from "node:fs"
import http from "node:http"
import https from "node:https"
import path from "node:path"
import { PATH } from "./protocol.ts"
import { Devtools } from "./server/devtools.ts"
import { projectFiles } from "./server/files.ts"

// Next's own types would tie us to one version of it; only what is touched here is named.
type Config = { turbopack?: { rules?: Record<string, unknown> }; webpack?: ((config: any, context: any) => any) | null } & Record<string, any>
type Given<C> = C | ((phase: string, context: any) => C | Promise<C>)

const DEVELOPMENT = "phase-development-server"

/**
 * Try shadcn/ui looks on the running app. Works in `next dev` only: every other
 * command gets the config just as it was given.
 */
export function withShadcnDevtools<C extends object>(given: Given<C>) {
  return async (phase: string, context: unknown): Promise<C> => {
    const config = typeof given === "function" ? await (given as (phase: string, context: unknown) => C | Promise<C>)(phase, context) : given
    return phase === DEVELOPMENT ? (add(config as Config) as C) : config
  }
}
export default withShadcnDevtools

function add(config: Config): Config {
  const root = process.cwd()
  const devtools = new Devtools(root)
  listen(devtools)

  // Within the app's folder, since Turbopack reads nothing outside its root.
  const loader = path.join(devtools.cache, "loader.cjs")
  const options = { root, home: devtools.home }
  const code = /data-slot|cva\(|<body|["'](lucide-react|@tabler\/icons-react|@phosphor-icons\/react(\/ssr)?|@hugeicons\/(react|core-free-icons)|@remixicon\/react)["']/
  const style = /@import\s+["']tailwindcss["']/
  const rule = (content: RegExp) => ({ condition: { all: [{ not: "foreign" }, { content }] }, loaders: [{ loader, options }] })
  const rules = { ...config.turbopack?.rules }
  const put = (glob: string, ours: unknown) => {
    const before = rules[glob]
    rules[glob] = before === undefined ? ours : [ours, ...(Array.isArray(before) ? before : [before])]
  }
  for (const end of ["tsx", "jsx", "ts", "js"]) put(`*.${end}`, rule(code))
  put("*.css", rule(style))

  // Turbopack sees for itself that a file we depend on has changed. webpack does not look
  // into node_modules, so there it is told.
  const compilers = new Set<{ watching?: { invalidate(): void } }>()
  devtools.onChange = () => {
    for (const compiler of compilers) compiler.watching?.invalidate()
  }

  return {
    ...config,
    turbopack: { ...config.turbopack, rules },
    webpack(webpack: any, context: any) {
      // Not a plain `test`: Next takes that for a CSS set-up of the app's own and drops its own.
      webpack.module.rules.push({ resource: { and: [/\.([jt]sx?|css)$/, { not: /node_modules/ }] }, enforce: "pre", use: [{ loader, options }] })
      webpack.plugins.push({ apply: (compiler: { watching?: { invalidate(): void } }) => void compilers.add(compiler) })
      return config.webpack ? config.webpack(webpack, context) : webpack
    },
  }
}

const HOOK = Symbol.for("shadcn-devtools")

/**
 * Takes the panel's requests from the server that `next dev` runs anyway, before
 * Next sees them. So there is no other server, port or address, and no file of the app is needed.
 */
function listen(devtools: Devtools) {
  devtools.find = () => projectFiles(devtools.root).filter((file) => fs.existsSync(file))
  const shared = globalThis as { [HOOK]?: Devtools }
  const first = !shared[HOOK]
  // Next reads its config anew when that changes: the last one answers.
  shared[HOOK] = devtools
  if (!first) return
  for (const { prototype } of [http.Server, https.Server]) {
    const { emit } = prototype
    prototype.emit = function (this: http.Server, event: string | symbol, ...given: any[]) {
      if (event !== "request" || !given[0]?.url?.startsWith(`${PATH}/`)) return emit.apply(this, [event, ...given] as unknown as Parameters<typeof emit>)
      const [request, response] = given as [http.IncomingMessage, http.ServerResponse]
      shared[HOOK]!.handle(request, response).catch(() => response.destroy())
      return true
    } as typeof emit
  }
}
