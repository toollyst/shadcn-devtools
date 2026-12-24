/** Which icon library is shown. The icons themselves are swapped where the app imports them. */
import { store } from "../runtime/store.ts"
import { getIcons } from "./link.ts"

let wanted: string | null = null

export async function showIcons(library: string | null) {
  if (wanted === library) return
  wanted = library
  const drawings = library ? await getIcons(library) : null
  // Another may have been chosen while this one was on its way.
  if (wanted !== library) return
  const now = store()
  now.library = drawings ? library : null
  now.drawings = drawings
  for (const listener of now.listeners) listener()
}
