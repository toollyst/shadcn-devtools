/**
 * A scrollbar over what it scrolls, taking no room, whatever the system does with its own.
 * One is enough: it goes to what is pointed at or scrolls just now.
 */
const SCROLLS = ".body, .list, ul"

export function scrollbar(shadow: ShadowRoot) {
  const bar = document.createElement("div")
  bar.className = "bar"
  bar.setAttribute("aria-hidden", "true")
  shadow.append(bar)
  let of: HTMLElement | null = null
  let over: HTMLElement | null = null
  let held: { y: number; top: number } | null = null
  let timer: ReturnType<typeof setTimeout> | undefined
  let until = 0

  const room = () => (of ? of.clientHeight - 4 : 0)
  const size = () => (of ? Math.max(24, (room() * of.clientHeight) / of.scrollHeight) : 0)

  /** Where it stands now; to be called when what is drawn has changed. */
  function update() {
    if (!of?.isConnected || of.closest(".leaving") || of.scrollHeight <= of.clientHeight + 1) return void (bar.dataset.on = "")
    const at = of.getBoundingClientRect()
    const frame = shadow.host.getBoundingClientRect()
    const share = of.scrollTop / (of.scrollHeight - of.clientHeight)
    bar.style.height = `${size()}px`
    bar.style.transform = `translate(${at.right - frame.x - bar.offsetWidth}px, ${at.top - frame.y + 2 + share * (room() - size())}px)`
  }
  function show(element: HTMLElement) {
    of = element
    bar.dataset.on = "true"
    update()
    until = performance.now() + 900
    soon()
  }
  function soon() {
    clearTimeout(timer)
    timer = setTimeout(rest, Math.max(150, until - performance.now()))
  }
  /** It stays for as long as one points at what it belongs to. */
  function rest() {
    if (!held && over !== of) bar.dataset.on = ""
  }

  shadow.addEventListener("pointerover", (event) => {
    const target = event.target as Element
    if (target === bar || held) return
    over = target.closest<HTMLElement>(SCROLLS)
    if (over) show(over)
    else soon()
  })
  shadow.host.addEventListener("pointerleave", () => ((over = null), soon()))
  shadow.addEventListener("scroll", (event) => {
    const target = event.target as HTMLElement
    if (target.matches(SCROLLS) && !target.closest(".leaving")) show(target)
  }, { capture: true, passive: true })
  bar.addEventListener("wheel", (event) => {
    event.preventDefault()
    if (of) of.scrollTop += event.deltaY
  }, { passive: false })
  bar.addEventListener("pointermove", (event) => {
    if (held && of) of.scrollTop = held.top + ((event.clientY - held.y) * (of.scrollHeight - of.clientHeight)) / (room() - size())
  })
  bar.addEventListener("lostpointercapture", () => {
    held = null
    delete bar.dataset.held
    soon()
  })
  return {
    update,
    /** For a moment, to say that there is more. */
    show,
    /** Whether this press takes hold of it. */
    grab(event: PointerEvent, inner: Element) {
      if (inner !== bar || !of) return false
      held = { y: event.clientY, top: of.scrollTop }
      bar.dataset.held = ""
      bar.setPointerCapture(event.pointerId)
      return true
    },
  }
}
