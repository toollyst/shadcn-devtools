/** The line to the dev server. */
import type { Drawings } from "../runtime/store.ts"
import { HEADER, type ApplyAnswer, type ApplyRequest, type PreviewRequest, type ServerState } from "../protocol.ts"

// The folder this script was served from. (`new URL(..., import.meta.url)` is taken for an asset by bundlers.)
const at = import.meta.url.replace(/[^/]*$/, "")

async function post(what: string, body: unknown): Promise<ApplyAnswer> {
  try {
    const answer = await fetch(at + what, {
      method: "POST",
      headers: { "content-type": "application/json", [HEADER]: "1" },
      body: JSON.stringify(body),
    })
    return await answer.json()
  } catch {
    return { files: [], kept: [], error: "The dev server does not answer." }
  }
}

export const sendPreview = (preview: PreviewRequest) => post("preview", preview)
/** Has the dev server make ready for the first choice. */
export const warm = () => post("warm", {})
export const apply = (look: ApplyRequest) => post("apply", look)
export const undoApply = () => post("undo", {})

/** Told at once, at each change, and again after the dev server was started anew. */
export function listen(told: (state: ServerState) => void) {
  const events = new EventSource(`${at}events`)
  events.onmessage = (event) => told(JSON.parse(event.data))
}

export async function getIcons(library: string): Promise<Drawings | null> {
  try {
    const answer = await fetch(`${at}icons/${library}.json`)
    return answer.ok ? await answer.json() : null
  } catch {
    return null
  }
}

export const picture = (style: string) => `${at}pictures/${style}.webp`
