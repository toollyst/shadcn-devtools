/** The look that the components of this page are shown in. */
import { useSyncExternalStore } from "react"
import { menus, sheets, styles } from "virtual:looks"
import type { Preview } from "../../../src/protocol.ts"

let current = 0
const listeners = new Set<() => void>()

/** One class string in the look shown now. */
export const look = (values: string[], map: string) => values[map.charCodeAt(current % map.length) - 48]
/** Variants, made once in each look. */
export function live<T extends (...given: never[]) => unknown>(make: () => T) {
  const made: T[] = []
  return ((...given) => (made[current] ??= make())(...given)) as T
}
const listen = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export const useLook = () => useSyncExternalStore(listen, () => current)

// The stylesheet of the page is that of shadcn's own looks. Each look by others has one instead.
const own = () => document.querySelector<HTMLElement & { media: string }>('link[rel="stylesheet"][href*="/index-"],style[data-vite-dev-id$="/src/index.css"]')
const links = new Map<string, Promise<HTMLLinkElement>>()
export function getSheet(name: string) {
  let link = links.get(name)
  if (!link) {
    link = sheets[name]!().then(
      ({ default: href }) =>
        new Promise((done, failed) => {
          const element = Object.assign(document.createElement("link"), { rel: "stylesheet", href, media: "not all" })
          element.onload = () => done(element)
          element.onerror = failed
          document.head.append(element)
        })
    )
    links.set(name, link)
    link.catch(() => links.delete(name))
  }
  return link
}

let wanted = 0
export async function wear({ style, menuColor }: Pick<Preview, "style" | "menuColor">) {
  const mine = ++wanted
  const name = style ?? "vega"
  const sheet = name in sheets ? await getSheet(name).catch(() => null) : undefined
  // Another was chosen while this one was on its way.
  if (mine !== wanted || sheet === null) return
  const all = await Promise.all([...links.values()].map((link) => link.catch(() => null)))
  if (mine !== wanted) return
  // Rules and classes change in one go, so that nothing is seen half way.
  for (const link of all) if (link) link.media = link === sheet ? "all" : "not all"
  const mainSheet = own()
  if (mainSheet) mainSheet.media = sheet ? "not all" : "all"
  document.body.className = document.body.className.replace(/\bstyle-\S+|$/, ` style-${name}`).trim()
  current = styles.indexOf(name) + styles.length * Math.max(menus.indexOf(menuColor ?? "default"), 0)
  for (const listener of listeners) listener()
}

/** By the name it has in shadcn, whose charts ask it for the style. */
export const useDesignSystemSearchParams = () => [{ style: styles[useLook() % styles.length]! }] as const
