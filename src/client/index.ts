/** The panel: its frame, what a press does, and the line to the dev server. */
import { read, write, type Oklch } from "./color.ts"
import { panelCss } from "./css.ts"
import { comeBack, dress, go, loadSamples, mode, onItsWay, readOwn, send, setLook, setMode, shuffle, takeOff, tryOn, tune, wear, withChoice } from "./dress.ts"
import { apply, listen, undoApply, warm } from "./link.ts"
import { enter, glow, grow, leave, shrink, tips, turn, unfold } from "./motion.ts"
import { beyondOwn, edits, fromCode, nameOf, NO_TOKENS, OWN, previewOf, rounded, show, template, themeVars, toCode, toCss, type Choice, type Look } from "./look.ts"
import { scrollbar } from "./scroll.ts"
import { keep, KEY, load, same, saveSteps, state, touched, whole } from "./state.ts"
import { icon, morph, text, tool } from "./ui.ts"
import { isMade } from "./made.ts"
import { colour, editing, fly, MOST, ownFrom, rowOf, settings, SHADOW, typed, use, valuesOf } from "./views.ts"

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
const bar = scrollbar(shadow)
const hideTip = tips(shadow)
/** Whether the last thing done was done with the keyboard. */
const byKeys = () => !host.hasAttribute("data-mouse")

// --- drawing -----------------------------------------------------------------

function panel() {
  const { using, plan, busy } = state
  const foot = using
    ? plan
      ? `<button class="quiet" data-do="unplan">Cancel</button><button class="main" data-do="apply" ${plan.files.length && !busy ? "" : "disabled"}>${busy || `Write ${plan.files.length} files`}</button>`
      : `<button class="quiet" data-do="back">Back</button><button class="main" data-do="plan" ${touched() && !busy ? "" : "disabled"}>${busy || "See what would change"}</button>`
    : `<span class="tools">${tool("reset", "Reset everything", { off: !touched() })}${tool("shuffle", "Shuffle the settings")}</span><button class="main" data-do="use" ${touched() ? "" : "data-idle"}>Use this look</button>`
  return `<section class="panel" ${state.scrolled ? "data-scrolled" : ""} role="region" aria-label="shadcn devtools">
    <header>
      <span class="title">shadcn devtools</span>${tool("undo", "Undo", { off: !state.past.length })}${tool("redo", "Redo", { off: !state.future.length })}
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
  if (mouse && old.panel && !saved.open) old.panel.style.bottom = `${lift}px`
  if (mouse && old.panel && !saved.open) leave(old.panel, shadow, 130)
  const scrolled = state.fly === shownFly ? stage.querySelector(".list")?.scrollTop : 0
  drawing = true
  try {
    morph(stage, html, state.sliding ? shadow.activeElement : null)
  } finally {
    drawing = false
  }
  place()
  const list = stage.querySelector(".fly .list")
  if (list && scrolled && list.scrollTop !== scrolled) list.scrollTop = scrolled
  const corner = `bottom ${saved.side}`
  const now = { fly: stage.querySelector<HTMLElement>(".fly"), panel: stage.querySelector<HTMLElement>(".panel") }
  if (mouse && now.panel && !old.panel && drawn) enter(now.panel, corner, 180)
  if (now.fly && state.fly !== shownFly) {
    now.fly.querySelector("[data-active]")?.scrollIntoView({ block: "center" })
    const first = ["[data-search]", ".list", "[data-field]", "[data-text-of]"].map((one) => now.fly!.querySelector<HTMLElement>(one)).find(Boolean)
    first?.focus({ preventScroll: true })
    const options = now.fly.querySelector<HTMLElement>(".list")
    if (options) bar.show(options)
    if (state.fly?.startsWith("own:") || rowOf(shownFly) === state.fly) {
      // From the list to a color of one's own and back: the same place, so nothing moves.
    } else if (mouse && now.fly.matches(".choices")) unfold(now.fly, 160)
    else if (mouse) enter(now.fly, now.fly.dataset.from === "above" ? "bottom right" : "top right", 150)
  }
  if (mouse && now.panel && old.panel && state.using !== shownUsing) turn(now.panel.querySelector<HTMLElement>(".body")!, state.using ? 1 : -1)
  shownUsing = state.using
  drawn = true
  shownFly = state.fly
  paint()
  sink()
  bar.update()
}
let shownFly: string | null = null
let shownUsing = false
let drawn = false
let asked = 0
const drawSoon = () => (asked ||= requestAnimationFrame(() => ((asked = 0), draw())))

/** The panel scrolls by itself, to make room. */
let making = false
function scrollBy(body: Element, by: number) {
  const was = body.scrollTop
  body.scrollTop += by
  return (making = Math.abs(body.scrollTop - was) >= 1)
}
/** To which side the list went that is open: it stays there, also when fewer options are found. */
let went = { fly: null as string | null, up: false }

function place(): void {
  const opened = stage.querySelector<HTMLElement>(".fly")
  const frame = stage.querySelector(".panel")?.getBoundingClientRect()
  const button = stage.querySelector(`.panel [data-fly="${rowOf(state.fly)}"]`)
  const opener = button?.closest(".row") ?? button
  if (!opened || !frame || !opener) return void (went.fly = null)
  const from = opener.getBoundingClientRect()
  const body = stage.querySelector(".body")!
  // The buttons at the foot stay free.
  const foot = stage.querySelector("footer")!.getBoundingClientRect().top - frame.top - 4
  if (opened.matches(".choices, .over")) return over(opened, body, from, frame, foot)
  if (state.fly === "menu") opened.style.right = `${frame.right - from.right}px`
  const below = from.bottom - frame.top + 2
  const above = from.top - frame.top - opened.offsetHeight - 2
  const lowest = foot - opened.offsetHeight
  // No room on either side: the row moves up, so that it is not covered itself.
  if (below > lowest && above < 8 && from.top > body.getBoundingClientRect().top && scrollBy(body, below - lowest)) return place()
  opened.dataset.from = below > lowest && above >= 8 ? "above" : "below"
  opened.style.top = `${below <= lowest ? below : above >= 8 ? above : Math.max(8, lowest)}px`
}
/** A list lies on the value of its row. The line to type into takes its place, with the options below or above. */
function over(opened: HTMLElement, body: Element, from: DOMRect, frame: DOMRect, foot: number): void {
  const { top, bottom } = body.getBoundingClientRect()
  // A row that is seen in part comes into sight first.
  const hidden = Math.min(0, from.top - top) + Math.max(0, from.bottom - bottom)
  if (hidden && scrollBy(body, hidden)) return place()
  const list = opened.querySelector<HTMLElement>(".list")
  const head = opened.querySelector<HTMLElement>(".head")
  if (list && !head) {
    // The option chosen lies on the value, the others around it, as in a select of macOS or Base UI.
    const chosen = list.querySelector<HTMLElement>("[aria-selected=true]") ?? list.querySelector<HTMLElement>("[data-choice]")!
    const at = chosen.getBoundingClientRect()
    const top = (from.top + from.bottom) / 2 - frame.top - ((at.top + at.bottom) / 2 - opened.getBoundingClientRect().top)
    const lowest = foot - opened.offsetHeight
    if (top > lowest && scrollBy(body, top - lowest)) return place()
    // Upwards it may go past the panel, as far as the window reaches.
    opened.style.top = `${Math.max(8 - frame.top, Math.min(top, lowest))}px`
    return
  }
  const most = Number.parseFloat(getComputedStyle(opened).maxHeight) || Infinity
  const height = list ? Math.min(most, head!.offsetHeight + list.scrollHeight + 2) : opened.offsetHeight
  const below = foot - (from.top - frame.top)
  const above = from.bottom - frame.top - 8
  if (!list && height > below && height > above && scrollBy(body, height - below)) return place()
  if (went.fly !== state.fly) went = { fly: state.fly, up: height > below && above > below }
  opened.dataset.from = went.up ? "above" : "below"
  if (list) opened.style.maxHeight = `${Math.min(most, went.up ? above : below)}px`
  opened.style.top = `${(went.up ? from.bottom - opened.offsetHeight : from.top) - frame.top}px`
}

// The panel is as high as what is in it, and stands in the corner below. A section folded there
// would pull its title away from under the mouse. So the top stays, and only when the mouse has
// gone does the panel sink back to the corner, as tabs of Chrome keep their width while they are closed.
let lift = 0
let top: number | null = null
let pointed = false
const raise = (by: number) => {
  lift = by
  host.style.marginBottom = by ? `${by}px` : ""
}
function sink() {
  if (!lift || pointed || state.fly || state.sliding) return
  const from = `${lift}px`
  raise(0)
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) host.animate([{ marginBottom: from }, { marginBottom: "0px" }], { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" })
}
new ResizeObserver(() => {
  const height = stage.offsetHeight
  if (!state.saved.open || state.hidden) raise(0)
  else if (top !== null) {
    raise(Math.max(0, top - height))
    top = Math.max(top, height)
  } else if (lift) raise(Math.max(0, Math.min(lift, innerHeight - 32 - height)))
}).observe(stage)
let letGo: ReturnType<typeof setTimeout> | undefined
/** Keeps the top where it is for as long as a section moves. */
function holdTop() {
  top = stage.offsetHeight + lift
  clearTimeout(letGo)
  letGo = setTimeout(() => (top = null), 260)
}
let gone: ReturnType<typeof setTimeout> | undefined
host.addEventListener("pointerenter", () => {
  clearTimeout(gone)
  pointed = true
})
host.addEventListener("pointerleave", () => {
  gone = setTimeout(() => {
    pointed = false
    sink()
  }, 300)
})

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
    config: { ...(look.baseColor && !isMade(look.baseColor) ? { baseColor: look.baseColor } : {}), ...(look.menuAccent ? { menuAccent: look.menuAccent } : {}) },
    dry,
  })
  state.busy = ""
  state.notice = answer.error ?? ""
  if (dry || answer.error) state.plan = answer.error ? null : answer
  else {
    // What is in the files now is the app's own look.
    state.past.length = state.future.length = 0
    setLook({ ...OWN, iconLibrary: look.iconLibrary }, false)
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
  reset: () => setLook(OWN),
  clear: () => setLook(template(state.saved.look)),
  shuffle,
  mode: () => ((state.fly = null), setMode(mode() === "dark" ? "light" : "dark")),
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
  // A color of one's own is there to be changed; from it one goes to the presets.
  state.fly = key && isMade(state.saved.look[key]) && state.fly !== `own:${key}` ? `own:${key}` : id
  state.query = ""
  state.face = "back"
  const now = (key && state.saved.look[key]) || ""
  state.active = isMade(now) ? "own" : now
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
    const from = state.before ?? state.saved.look
    tryOn(value === "own" ? from : withChoice(from, key, value || null))
    draw()
  }, key === "style" ? 120 : 80)
  draw()
}
function choose(key: Choice, value: string) {
  const id = state.fly
  clearTimeout(trying)
  if (value === "own") {
    takeOff()
    state.fly = `own:${key}`
    return draw()
  }
  wear(withChoice(state.before ?? state.saved.look, key, value || null))
  state.fly = null
  draw()
  light(id)
  // The arrow keys go on from here.
  stage.querySelector<HTMLElement>(`[data-fly="${rowOf(id)}"]`)?.focus({ preventScroll: true })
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
const MANY = ["undo", "redo", "shuffle", "clear", "reset"]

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
    const { turned } = state.saved
    const section = target.parentElement!
    if (!byKeys()) holdTop()
    const was = section.querySelector<HTMLElement>(".inside:not([inert])")
    for (const motion of section.querySelector(".inside")?.getAnimations() ?? []) motion.cancel()
    keep({ turned: turned.includes(unfold) ? turned.filter((one) => one !== unfold) : [...turned, unfold] })
    draw()
    const inside = section.querySelector<HTMLElement>(".inside:not([inert])")
    if (byKeys()) bringIntoView(target)
    else if (inside && !was) grow(inside, () => bringIntoView(target))
    else if (was) shrink(was, section)
    return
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
  if (way > 0) body.scrollTop += way
}

function setColour(name: string, value: Oklch, step = true) {
  state.color = { name, value }
  if (name[0] === "@") {
    const key = name.slice(1) as Choice
    return setLook(withChoice(state.saved.look, key, ownFrom(key, value)), step)
  }
  tune({ [mode()]: { ...state.saved.look.tokens[mode()], [name]: write(value) } }, step)
}

function slide(key: string, value: number, step: boolean) {
  if (key === "radius") setLook(rounded(state.saved.look, value), step)
  else if (key === "spacing" || key === "tracking") tune({ [key]: value }, step)
  else if (key === "h" || key === "a" || key === "c") {
    const { name } = editing()!
    const now = colour(name)
    // A grey has no hue to turn, so it takes some color first.
    const some = key === "h" && now.c < 0.005 && name[0] === "@" ? (name === "@baseColor" ? { c: 0.02 } : { l: 0.6, c: 0.18 }) : {}
    setColour(name, { ...now, ...some, [key]: key === "a" ? value / 100 : value }, step)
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
  if (id) stage.querySelector<HTMLElement>(`[data-fly="${rowOf(id)}"]`)?.focus({ preventScroll: true })
}

// An open menu or dialog of the app closes on a press outside it. A press on the
// panel is ours alone, so that a menu can stay open while its style changes.
const ours = (event: Event) => event.composedPath().includes(host)
const isField = (target: EventTarget | undefined) => target instanceof HTMLInputElement
/** Where a press opened something. Held and let go over an option, it takes that one, as in a menu of the system. */
let held: { x: number; y: number } | null = null
/** The click that ends the press that opened a list, though an option may lie there now. */
let opening = false

function pointerDown(event: PointerEvent, inner: Element) {
  hideTip()
  opening = false
  const opener = inner.closest<HTMLElement>("[data-fly]")
  const field = inner.closest<HTMLElement>("[data-field]")
  if (event.button !== 0 || bar.grab(event, inner)) return
  if (field) return dragField(field, event)
  if (state.fly && !inner.closest(".fly") && opener?.dataset.fly !== state.fly) {
    shut()
    draw()
  }
  if (!opener) return
  // On the way down, not up: a list that is there at once.
  opening = true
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
      else if (type === "keydown" && /^(Tab|Arrow|Enter|Home|End| )/.test((event as KeyboardEvent).key)) host.removeAttribute("data-mouse")
      if (!ours(event)) {
        if (type === "pointerdown" && state.fly && !/^(color|own):/.test(state.fly)) {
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
      const opened = (control?.dataset.fly || opening) && (event as MouseEvent).detail > 0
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
shadow.addEventListener("focusin", ({ target }) => target instanceof HTMLInputElement && target.dataset.textOf && target.select())
// The press that brings the focus would put the caret in the place of the selection.
shadow.addEventListener("mouseup", (event) => {
  const { target } = event
  if (target instanceof HTMLInputElement && target.dataset.textOf && target.selectionStart === target.selectionEnd) target.select()
})
shadow.addEventListener("change", (event) => {
  const { target } = event
  if (!(target instanceof HTMLInputElement)) return
  if (target.dataset.slide) state.sliding = false
  else if (target.dataset.num) return type(target)
  else if (target.dataset.textOf) {
    const value = typed(target.value)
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
