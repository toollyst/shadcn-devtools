import type { HtmlTagDescriptor, Plugin, Update } from "vite"
import { PATH } from "./protocol.ts"
import { Devtools } from "./server/devtools.ts"

/**
 * Try shadcn/ui looks on the running app. Works in `vite dev` only: `vite build`
 * never sees it.
 */
export function shadcnDevtools(): Plugin[] {
  let devtools: Devtools
  // `vite preview` and Vitest also "serve", but there the app is to be just as it is in its files.
  const apply: Plugin["apply"] = (_, { command, isPreview }) => command === "serve" && !isPreview && !process.env.VITEST

  const main: Plugin = {
    name: "shadcn-devtools",
    apply,
    enforce: "pre",

    configResolved(config) {
      devtools = new Devtools(config.root)
    },

    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        devtools.handle(request, response).then((ours) => ours || next(), next)
      })

      devtools.onChange = async ({ components, css }) => {
        const files = [...(css ? devtools.stylesheets : []), ...(components ? devtools.components.keys() : [])]
        const timestamp = Date.now()
        for (const environment of Object.values(server.environments)) {
          const graph = environment.moduleGraph
          // The files Tailwind reads classes from are also there as "assets" of the stylesheet: not those.
          const modules = files.flatMap((file) => [...(graph.getModulesByFile(file) ?? [])]).filter((module) => module.type !== "asset")
          const seen: Set<(typeof modules)[number]> = new Set()
          const updates: Update[] = []
          for (const module of modules) {
            if (module.isSelfAccepting) {
              // All in one update, instead of one each.
              graph.invalidateModule(module, seen, timestamp, true)
              updates.push({ type: "js-update", path: module.url, acceptedPath: module.url, timestamp })
            } else await environment.reloadModule(module)
          }
          if (updates.length) environment.hot.send({ type: "update", updates })
        }
      }
    },

    transformIndexHtml(): HtmlTagDescriptor[] {
      return [{ tag: "script", attrs: { type: "module", src: `${PATH}/client.js` }, injectTo: "head" }]
    },

    transform: {
      // Before every other plugin, so that it reads the person's own source.
      order: "pre",
      handler(code, id) {
        const [file = "", query] = id.split("?")
        if (query && !/^[tv]=/.test(query)) return
        return devtools.transform(file, code)
      },
    },
  }

  const icons: Plugin = {
    name: "shadcn-devtools:icons",
    apply,
    enforce: "pre",
    transform: {
      order: "pre",
      handler(code, id) {
        const [file = "", query] = id.split("?")
        if (query && !/^[tv]=/.test(query)) return
        return devtools.transformIcons(file, code)
      },
    },
  }
  return [main, icons]
}

export default shadcnDevtools
