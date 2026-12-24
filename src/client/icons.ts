/** Which icon library is shown. The icons themselves are swapped where the app imports them. */
type Store = { library: string | null; listeners: Set<() => void> }

export function showIcons(library: string | null) {
  const store: Store = ((globalThis as { __shadcnDevtoolsIcons?: Store }).__shadcnDevtoolsIcons ??= { library: null, listeners: new Set() })
  if (store.library === library) return
  store.library = library
  for (const listener of store.listeners) listener()
}
