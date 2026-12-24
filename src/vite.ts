import fs from "node:fs"
import path from "node:path"
import type { HtmlTagDescriptor, Plugin, Update, ViteDevServer } from "vite"
import { detect, hasComponent, restyle, type StyleData } from "./core/restyle.ts"

const CLIENT_ID = "virtual:shadcn-devtools"
const client = path.join(import.meta.dirname, "client/index.ts")
const TAILWIND = /@import\s+(["'])tailwindcss\1[^;]*;/

/** What the panel shows about one component file. */
export type FileState = {
  name: string
  file: string
  installed: string
  switched: number
  edited: number
  missing: number
}

export type ServerState = {
  /** The style asked for, or null for the app's own look. */
  style: string | null
  files: FileState[]
  baseColor: string | null
}

type Own = { base: string; style: string; score: number }

/**
 * Try shadcn/ui looks on the running app. Works in `vite dev` only, and only in
 * memory: the files on disk are read, never written.
 */
export function shadcnDevtools(): Plugin {
  const data: StyleData = JSON.parse(
    fs.readFileSync(path.join(import.meta.dirname, "../data/components.json"), "utf8")
  )
  const classes = [...new Set(data.strings.flatMap((value) => value.split(" ")))].filter(Boolean)
  // All of them from the start: Tailwind keeps its compiler while the file on disk stays the same.
  const source = `@source inline(${JSON.stringify(classes.join(" "))});`

  let root = process.cwd()
  let style: string | null = null
  const files = new Map<string, FileState>()
  const found = new Map<string, { code: string; own: Own }>()

  const state = (): ServerState => ({ style, files: [...files.values()], baseColor: baseColor(root) })

  /** Sends all component modules anew in one update. The CSS holds every style already, so it stays. */
  const reload = async (server: ViteDevServer) => {
    const timestamp = Date.now()
    for (const environment of Object.values(server.environments)) {
      const graph = environment.moduleGraph
      const modules = [...files.keys()].flatMap((file) => [...(graph.getModulesByFile(file) ?? [])])
      const seen: Set<(typeof modules)[number]> = new Set()
      const updates: Update[] = []
      for (const module of modules) {
        if (module.isSelfAccepting) {
          graph.invalidateModule(module, seen, timestamp, true)
          updates.push({ type: "js-update", path: module.url, acceptedPath: module.url, timestamp })
        } else await environment.reloadModule(module)
      }
      if (updates.length) environment.hot.send({ type: "update", updates })
    }
  }

  return {
    name: "shadcn-devtools",
    apply: "serve",
    enforce: "pre",

    configResolved(config) {
      root = config.root
    },

    configureServer(server) {
      server.ws.on("shadcn-devtools:hello", (_, socket) => {
        socket.send("shadcn-devtools:state", state())
      })
      server.ws.on("shadcn-devtools:style", async (next: unknown) => {
        const wanted = typeof next === "string" && data.styles.includes(next) ? next : null
        if (wanted !== style) {
          style = wanted
          await reload(server)
        }
        server.ws.send("shadcn-devtools:state", state())
      })
    },

    resolveId(id) {
      if (id === CLIENT_ID) return client
    },

    transformIndexHtml(): HtmlTagDescriptor[] {
      return [
        {
          tag: "script",
          attrs: { type: "module", src: `/@id/${CLIENT_ID}` },
          injectTo: "head",
        },
      ]
    },

    transform: {
      // Before every other plugin, so that it reads the person's own source.
      order: "pre",
      handler(code, id) {
        const [file = "", query] = id.split("?")
        if (query && !/^[tv]=/.test(query)) return
        if (file.includes("/node_modules/")) return

        if (file.endsWith(".css")) {
          if (!TAILWIND.test(code)) return
          return { code: code + "\n" + source, map: null }
        }

        if (!/\.[jt]sx$/.test(file)) return
        const name = path.basename(file).replace(/\.[jt]sx$/, "")
        if (!hasComponent(data, name) || !/data-slot|cva\(/.test(code)) return

        let known = found.get(file)
        if (known?.code !== code) {
          known = { code, own: detect(code, name, data) }
          found.set(file, known)
        }
        const { own } = known
        if (own.score < 0.5) {
          files.set(file, { name, file: path.relative(root, file), installed: "", switched: 0, edited: 0, missing: 0 })
          return
        }
        const result = restyle(code, name, own, style ?? own.style, data)!
        files.set(file, {
          name,
          file: path.relative(root, file),
          installed: `${own.base}-${own.style}`,
          switched: result.switched,
          edited: result.edited,
          missing: result.missing.length,
        })
        if (!style || style === own.style) return
        return { code: result.code, map: result.map }
      },
    },
  }
}

/** The base colour the app was set up with, from the nearest components.json. */
function baseColor(root: string) {
  try {
    const config = JSON.parse(fs.readFileSync(path.join(root, "components.json"), "utf8"))
    return (config.tailwind?.baseColor as string) ?? null
  } catch {
    return null
  }
}

export default shadcnDevtools
