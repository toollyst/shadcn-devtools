/** Stands in for the line to a dev server: the panel changes this page by itself. */
import { files } from "virtual:looks"
import type { Drawings } from "../../../src/runtime/store.ts"
import { NO_PREVIEW, type ApplyAnswer, type PreviewRequest, type ServerState } from "../../../src/protocol.ts"
import { wear } from "./look.ts"

const KEY = "shadcn-devtools-site"
const state: ServerState = {
  preview: NO_PREVIEW,
  chosen: { at: 0, look: null },
  files,
  app: { style: "radix-vega", baseColor: "neutral", iconLibrary: "lucide", menuColor: "default", menuAccent: "subtle" },
  applied: null,
  writable: false,
}
let tell: (state: ServerState) => void = () => {}

function take({ at = Date.now(), look = null, ...preview }: PreviewRequest) {
  Object.assign(state, { preview, chosen: { at, look } })
  return wear(preview)
}
/** What was shown last, before anything is drawn. */
export async function comeBack() {
  try {
    const kept = localStorage.getItem(KEY)
    if (kept) await take(JSON.parse(kept))
  } catch {}
}

const NOTHING: ApplyAnswer = { files: [], kept: [] }
export async function sendPreview(preview: PreviewRequest) {
  localStorage.setItem(KEY, JSON.stringify(preview))
  await take(preview)
  tell({ ...state })
  return NOTHING
}
export async function warm() {}
const HERE = { ...NOTHING, error: "This page has no files to write to. In your project the look goes into your components and CSS, and can be taken back." }
export const apply = async () => HERE
export const undoApply = async () => HERE

export function listen(told: typeof tell) {
  tell = told
  queueMicrotask(() => told({ ...state }))
}

const libraries = import.meta.glob<Drawings>(["../../../data/icons/*.json", "!**/names.json"], { import: "default" })
export async function getIcons(library: string) {
  return (await libraries[`../../../data/icons/${library}.json`]?.()) ?? null
}
