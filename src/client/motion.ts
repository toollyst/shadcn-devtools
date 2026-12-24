/**
 * What moves, and what says so. Short, from where it was opened, and never for the keyboard,
 * which is used too often to be waited for.
 */
const OUT = "cubic-bezier(0.23, 1, 0.32, 1)"
const calm = matchMedia("(prefers-reduced-motion: reduce)")

const small = { opacity: 0, transform: "scale(0.97)" }

export function enter(element: HTMLElement, origin: string, duration: number) {
  if (calm.matches) return
  element.style.transformOrigin = origin
  element.animate([small, { opacity: 1, transform: "none" }], { duration, easing: OUT })
}

/** Goes on for a moment after it was put away, out of the drawing and out of reach. */
export function leave(element: HTMLElement, shadow: ShadowRoot, duration: number) {
  if (calm.matches) return
  const scrolled = [...element.querySelectorAll(".list, .body")].map((one) => [one, one.scrollTop] as const)
  element.inert = true
  element.classList.add("leaving")
  shadow.append(element)
  for (const [one, top] of scrolled) one.scrollTop = top
  element.animate([{ opacity: 1, transform: "none" }, small], { duration, easing: OUT, fill: "forwards" }).finished.finally(() => element.remove())
}

/** One view after another: from the right going in, from the left coming back. */
export function turn(element: HTMLElement, way: 1 | -1) {
  if (!calm.matches) element.animate([{ opacity: 0, transform: `translateX(${way * 10}px)` }, { opacity: 1, transform: "none" }], { duration: 180, easing: OUT })
}

/** Lights up for a moment what became another by something done elsewhere. */
export function glow(element: Element) {
  element.animate([{ backgroundColor: "#ffffff1f" }, { backgroundColor: "#ffffff00" }], { duration: calm.matches ? 0 : 700, easing: "ease-out" })
}

/** The names of buttons without words: after a moment for the first, at once for its neighbours. */
export function tips(shadow: ShadowRoot) {
  const tip = document.createElement("div")
  tip.className = "tip"
  tip.setAttribute("aria-hidden", "true")
  let over: HTMLElement | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let gone = -Infinity
  const hide = () => {
    clearTimeout(timer)
    if (tip.isConnected) gone = performance.now()
    tip.remove()
  }
  const show = () => {
    if (!over?.isConnected) return
    tip.textContent = over.dataset.tip!
    shadow.append(tip)
    const at = over.getBoundingClientRect()
    const frame = shadow.host.getBoundingClientRect()
    const left = Math.min(Math.max(at.x + at.width / 2 - tip.offsetWidth / 2, frame.x + 6), frame.right - tip.offsetWidth - 6)
    tip.style.left = `${left - frame.x}px`
    tip.style.top = `${at.bottom - frame.y + 4}px`
  }
  shadow.addEventListener("pointerover", (event) => {
    const next = (event.target as Element).closest<HTMLElement>("[data-tip]")
    if (next === over) return
    over = next
    hide()
    if (next) timer = setTimeout(show, performance.now() - gone < 300 ? 0 : 450)
  })
  shadow.host.addEventListener("pointerleave", () => ((over = null), hide()))
  return hide
}
