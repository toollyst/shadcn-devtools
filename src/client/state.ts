/** What is chosen, what is known of the app, and what the panel shows of it. */
import type { ApplyAnswer, ServerState } from "../protocol.ts"
import type { Oklch } from "./color.ts"
import { NO_TOKENS, OWN, previewOf, type Choice, type Look, type Own } from "./look.ts"

/** A template is chosen first, then its details are changed. */
export type Tab = "template" | "custom"
export type Shelf = "official" | "community" | "themes"
export type Part = "colors" | "type" | "shape"
export type Mode = "light" | "dark"
export type Saved = { look: Look; locks: Choice[]; open: boolean; tab: Tab; shelf: Shelf; part: Part; side: "left" | "right"; mode: Mode | null
  /** When the look was chosen, to know whether another browser chose later. */
  at: number
  /** What was changed in each template, by `keyOf`; and the one with changes that was left last. */
  drafts: Record<string, Look>; left: Look | null }

export const KEY = "shadcn-devtools"
const FIRST: Saved = { look: OWN, locks: [], open: false, tab: "template", shelf: "official", part: "colors", side: "right", mode: null, at: 0, drafts: {}, left: null }

/** With what a look kept by an earlier version of this tool does not have yet. */
export function whole(look: Partial<Look> | null | undefined): Look {
  const { font, fontHeading, ...tokens } = (look?.tokens ?? {}) as Partial<Look["tokens"]> & { font?: string; fontHeading?: string }
  const next = { ...OWN, ...look, tokens: { ...NO_TOKENS, ...tokens } }
  return { ...next, font: font ?? next.font, fontHeading: fontHeading ?? next.fontHeading }
}

export function load(): Saved {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? "{}")
    const tab = kept.tab === "custom" ? "custom" : FIRST.tab
    const shelf = ["official", "community", "themes"].includes(kept.shelf) ? kept.shelf : FIRST.shelf
    return { ...FIRST, ...kept, tab, shelf, at: kept.at ?? (kept.look ? 1 : 0), look: whole(kept.look) }
  } catch {
    return FIRST
  }
}

const STEPS = `${KEY}-steps`
/** The steps to undo, which are to outlive a page that Vite loads anew for a change of style. */
function steps(): { past: Look[]; future: Look[] } {
  try {
    const { past = [], future = [] } = JSON.parse(sessionStorage.getItem(STEPS) ?? "{}")
    return { past: past.map(whole), future: future.map(whole) }
  } catch {
    return { past: [], future: [] }
  }
}
export const saveSteps = () => sessionStorage.setItem(STEPS, JSON.stringify({ past: state.past.slice(-50), future: state.future.slice(-50) }))

export const state = {
  saved: load(),
  server: {
    preview: previewOf(OWN), chosen: { at: 0, look: null }, files: [], applied: null,
    app: { style: null, baseColor: null, iconLibrary: null, menuColor: "default", menuAccent: "subtle" },
  } as ServerState,
  /** The app's own look, as far as it can be told. */
  own: { ...OWN, tokens: undefined } as unknown as Own,
  ...steps(),
  /** The dev server is still at the change of components. */
  waiting: false,
  /** What stands open beside the panel, named like the `data-fly` of its button. */
  fly: null as string | null,
  /** Which of a pair of colours is edited, and it itself: a grey forgets its hue when written down. */
  face: "back" as "back" | "front",
  color: null as { name: string; value: Oklch } | null,
  /** The step in which the look is taken along: copied, or written to files. */
  using: false,
  plan: null as ApplyAnswer | null,
  notice: "",
  copied: "",
  /** A slider or the colour field is held. */
  sliding: false,
  hidden: false,
}

export const save = () => localStorage.setItem(KEY, JSON.stringify(state.saved))
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
export const touched = () => !same(state.saved.look, OWN)
export function keep(part: Partial<Saved>) {
  state.saved = { ...state.saved, ...part }
  save()
}
