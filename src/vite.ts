import type { HtmlTagDescriptor, Plugin, Update } from "vite"
import { PATH } from "./protocol.ts"
import { Devtools } from "./server/devtools.ts"

/**
 * Try shadcn/ui looks on the running app. Works in `vite dev` only: `vite build`
 * never sees it.
 */
export function shadcnDevtools(): Plugin {
  let devtools: Devtools

  return {
    name: "shadcn-devtools",
    apply: "serve",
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
          const modules = files.flatMap((file) => [...(graph.getModulesByFile(file) ?? [])])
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
}

export default shadcnDevtools
