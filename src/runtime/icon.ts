/** Put around the icons a file imports. Runs in server components too, so no hooks here. */
import { createElement, forwardRef, type ComponentType } from "react"
import { Swap } from "./swap.ts"

const wrapped = new WeakMap<object, unknown>()
const hugeicons = new WeakMap<object, string>()

export function icon(library: string, name: string, Own: ComponentType<any>) {
  const before = wrapped.get(Own)
  if (before) return before
  const Icon = forwardRef<unknown, object>((given, ref) => {
    const props = ref ? { ...given, ref } : given
    return createElement(Swap, { library, name, props, children: createElement(Own, props) })
  })
  Icon.displayName = Own.displayName ?? Own.name ?? name
  wrapped.set(Own, Icon)
  return Icon
}

/** Hugeicons are drawings given to one component: remember which is which. */
export function drawing(name: string, icon: object) {
  hugeicons.set(icon, name)
  return icon
}
export function hugeicon(Own: ComponentType<any>) {
  const before = wrapped.get(Own)
  if (before) return before
  const Icon = forwardRef<unknown, { icon: object }>((given, ref) => {
    const own = ref ? { ...given, ref } : given
    const name = hugeicons.get(given.icon)
    if (!name) return createElement(Own, own)
    const { icon: _, altIcon: __, showAlt: ___, primaryColor: ____, secondaryColor: _____, disableSecondaryOpacity: ______, ...props } = own as Record<string, unknown>
    return createElement(Swap, { library: "hugeicons", name, props, children: createElement(Own, own) })
  })
  Icon.displayName = "HugeiconsIcon"
  wrapped.set(Own, Icon)
  return Icon
}
