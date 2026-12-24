/** The panel: its frame, what a press does, and the line to the dev server. */
import { read, write, type Oklch } from "./color.ts"
import { panelCss } from "./css.ts"
import { comeBack, dress, go, loadSamples, mode, onItsWay, readOwn, send, setLook, setMode, shuffle, takeOff, tryOn, tune, wear, withChoice } from "./dress.ts"
import { apply, listen, undoApply, warm } from "./link.ts"
import { enter, glow, leave, tips, turn } from "./motion.ts"
import { beyondOwn, edits, fromCode, nameOf, NO_TOKENS, OWN, previewOf, rounded, show, template, themeVars, toCode, toCss, type Choice, type Look } from "./look.ts"
import { keep, KEY, load, same, saveSteps, state, touched, whole } from "./state.ts"
import { icon, morph, text, tool } from "./ui.ts"
import { colour, editing, fly, MOST, settings, SHADOW, use, valuesOf } from "./views.ts"

const root = document.documentElement
const host = document.createElement("div")
host.id = "shadcn-devtools"
host.setAttribute("popover", "manual")
const shadow = host.attachShadow({ mode: "open" })
const panelSheet = new CSSStyleSheet()
panelSheet.replaceSync(panelCss)
shadow.adoptedStyleSheets = [panelSheet]
/** All that is drawn; beside it only what is on its way out, and the names of buttons. */
const stage = shadow.appendChild(document.createElement("div"))
const hideTip = tips(shadow)
/** Whether the last thing done was done with the keyboard. */
const byKeys = () => !host.hasAttribute("data-mouse")

// --- drawing -----------------------------------------------------------------

function panel() {
  const { using, plan, busy } = state
  const dark = mode() === "dark"
  const foot = using
    ? plan
      ? `<button class="quiet" data-do="unplan">Cancel</button><button class="main" data-do="apply" ${plan.files.length && !busy ? "" : "disabled"}>${busy || `Write ${plan.files.length} files`}</button>`
      : `<button class="quiet" data-do="back">Back</button><button class="main" data-do="plan" ${touched() && !busy ? "" : "disabled"}>${busy || "See what would change"}</button>`
    : `<button class="quiet" data-do="reset" ${touched() ? "" : "disabled"}>Reset</button><button class="main" data-do="use" ${touched() ? "" : "data-idle"}>Use this look</button>`
  return `<section class="panel" ${state.scrolled ? "data-scrolled" : ""} role="region" aria-label="shadcn devtools">
    <header>
      <span class="title">shadcn devtools</span>${tool("undo", "Undo", { off: !state.past.length })}${tool("redo", "Redo", { off: !state.future.length })}${tool("shuffle", "Shuffle the settings")}${tool("mode", dark ? "Show light" : "Show dark", { name: dark ? "dark" : "light" })}
      <button class="tool" data-fly="menu" aria-expanded="${state.fly === "menu"}" aria-label="More" data-tip="More">${icon("more")}</button>${tool("close", "Close")}
    </header>
    ${using ? `<nav><button data-do="back" aria-label="Back">${icon("back")}Use this look</button></nav>` : ""}
    <div class="body" data-key="${using ? "use" : "settings"}">${using ? use() : settings()}</div>
    <footer>${foot}</footer>
  </section>`
}

let drawing = false
function draw() {
  // A field that goes while it has the focus tells of its change, right in the middle of this.
  if (drawing) return void drawSoon()
  const { saved } = state
  host.dataset.side = saved.side
  if (state.hidden) return stage.replaceChildren()
  let html = `<button class="opener" data-key="opener" data-do="open" aria-label="Open shadcn devtools" title="shadcn devtools" ${touched() ? "data-touched" : ""}>${icon("open")}</button>`
  if (saved.open) {
    const beside = state.fly ? fly(state.fly) : null
    html = panel() + (beside ? `<aside class="fly ${beside.kind}" data-key="${state.fly}">${beside.html}</aside>` : "")
  }
  const mouse = !byKeys()
  const old = { fly: stage.querySelector<HTMLElement>(".fly"), panel: stage.querySelector<HTMLElement>(".panel") }
  if (mouse && old.fly && !state.fly && saved.open) leave(old.fly, shadow, 100)
  if (mouse && old.panel && !saved.open) leave(old.panel, shadow, 130)
  drawing = true
  try {
    morph(stage, html, state.sliding ? shadow.activeElement : null)
  } finally {
    drawing = false
  }
  place()
  const corner = `bottom ${saved.side}`
  const now = { fly: stage.querySelector<HTMLElement>(".fly"), panel: stage.querySelector<HTMLElement>(".panel") }
  if (mouse && now.panel && !old.panel && drawn) enter(now.panel, corner, 180)
  if (now.fly && state.fly !== shownFly) {
    now.fly.querySelector("[data-active]")?.scrollIntoView({ block: "center" })
    const first = ["[data-search]", ".list", "[data-field]"].map((one) => now.fly!.querySelector<HTMLElement>(one)).find(Boolean)
    first?.focus({ preventScroll: true })
    if (mouse) enter(now.fly, now.fly.dataset.from === "above" ? "bottom right" : "top right", 150)
  }
  if (mouse && now.panel && old.panel && state.using !== shownUsing) turn(now.panel.querySelector<HTMLElement>(".body")!, state.using ? 1 : -1)
  shownUsing = state.using
  drawn = true
  shownFly = state.fly
  paint()
}
let shownFly: string | null = null
let shownUsing = false
let drawn = false
let asked = 0
const drawSoon = () => (asked ||= requestAnimationFrame(() => ((asked = 0), draw())))

/** The panel scrolls by itself, to make room. */
let making = false
/** At the row it belongs to: below it, or above it where there is no room. */
function place(): void {
  const opened = stage.querySelector<HTMLElement>(".fly")
  const frame = stage.querySelector(".panel")?.getBoundingClientRect()
  const from = stage.querySelector(`.panel [data-fly="${state.fly}"]`)?.getBoundingClientRect()
  if (!opened || !frame || !from) return
  const below = from.bottom - frame.top + 2
  const above = from.top - frame.top - opened.offsetHeight - 2
  // The buttons at the foot stay free.
  const foot = stage.querySelector("footer")!.getBoundingClientRect().top - frame.top
  const lowest = foot - opened.offsetHeight - 4
  const body = stage.querySelector(".body")!
  if (below > lowest && above < 8 && from.top > body.getBoundingClientRect().top) {
    // No room on either side: the row moves up, so that it is not covered itself.
    const was = body.scrollTop
    body.scrollTop += below - lowest
    if (body.scrollTop - was >= 1) {
      making = true
      return place()
    }
  }
  opened.dataset.from = below > lowest && above >= 8 ? "above" : "below"
  opened.style.top = `${below <= lowest ? below : above >= 8 ? above : Math.max(8, lowest)}px`
}

let painted = -1
/** The field of all lightnesses and strengths of one hue. */
function paint() {
  const canvas = stage.querySelector("canvas")
  if (!canvas) return void (painted = -1)
  const { h } = colour(editing()!.name)
  if (h === painted && canvas.dataset.done) return
  painted = h
  const pen = canvas.getContext("2d")!
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      pen.fillStyle = `oklch(${1 - y / (canvas.height - 1)} ${(x / (canvas.width - 1)) * MOST} ${h})`
      pen.fillRect(x, y, 1, 1)
    }
  }
  canvas.dataset.done = "1"
}

// --- taking the look along ---------------------------------------------------

async function copy(what: string) {
  const { look } = state.saved
  const code = toCode(look, state.own)
  const value = what === "css" ? toCss(look, state.server.app) : what === "command" ? `npx shadcn@latest apply --preset ${code}` : code
  try {
    await navigator.clipboard.writeText(value)
    state.copied = what
    setTimeout(() => {
      if (state.copied !== what) return
      state.copied = ""
      draw()
    }, 1500)
  } catch {
    state.notice = "The browser did not let the text be copied."
  }
  draw()
}

const title = () => {
  const count = edits(state.saved.look)
  return nameOf(state.saved.look, state.own.style) + (count ? `, ${count} change${count === 1 ? "" : "s"}` : "")
}

async function writeDown(dry: boolean) {
  const { look } = state.saved
  state.busy = dry ? "Looking…" : "Writing…"
  draw()
  const shown = show(look, state.server.app)
  const answer = await apply({
    title: title(), style: look.style, menuColor: look.menuColor as never, light: shown.light, dark: shown.dark,
    theme: themeVars(look, shown), fonts: shown.load, tracking: shown.tracking,
    config: { ...(look.baseColor ? { baseColor: look.baseColor } : {}), ...(look.menuAccent ? { menuAccent: look.menuAccent } : {}) },
    dry,
  })
  state.busy = ""
  state.notice = answer.error ?? ""
  if (dry || answer.error) state.plan = answer.error ? null : answer
  else {
    // What is in the files now is the app's own look.
    state.past.length = state.future.length = 0
    setLook({ ...OWN, iconLibrary: look.iconLibrary }, false)
    keep({ drafts: {}, left: null })
    saveSteps()
    state.plan = null
    state.notice = `Written to ${answer.files.length} files.`
  }
  draw()
  stage.querySelector(".body")?.scrollTo(0, 0)
}

async function takeBack() {
  const { error, files, kept } = await undoApply()
  state.notice = error ?? `Taken back in ${files.length} files. What you edited since is kept.${kept.length ? ` Not taken back: ${kept.join(", ")}.` : ""}`
  draw()
}

// --- what a press does -------------------------------------------------------

const ACTS: Record<string, () => unknown> = {
  open: () => (keep({ open: true }), warm()),
  close: () => (keep({ open: false }), (state.fly = null)),
  side: () => (keep({ side: state.saved.side === "left" ? "right" : "left" }), (state.fly = null)),
  hide: () => (state.hidden = true),
  undo: () => go(state.past, state.future),
  redo: () => go(state.future, state.past),
  reset: () => (setLook(OWN), keep({ drafts: {}, left: null })),
  bring: () => ((state.fly = null), setLook({ ...state.saved.left!, style: state.saved.look.style })),
  clear: () => setLook(template(state.saved.look)),
  shuffle,
  mode: () => setMode(mode() === "dark" ? "light" : "dark"),
  use: () => ((state.using = true), (state.fly = null), (state.notice = "")),
  back: () => ((state.using = false), (state.plan = null), (state.notice = "")),
  plan: () => writeDown(true),
  unplan: () => (state.plan = null),
  apply: () => writeDown(false),
  "undo-apply": takeBack,
  pipette: async () => {
    const picker = new (window as unknown as { EyeDropper: new () => { open(): Promise<{ sRGBHex: string }> } }).EyeDropper()
    const name = editing()?.name
    const picked = await picker.open().catch(() => null)
    const value = picked && read(picked.sRGBHex, document.body)
    if (name && value) setColour(name, value)
    draw()
  },
}

// --- what opens at a row -----------------------------------------------------

const choiceOf = (id: string | null | undefined) => id?.match(/^choice:(\w+)/)?.[1] as Choice | undefined

function open(id: string) {
  const key = choiceOf(id)
  state.fly = id
  state.query = ""
  state.face = "back"
  state.active = (key && state.saved.look[key]) || ""
  seen = standing()
  if (/:font/.test(id)) void loadSamples()
}
/** Puts away what is open. What was only tried on goes off again. */
function shut() {
  clearTimeout(trying)
  takeOff()
  state.fly = null
}

let trying: ReturnType<typeof setTimeout> | undefined
/** Goes to an option. Where one rests for a moment, the app shows it, as with the themes of VS Code. */
function goTo(value: string) {
  const key = choiceOf(state.fly)
  if (!key || value === state.active) return
  state.active = value
  clearTimeout(trying)
  trying = setTimeout(() => {
    tryOn(withChoice(state.before ?? state.saved.look, key, value || null))
    draw()
  }, key === "style" ? 120 : 80)
  draw()
}
function choose(key: Choice, value: string) {
  const id = state.fly
  clearTimeout(trying)
  wear(withChoice(state.before ?? state.saved.look, key, value || null))
  state.fly = null
  draw()
  light(id)
  // The arrow keys go on from here.
  stage.querySelector<HTMLElement>(`[data-fly="${id}"]`)?.focus({ preventScroll: true })
}

/** What each row says, to light up those that say something else afterwards. */
const standing = () =>
  new Map([...stage.querySelectorAll<HTMLElement>(".body .row, .body .slide")].map((one) => {
    const id = one.querySelector<HTMLElement>("[data-fly]")?.dataset.fly ?? one.querySelector<HTMLElement>("[data-num]")?.dataset.num ?? ""
    return [id, { one, says: one.querySelector(".value")?.firstChild?.textContent || one.querySelector<HTMLInputElement>("[data-num]")?.value || "" }]
  }))
let seen = new Map() as ReturnType<typeof standing>
function light(except: string | null = null) {
  for (const [id, { one, says }] of standing()) if (id !== except && seen.has(id) && seen.get(id)!.says !== says) glow(one)
}
/** Things done to many rows at once. */
const MANY = ["undo", "redo", "shuffle", "clear", "reset", "bring"]

function press(target: HTMLElement) {
  const { choice, value, do: act, lock, unfold, face, fly: opens, copy: what, back } = target.dataset
  const { look } = state.saved
  if (what) return void copy(what)
  if (choice) return choose(choice as Choice, value!)
  if (lock) {
    const { locks } = state.saved
    const key = lock as Choice
    keep({ locks: locks.includes(key) ? locks.filter((one) => one !== key) : [...locks, key] })
  } else if (unfold) {
    const { unfolded } = state.saved
    keep({ unfolded: unfolded.includes(unfold) ? unfolded.filter((one) => one !== unfold) : [...unfolded, unfold] })
    draw()
    return bringIntoView(target)
  } else if (face) state.face = face as "back" | "front"
  else if (opens) {
    if (state.fly === opens) shut()
    else open(opens)
  } else if (back) {
    const next: Look = { ...look, tokens: { ...look.tokens, [mode()]: { ...look.tokens[mode()] } } }
    for (const key of back.split(",")) {
      const part = key.match(/^shadow\.(.+)/)?.[1]
      if (part) {
        const shade = { ...look.tokens.shadow!, [part]: SHADOW[part as keyof typeof SHADOW] }
        next.tokens.shadow = same(shade, SHADOW) ? null : shade
        continue
      }
      if (key in OWN) Object.assign(next, { [key]: null })
      if (key in NO_TOKENS) Object.assign(next.tokens, { [key]: null })
      else delete next.tokens[mode()][key]
    }
    setLook(next)
  } else if (act) {
    seen = standing()
    void ACTS[act]?.()
    draw()
    if (MANY.includes(act)) light()
    return
  }
  draw()
}

/** What was unfolded at the lower edge would else stay out of sight. */
function bringIntoView(fold: HTMLElement) {
  const body = stage.querySelector(".body")!
  const frame = body.getBoundingClientRect()
  const { top, bottom } = fold.parentElement!.getBoundingClientRect()
  const way = Math.min(bottom - frame.bottom, top + 1 - frame.top)
  if (way > 0) body.scrollBy({ top: way, behavior: byKeys() ? "auto" : "smooth" })
}

function setColour(name: string, value: Oklch, step = true) {
  state.color = { name, value }
  tune({ [mode()]: { ...state.saved.look.tokens[mode()], [name]: write(value) } }, step)
}

function slide(key: string, value: number, step: boolean) {
  if (key === "radius") setLook(rounded(state.saved.look, value), step)
  else if (key === "spacing" || key === "tracking") tune({ [key]: value }, step)
  else if (key === "h" || key === "a") {
    const { name } = editing()!
    setColour(name, { ...colour(name), [key]: key === "a" ? value / 100 : value }, step)
  } else {
    const shade = state.saved.look.tokens.shadow ?? SHADOW
    tune({ shadow: key === "color" ? { ...shade, color: `oklch(0.35 0.12 ${value})` } : { ...shade, [key]: value } }, step)
  }
  drawSoon()
}

function dragField(field: HTMLElement, event: PointerEvent) {
  const { name } = editing()!
  const box = field.getBoundingClientRect()
  const within = (share: number) => Math.min(1, Math.max(0, share))
  const move = ({ clientX, clientY }: PointerEvent) => {
    const step = !state.sliding
    state.sliding = true
    setColour(name, { ...colour(name), c: within((clientX - box.left) / box.width) * MOST, l: 1 - within((clientY - box.top) / box.height) }, step)
    drawSoon()
  }
  field.setPointerCapture(event.pointerId)
  field.focus({ preventScroll: true })
  move(event)
  field.addEventListener("pointermove", move)
  field.addEventListener("lostpointercapture", () => {
    field.removeEventListener("pointermove", move)
    state.sliding = false
    draw()
  }, { once: true })
}

const range = (key: string) => stage.querySelector<HTMLInputElement>(`[data-slide="${key}"]`)!
/** A number typed, or one step more or less of it. */
function type(field: HTMLInputElement, by = 0) {
  const key = field.dataset.num!
  const { min, max, step } = range(key)
  const value = Number.parseFloat(field.value.replace(",", "."))
  if (Number.isFinite(value)) slide(key, Number(Math.min(Number(max), Math.max(Number(min), value + by * Number(step))).toFixed(4)), true)
  field.blur()
  draw()
  if (by) (field.focus(), field.select())
}

function keys(event: KeyboardEvent, inner: HTMLElement) {
  const { key, isComposing } = event
  const chosen = choiceOf(state.fly)
  const up = key === "ArrowUp" ? -1 : key === "ArrowDown" ? 1 : 0
  const across = key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : 0
  if (isComposing) return
  if (key === "Escape") escape()
  else if (inner.dataset.num) {
    if (!up) return
    type(inner as HTMLInputElement, -up)
  } else if (chosen && inner.closest(".fly")) {
    const all = [...stage.querySelectorAll<HTMLElement>(".list [data-choice]")]
    const at = all.findIndex((one) => one.dataset.value === state.active)
    const next = key === "Home" ? 0 : key === "End" ? all.length - 1 : up ? Math.min(all.length - 1, Math.max(0, at + up)) : -1
    if (next >= 0 && all[next]) {
      goTo(all[next].dataset.value!)
      stage.querySelector("[data-active]")?.scrollIntoView({ block: "nearest" })
    } else if (all[at] && (key === "Enter" || (key === " " && !inner.dataset.search))) choose(chosen, state.active)
    else if (key === "Tab") (shut(), draw())
    else return
  } else if (inner instanceof HTMLInputElement) return
  else if (inner.dataset.field !== undefined && (up || across)) {
    const { name } = editing()!
    const value = colour(name)
    setColour(name, { ...value, c: Math.min(MOST, Math.max(0, value.c + across * 0.008)), l: Math.min(1, Math.max(0, value.l - up * 0.02)) })
    draw()
  } else if (up && inner.closest(".list")) {
    const all = [...stage.querySelectorAll<HTMLElement>(".list button")]
    all[Math.min(all.length - 1, Math.max(0, all.indexOf(inner) + up))]?.focus()
  } else if (up && !state.fly && choiceOf(inner.dataset.fly)) {
    // On a closed select: to the next one, or the one before.
    const of = choiceOf(inner.dataset.fly)!
    const values = valuesOf(of)
    const next = values[values.indexOf(state.saved.look[of]) + up]
    if (next !== undefined) wear(withChoice(state.saved.look, of, next))
    draw()
  } else return
  event.preventDefault()
}

/** One step out: what stands beside the panel first, then the panel itself. */
function escape() {
  const { fly: id } = state
  if (id) shut()
  else if (state.using) ACTS.back!()
  else ACTS.close!()
  draw()
  if (id) stage.querySelector<HTMLElement>(`[data-fly="${id}"]`)?.focus({ preventScroll: true })
}

// An open menu or dialog of the app closes on a press outside it. A press on the
// panel is ours alone, so that a menu can stay open while its style changes.
const ours = (event: Event) => event.composedPath().includes(host)
const isField = (target: EventTarget | undefined) => target instanceof HTMLInputElement
/** Where a press opened something. Held and let go over an option, it takes that one, as in a menu of the system. */
let held: { x: number; y: number } | null = null

function pointerDown(event: PointerEvent, inner: Element) {
  hideTip()
  const opener = inner.closest<HTMLElement>("[data-fly]")
  const field = inner.closest<HTMLElement>("[data-field]")
  if (event.button !== 0) return
  if (field) return dragField(field, event)
  if (state.fly && !inner.closest(".fly") && opener?.dataset.fly !== state.fly) {
    shut()
    draw()
  }
  if (!opener) return
  // On the way down, not up: a list that is there at once.
  held = { x: event.clientX, y: event.clientY }
  press(opener)
}
function pointerUp(event: PointerEvent, inner: Element) {
  const from = held
  held = null
  const option = inner.closest<HTMLElement>("[data-choice]")
  if (from && option && Math.hypot(event.clientX - from.x, event.clientY - from.y) > 8) press(option)
}

for (const type of ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click", "focusin", "focusout", "keydown", "keyup"]) {
  window.addEventListener(
    type,
    (event) => {
      // A ring around what has the focus is for the keyboard only.
      if (type === "pointerdown") host.setAttribute("data-mouse", "")
      else if (type === "keydown") host.removeAttribute("data-mouse")
      if (!ours(event)) {
        if (type === "pointerdown" && state.fly && !state.fly.startsWith("color:")) {
          shut()
          draw()
        }
        if (type !== "keydown" || (event as KeyboardEvent).key !== "Escape" || !state.fly) return
        event.stopImmediatePropagation()
        return escape()
      }
      event.stopImmediatePropagation()
      const inner = event.composedPath()[0]
      if (!(inner instanceof HTMLElement || inner instanceof SVGElement)) return
      const control = inner.closest("button")
      if (type === "mousedown" && !isField(inner)) event.preventDefault()
      if (type === "pointerdown") pointerDown(event as PointerEvent, inner)
      if (type === "pointerup") pointerUp(event as PointerEvent, inner)
      if (type === "keydown") keys(event as KeyboardEvent, inner as HTMLElement)
      // What opens has opened on the way down; only the keyboard comes here for it.
      const opened = control?.dataset.fly && (event as MouseEvent).detail > 0
      if (type === "click" && control && !opened && !control.disabled && !control.closest("form")) press(control)
    },
    { capture: true, passive: false }
  )
}
shadow.addEventListener("pointermove", (event) => {
  const { target, movementX, movementY } = event as PointerEvent
  const option = (target as Element).closest<HTMLElement>("[data-choice]")
  // Not when the list moves under a pointer that rests.
  if (option && (movementX || movementY)) goTo(option.dataset.value!)
})

shadow.addEventListener("input", (event) => {
  const { target } = event
  if (!(target instanceof HTMLInputElement)) return
  if (target.dataset.slide) {
    // A moving slider: the app follows at once, and the whole way is one step to undo.
    const step = !state.sliding
    state.sliding = true
    slide(target.dataset.slide, Number(target.value), step)
  } else if (target.dataset.search !== undefined) {
    state.query = target.value
    draw()
    const all = [...stage.querySelectorAll<HTMLElement>(".list [data-choice]")]
    if (all.length && !all.some((one) => one.dataset.value === state.active)) goTo(all[0]!.dataset.value!)
  }
})
shadow.addEventListener("change", (event) => {
  const { target } = event
  if (!(target instanceof HTMLInputElement)) return
  if (target.dataset.slide) state.sliding = false
  else if (target.dataset.num) return type(target)
  else if (target.dataset.textOf) {
    const value = read(target.value, document.body)
    if (value) setColour(target.dataset.textOf, value)
    target.blur()
  } else return
  draw()
})
shadow.addEventListener("submit", (event) => {
  event.preventDefault()
  const form = event.target as HTMLFormElement
  const look = fromCode(new FormData(form).get("code") as string)
  if (look) {
    setLook(beyondOwn(look, state.own))
    form.reset()
    state.fly = null
  }
  state.notice = look ? "" : "That is not a code of ui.shadcn.com/create."
  draw()
})
window.addEventListener("resize", () => state.fly && place())
shadow.addEventListener("scroll", (event) => {
  const body = event.target as Element
  if (!body.matches(".body") || body.closest(".leaving")) return
  const scrolled = body.scrollTop > 0
  const byItself = making
  making = false
  if ((!state.fly || byItself) && scrolled === state.scrolled) return
  state.scrolled = scrolled
  if (state.fly && !byItself) shut()
  drawSoon()
}, { capture: true, passive: true })

// --- together ----------------------------------------------------------------

let lastPress = -Infinity
for (const type of ["pointerdown", "keydown"]) {
  window.addEventListener(type, (event) => event.isTrusted && !ours(event) && (lastPress = performance.now()), { capture: true, passive: true })
}
new MutationObserver(() => {
  const { saved } = state
  if (saved.mode && mode() !== saved.mode) {
    // An app sets its own mode as it starts. After a press in the app it is the person who switched it there.
    if (performance.now() - lastPress > 1000) return setMode(saved.mode)
    keep({ mode: mode() })
  }
  if (saved.open) draw()
}).observe(root, { attributes: true, attributeFilter: ["class"] })

// Tabs of one app show one look, since the dev server has one for all.
window.addEventListener("storage", (event) => {
  if (event.key !== KEY) return
  const { look, at, locks, mode: next } = load()
  state.saved = { ...state.saved, look, at, locks, mode: next }
  dress()
  draw()
})

async function beginAgain() {
  const key = `${KEY}-reloads`
  const lately = (JSON.parse(sessionStorage.getItem(key) ?? "[]") as number[]).filter((at) => Date.now() - at < 10_000)
  await send()
  // Not on and on, should something else keep changing it.
  if (lately.length >= 3) return
  sessionStorage.setItem(key, JSON.stringify([...lately, Date.now()]))
  location.reload()
}

function start() {
  root.append(host)
  comeBack()
  host.showPopover?.()
  if (state.saved.mode) setMode(state.saved.mode)
  dress()
  draw()
  // Only now are the app's own styles all there to be read.
  if (document.readyState !== "complete") window.addEventListener("load", () => (readOwn(), draw()), { once: true })
  if (state.saved.open) void warm()
  let known = ""
  let first = true
  listen((server) => {
    state.server = server
    const { at } = server.chosen
    // The dev server has one look for every browser: the one chosen last.
    if (at > state.saved.at) {
      keep({ look: whole(server.chosen.look as Partial<Look> | null), at })
      state.plan = null
    } else if (at < state.saved.at && !onItsWay()) {
      // Only at the start does it matter what the page's files came as. Nothing is lost by
      // loading the page once more then, as it has only begun.
      void (first && !same(server.preview, previewOf(state.saved.look)) ? beginAgain() : send())
    }
    first = false
    state.waiting = !same(server.preview, previewOf(state.saved.look))
    const app = JSON.stringify(server.app) + server.applied?.at
    if (app !== known) readOwn()
    known = app
    dress()
    draw()
  })
}
if (document.body) start()
else document.addEventListener("DOMContentLoaded", start)
