import { createElement, useSyncExternalStore, type ReactNode, type SVGAttributes } from "react"
import { store } from "./store.ts"

const listen = (listener: () => void) => {
  store().listeners.add(listener)
  return () => void store().listeners.delete(listener)
}

type IconProps = SVGAttributes<SVGSVGElement> & { size?: number | string; weight?: unknown; mirrored?: unknown; absoluteStrokeWidth?: unknown }

/** The app's own icon, or the same one of the library chosen in the panel. */
export function Swap({ library, name, props, children }: { library: string; name: string; props: IconProps; children?: ReactNode }) {
  const chosen = useSyncExternalStore(listen, () => store().library, () => null)
  const drawing = chosen && chosen !== library ? store().drawings?.icons[name] : undefined
  if (!drawing) return children
  const { size = chosen === "phosphor" ? "1em" : 24, color, style, stroke: _, strokeWidth: __, weight: ___, mirrored: ____, absoluteStrokeWidth: _____, children: ______, ...rest } = props
  const attributes = Object.fromEntries(
    Object.entries(store().drawings!.attributes[drawing[0]]!).map(([key, value]) => [key.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()), value])
  )
  return createElement("svg", {
    xmlns: "http://www.w3.org/2000/svg", width: size, height: size, "aria-hidden": rest["aria-label"] ? undefined : true,
    ...attributes, ...rest, style: color ? { color, ...style } : style, dangerouslySetInnerHTML: { __html: drawing[1] },
  })
}
