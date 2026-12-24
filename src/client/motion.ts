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

/** A list opens out of the value it lies on, which itself stays where it is. */
const folded = (element: HTMLElement) => {
  const all = element.getBoundingClientRect()
  const value = element.querySelector(".head, [aria-selected=true]")?.getBoundingClientRect() ?? all
  return { clipPath: `inset(${Math.max(0, value.top - all.top)}px 0 ${Math.max(0, all.bottom - value.bottom)}px 0 round 8px)` }
}
const unfolded = { clipPath: "inset(0 0 0 0 round 8px)" }
export function unfold(element: HTMLElement, duration: number) {
  if (!calm.matches) element.animate([folded(element), unfolded], { duration, easing: OUT })
}

/** Goes on for a moment after it was put away, out of the drawing and out of reach. */
export function leave(element: HTMLElement, shadow: ShadowRoot, duration: number) {
  if (calm.matches) return
  const scrolled = [...element.querySelectorAll(".list, .body")].map((one) => [one, one.scrollTop] as const)
  const last = element.matches(".choices, .over") ? folded(element) : null
  element.inert = true
  element.classList.add("leaving")
  shadow.append(element)
  for (const [one, top] of scrolled) one.scrollTop = top
  const frames = last ? [{ opacity: 1, ...unfolded }, { opacity: 0, ...last }] : [{ opacity: 1, transform: "none" }, small]
  element.animate(frames, { duration, easing: OUT, fill: "forwards" }).finished.finally(() => element.remove())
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
    // At the foot of the panel there may be nothing below.
    tip.style.top = `${over.closest("footer") ? at.top - frame.y - tip.offsetHeight - 4 : at.bottom - frame.y + 4}px`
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

/** A section opens to its height. What comes below the edge of the panel is brought up as it does. */
export function grow(inside: HTMLElement, follow: () => void) {
  if (calm.matches) return follow()
  const opening = inside.animate([{ height: "0px", opacity: 0 }, { height: `${inside.offsetHeight}px`, opacity: 1 }], { duration: 180, easing: OUT })
  const step = () => {
    follow()
    if (opening.playState === "running") requestAnimationFrame(step)
  }
  step()
}
/** What was in a section that was folded goes on for a moment, until it is closed. */
export function shrink(inside: HTMLElement, section: Element) {
  if (calm.matches) return
  inside.inert = true
  section.append(inside)
  inside.animate([{ height: `${inside.offsetHeight}px`, opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 140, easing: OUT, fill: "forwards" })
    .finished.then(() => inside.inert && inside.remove(), () => {})
}
