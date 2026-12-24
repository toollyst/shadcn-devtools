import fs from "node:fs"
import type { IncomingMessage, ServerResponse } from "node:http"
import path from "node:path"
import { editCss, readVar, type CssEdit, type Vars } from "../core/css.ts"
import { wrapIcons, type IconNames } from "../core/icons.ts"
import { classesOf, detect, hasComponent, MENU_COLORS, restyle, takeBack, type MenuColor, type Own, type StyleData } from "../core/restyle.ts"
import type { Others } from "../core/others.ts"
import { home } from "./home.ts"
import {
  HEADER,
  NO_PREVIEW,
  PATH,
  type AppConfig,
  type ApplyAnswer,
  type ApplyRequest,
  type FileState,
  type Chosen,
  type Preview,
  type PreviewRequest,
  type ServerState,
} from "../protocol.ts"

export const TAILWIND = /@import\s+(["'])tailwindcss\1[^;]*;/
const COMPONENT = /\.[jt]sx$/
const BASE = /^(base|radix|aria|ui-sdk)-/
const SHADOWS: Vars = {
  "2xs": "0 1px rgb(0 0 0 / 0.05)",
  xs: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
  sm: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
  md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
  lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
  xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
  "2xl": "0 25px 50px -12px rgb(0 0 0 / 0.25)",
}

/** One writing of a look into the files, kept so that it can be taken back. */
type Record_ = {
  title: string
  at: string
  files: Array<{ file: string; before: string; after: string }>
}

/** Writes a file only when it is another, since dev servers watch it. */
function keep(file: string, text: string) {
  if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== text) fs.writeFileSync(file, text)
}

const unique = <T>(items: T[]) => [...new Set(items)]

const lines = (vars: Vars) => Object.entries(vars).map(([name, value]) => `--${name}: ${value};`).join(" ")

/**
 * What a stylesheet needs beside its own to show looks. The styles of shadcn come in together, so
 * going from one to the next needs no new CSS. A look by others brings variables and rules of its
 * own, and so comes in alone.
 */
export function stylesOf(data: StyleData, other?: Others["looks"][number]) {
  const styles = other ? [other.name] : data.styles.slice(0, data.official)
  const classes = unique([...classesOf(data, styles), ...data.translucent.split(" "), "dark"])
  return `\n@source inline(${JSON.stringify(classes.join(" "))});${other ? `\n@theme inline { ${lines(other.theme)} }\n${other.css}` : ""}`
}
/** Has shadows read from variables, so that they can be tuned. */
export const SHADOWS_TO_TUNE = `\n@theme inline { ${lines(Object.fromEntries(Object.entries(SHADOWS).map(([size, value]) => [`shadow-${size}`, `var(--shadow-${size}, ${value})`])))} }`

/**
 * The part that is the same under every dev server: knows the components, serves
 * them in another look from memory, and talks with the panel. It writes to the
 * app's files in `apply` and `undo` only, and only when the person presses there.
 */
export class Devtools {
  readonly data: StyleData
  private readonly iconNames: IconNames
  private readonly others: Others
  preview: Preview = NO_PREVIEW
  /** Called when what is served has changed. */
  onChange: (what: { components: boolean; css: boolean }) => void | Promise<void> = () => {}

  readonly components = new Map<string, FileState>()
  readonly stylesheets = new Set<string>()
  readonly root: string
  private readonly known = new Map<string, { code: string; own: Own }>()
  private readonly listeners = new Set<ServerResponse>()
  readonly cache: string
  readonly home: string
  private telling: NodeJS.Timeout | undefined

  /** Where to look for components beyond those already served; for dev servers that serve elsewhere. */
  find: (() => string[]) | undefined

  /** A `reader` only transforms, in another process than the one the panel talks to. */
  constructor(root: string, { home: at = home(), reader = false } = {}) {
    this.root = root
    this.home = at
    this.data = JSON.parse(fs.readFileSync(path.join(at, "data/components.json"), "utf8"))
    this.iconNames = JSON.parse(fs.readFileSync(path.join(at, "data/icons/names.json"), "utf8"))
    this.others = JSON.parse(fs.readFileSync(path.join(at, "data/others.json"), "utf8"))
    this.cache = path.join(root, "node_modules/.cache/shadcn-devtools")
    if (reader) return
    fs.mkdirSync(this.cache, { recursive: true })
    // Beside the app's own packages, so that its own React is found from there.
    for (const file of ["icon.mjs", "swap.mjs", "store.mjs", "loader.cjs"]) {
      const from = path.join(at, "dist", file)
      if (fs.existsSync(from)) keep(path.join(this.cache, file), fs.readFileSync(from, "utf8"))
    }
    this.readPreview()
    if (!fs.existsSync(this.previewFile)) this.writePreview()
    if (!fs.existsSync(this.nudgeFile)) this.nudge()
  }

  /**
   * Tailwind keeps its compiler for as long as the files that a stylesheet is made of
   * stay the same. This empty one is made anew to have it read the stylesheet again.
   */
  get nudgeFile() {
    return path.join(this.cache, "nudge.css")
  }
  private nudge() {
    fs.writeFileSync(this.nudgeFile, `/* ${Date.now()} */\n`)
  }

  /** What was shown last, so that the first page after a restart comes in it at once. */
  get previewFile() {
    return path.join(this.cache, "preview.json")
  }
  readPreview() {
    try {
      this.preview = this.checkedPreview(JSON.parse(fs.readFileSync(this.previewFile, "utf8")))
      this.chosen = JSON.parse(fs.readFileSync(this.chosenFile, "utf8"))
    } catch {}
  }
  private chosen: Chosen = { at: 0, look: null }
  private get chosenFile() {
    return path.join(this.cache, "chosen.json")
  }
  private writePreview() {
    fs.writeFileSync(this.previewFile, JSON.stringify(this.preview))
  }

  // --- what is served ----------------------------------------------------------

  private appConfig(file = this.root): AppConfig & { path: string | null } {
    for (let dir = file; ; dir = path.dirname(dir)) {
      const at = path.join(dir, "components.json")
      if (fs.existsSync(at)) {
        try {
          const config = JSON.parse(fs.readFileSync(at, "utf8"))
          return {
            path: at,
            style: config.style ?? null,
            baseColor: config.tailwind?.baseColor ?? null,
            iconLibrary: config.iconLibrary ?? null,
            menuColor: MENU_COLORS.includes(config.menuColor) ? config.menuColor : "default",
            menuAccent: config.menuAccent === "bold" ? "bold" : "subtle",
          }
        } catch {}
      }
      if (dir === path.dirname(dir)) break
    }
    return { path: null, style: null, baseColor: null, iconLibrary: null, menuColor: "default", menuAccent: "subtle" }
  }

  private own(file: string, name: string, code: string) {
    let known = this.known.get(file)
    if (known?.code !== code) {
      const { style, menuColor } = this.appConfig(path.dirname(file))
      known = { code, own: detect(code, name, this.data, menuColor, style?.replace(BASE, "")) }
      this.known.set(file, known)
    }
    return known.own
  }

  isComponent(file: string, code: string) {
    return COMPONENT.test(file) && hasComponent(this.data, path.basename(file).replace(COMPONENT, "")) && /data-slot|cva\(/.test(code)
  }

  private restyled(file: string, code: string, look: Pick<Preview, "style" | "menuColor">) {
    const name = path.basename(file).replace(COMPONENT, "")
    if (!this.isComponent(file, code)) return
    const own = this.own(file, name, code)
    const state: FileState = { name, file: path.relative(this.root, file), installed: "", switched: 0, edited: 0, missing: 0 }
    if (own.score < 0.5) return { state }
    const { menuColor } = this.appConfig(path.dirname(file))
    const result = restyle(
      code,
      name,
      { ...own, menuColor },
      { style: look.style ?? own.style, menuColor: look.menuColor ?? menuColor },
      this.data
    )!
    Object.assign(state, {
      installed: `${own.base}-${own.style}`,
      switched: result.switched,
      edited: result.edited,
      missing: result.missing.length,
    })
    return { state, result }
  }

  /** The file as it is to be served, or nothing when that is as it is. */
  transform(file: string, code: string) {
    if (file.includes("/node_modules/")) return
    if (file.endsWith(".css")) return this.transformCss(file, code)
    if (!COMPONENT.test(file)) return
    const done = this.restyled(file, code, this.preview)
    if (!done) return
    this.components.set(file, done.state)
    clearTimeout(this.telling)
    this.telling = setTimeout(() => this.tell(), 60)
    if (!done.result || (!this.preview.style && !this.preview.menuColor)) return
    return { code: done.result.code, map: done.result.map }
  }

  /** One of our files as seen from another; some bundlers know no absolute paths. */
  private fromFile(file: string, ours: string) {
    const way = path.relative(path.dirname(file), path.join(this.cache, ours)).replaceAll("\\", "/")
    return way.startsWith(".") ? way : `./${way}`
  }

  /** The file with its icons ready to be swapped. A step of its own, after `transform`. */
  transformIcons(file: string, code: string) {
    if (file.includes("/node_modules/") || !/\.[jt]sx?$/.test(file)) return
    return wrapIcons(code, file, this.iconNames, this.fromFile(file, "icon.mjs"))
  }

  /**
   * The app's style: what components.json says, but for a look by others. shadcn knows none of
   * those, so the file keeps its old style, and only the components themselves tell.
   */
  private styleInFiles(said: string | null) {
    const count = new Map<string, number>()
    for (const { installed } of this.components.values()) if (installed) count.set(installed, (count.get(installed) ?? 0) + 1)
    const most = [...count].sort((a, b) => b[1] - a[1])[0]?.[0]
    return most && this.otherLook(most.replace(BASE, "")) ? most : said
  }

  private otherLook(style: string | null) {
    return this.others.looks.find((look) => look.name === style)
  }

  private transformCss(file: string, code: string) {
    if (!TAILWIND.test(code)) return
    this.stylesheets.add(file)
    const { style, menuColor, shadows } = this.preview
    code = code.replace(TAILWIND, (line) => `${line}@import ${JSON.stringify(this.fromFile(file, "nudge.css"))};`)
    // Rules of a look written before go with it when another is tried on.
    if (style) code = withRules(unix(code))
    if (style || menuColor || this.warm) code += stylesOf(this.data, this.otherLook(style))
    if (shadows) code += SHADOWS_TO_TUNE
    return { code, map: null }
  }

  private checkedPreview(next: Partial<Preview>): Preview {
    return {
      style: typeof next.style === "string" && this.data.styles.includes(next.style) ? next.style : null,
      menuColor: next.menuColor && MENU_COLORS.includes(next.menuColor) ? next.menuColor : null,
      shadows: next.shadows === true,
    }
  }

  /**
   * Whether the classes of shadcn's styles stay in the stylesheet also while none of them is shown.
   * To bring them in takes a second or two, so it is done when the panel is opened, ahead of the
   * first choice. A file, as the loader for Next reads it in a process of its own.
   */
  private get warmFile() {
    return path.join(this.cache, "warm")
  }
  private get warm() {
    return fs.existsSync(this.warmFile)
  }
  async getWarm() {
    if (this.warm) return
    fs.writeFileSync(this.warmFile, "")
    if (this.preview.style || this.preview.menuColor) return
    this.nudge()
    await this.onChange({ components: false, css: true })
  }

  async show(next: PreviewRequest) {
    const { at = Date.now(), look = null } = next
    // Another browser has chosen since: it is told what, and follows.
    if (typeof at !== "number" || at < this.chosen.at) return this.tell()
    this.chosen = { at, look }
    fs.writeFileSync(this.chosenFile, JSON.stringify(this.chosen))
    const before = this.preview
    const now = this.checkedPreview(next)
    if (JSON.stringify(now) === JSON.stringify(before)) return this.tell()
    this.preview = now
    this.writePreview()
    const components = before.style !== now.style || before.menuColor !== now.menuColor
    const sheet = (preview: Preview) => [this.otherLook(preview.style)?.name, Boolean(preview.style || preview.menuColor || this.warm), preview.shadows].join()
    const css = sheet(before) !== sheet(now)
    if (css) this.nudge()
    if (components || css) await this.onChange({ components, css })
    this.tell()
  }

  // --- writing to the files ----------------------------------------------------

  private get recordFile() {
    return path.join(this.cache, "applied.json")
  }
  private records(): Record_[] {
    try {
      return JSON.parse(fs.readFileSync(this.recordFile, "utf8"))
    } catch {
      return []
    }
  }

  /** Looks through the project where the served files are not known here. */
  private look() {
    if (!this.find) return
    this.components.clear()
    this.stylesheets.clear()
    for (const file of this.find()) {
      const css = file.endsWith(".css")
      if (!css && !COMPONENT.test(file)) continue
      const code = fs.readFileSync(file, "utf8")
      if (css) {
        if (TAILWIND.test(code)) this.stylesheets.add(file)
      } else {
        const done = this.restyled(file, code, this.preview)
        if (done) this.components.set(file, done.state)
      }
    }
  }

  /** All component files beside those that are loaded, not only the ones on this page. */
  private componentFiles() {
    const dirs = unique([...this.components.keys()].map((file) => path.dirname(file)))
    return dirs.flatMap((dir) => fs.readdirSync(dir).filter((name) => COMPONENT.test(name)).map((name) => path.join(dir, name)))
  }

  private planned(look: ApplyRequest) {
    this.look()
    const files: Record_["files"] = []
    const kept: string[] = []
    const add = (file: string, before: string, after: string) => {
      if (before !== after) files.push({ file, before, after })
    }

    if (look.style || look.menuColor) {
      for (const file of this.componentFiles()) {
        const before = fs.readFileSync(file, "utf8")
        const done = this.restyled(file, before, look)
        if (!done) continue
        if (!done.result || done.state.missing) kept.push(path.relative(this.root, file))
        if (done.result) add(file, before, done.result.code)
      }
    }

    const edit: CssEdit = { ":root": look.light, ".dark": look.dark, "@theme inline": look.theme }
    const other = this.otherLook(look.style)
    if (look.style || look.tracking || Object.values(edit).some((vars) => Object.keys(vars).length)) {
      const sheets = [...this.stylesheets]
      const sheet = sheets.find((file) => readVar(fs.readFileSync(file, "utf8"), ":root", "background") !== undefined) ?? sheets[0]
      if (sheet) {
        const before = fs.readFileSync(sheet, "utf8")
        let after = editCss(unix(before), edit)
        for (const font of look.fonts) {
          const line = `@import url("https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}:wght@400;500;600;700&display=swap");\n`
          if (!after.includes(line)) after = line + after
        }
        if (look.style) after = withRules(after, other?.css ? otherCss(other) : undefined)
        if (look.tracking) after = withTracking(after, look.tracking)
        add(sheet, before, endedAs(before, after))
      }
    }

    const configs = unique([this.root, ...this.components.keys()].map((from) => this.appConfig(from).path)).filter((file) => file !== null)
    for (const file of configs) {
      const before = fs.readFileSync(file, "utf8")
      let after = before
      const put = (key: string, value: string | null | undefined) => {
        if (value) after = after.replace(new RegExp(`("${key}"\\s*:\\s*)"[^"]*"`), (_, head) => head + JSON.stringify(value))
      }
      const known = [...this.components.values()].map((state) => state.installed.match(BASE)?.[1])
      const base = JSON.parse(before).style?.match(BASE)?.[1] ?? known.find(Boolean)
      // `shadcn add` reads these, so that components added later come in the same look.
      if (look.style && look.style !== "new-york" && !other && base) put("style", `${base}-${look.style}`)
      put("menuColor", look.menuColor)
      put("menuAccent", look.config.menuAccent)
      put("baseColor", look.config.baseColor)
      add(file, before, after)
    }
    return { files, kept }
  }

  private write(files: Array<{ file: string; after: string }>) {
    for (const { file, after } of files) fs.writeFileSync(file, after)
  }

  private names = (files: Array<{ file: string }>) => files.map(({ file }) => path.relative(this.root, file))

  async apply(look: ApplyRequest): Promise<ApplyAnswer> {
    if (look.style && !this.data.styles.includes(look.style)) throw new Error(`Not a style: ${look.style}`)
    if (look.menuColor && !MENU_COLORS.includes(look.menuColor)) throw new Error(`Not a menu color: ${look.menuColor}`)
    const { files, kept } = this.planned(look)
    if (!look.dry && files.length) {
      // The way back is kept before anything is written.
      const records = [...this.records(), { title: look.title, at: new Date().toISOString(), files }]
      fs.writeFileSync(this.recordFile, JSON.stringify(records.slice(-20)))
      this.write(files)
      await this.show(NO_PREVIEW)
    }
    return { files: this.names(files), kept }
  }

  /** Takes the last look back. What was edited since stays; what cannot be told apart is left and named. */
  async undo(): Promise<ApplyAnswer> {
    const records = this.records()
    const last = records.pop()
    if (!last) return { files: [], kept: [], error: "Nothing to undo." }
    const files: Array<{ file: string; after: string }> = []
    const kept: string[] = []
    for (const { file, before, after } of last.files) {
      if (!fs.existsSync(file)) {
        kept.push(path.relative(this.root, file))
        continue
      }
      const now = fs.readFileSync(file, "utf8")
      const back = file.endsWith(".css")
        ? cssBack(now, before, after)
        : COMPONENT.test(file)
          ? takeBack(now, before, after)
          : jsonBack(now, before, after)
      if (back === undefined) kept.push(path.relative(this.root, file))
      else if (back !== now) files.push({ file, after: back })
    }
    this.write(files)
    fs.writeFileSync(this.recordFile, JSON.stringify(records))
    await this.show(NO_PREVIEW)
    return { files: this.names(files), kept }
  }

  // --- talking with the panel --------------------------------------------------

  state(): ServerState {
    const last = this.records().at(-1)
    const first = [...this.components.keys()][0]
    const { path: _, ...app } = this.appConfig(first ? path.dirname(first) : this.root)
    return {
      preview: this.preview,
      chosen: this.chosen,
      files: [...this.components.values()],
      app: { ...app, style: this.styleInFiles(app.style) },
      applied: last ? { title: last.title, at: last.at, files: last.files.length } : null,
    }
  }

  tell() {
    this.look()
    const line = `data: ${JSON.stringify(this.state())}\n\n`
    for (const listener of this.listeners) listener.write(line)
  }

  /** Answers the panel's requests; false when the request is not for us. */
  async handle(request: IncomingMessage, response: ServerResponse): Promise<boolean> {
    const url = new URL(request.url ?? "/", "http://localhost")
    if (!url.pathname.startsWith(`${PATH}/`)) return false
    const what = url.pathname.slice(PATH.length + 1)
    const origin = request.headers.origin
    const local = !origin || isLocal(origin, request.headers.host)
    if (!local) {
      response.writeHead(403).end()
      return true
    }
    if (origin) {
      response.setHeader("access-control-allow-origin", origin)
      response.setHeader("access-control-allow-headers", `content-type, ${HEADER}`)
      response.setHeader("vary", "origin")
    }
    if (request.method === "OPTIONS") {
      response.writeHead(204).end()
      return true
    }
    if (request.method === "GET" && what === "client.js") {
      response.writeHead(200, { "content-type": "text/javascript", "cache-control": "no-store" })
      response.end(fs.readFileSync(path.join(this.home, "dist/client.js")))
      return true
    }
    const library = what.match(/^icons\/([a-z]+)\.json$/)?.[1]
    if (request.method === "GET" && library && library in this.iconNames) {
      response.writeHead(200, { "content-type": "application/json", "cache-control": "max-age=3600" })
      response.end(fs.readFileSync(path.join(this.home, `data/icons/${library}.json`)))
      return true
    }
    if (request.method === "GET" && what === "events") {
      response.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store", connection: "keep-alive" })
      this.look()
      response.write(`data: ${JSON.stringify(this.state())}\n\n`)
      this.listeners.add(response)
      request.on("close", () => this.listeners.delete(response))
      return true
    }
    if (request.method !== "POST" || !request.headers[HEADER]) {
      response.writeHead(404).end()
      return true
    }
    const answer = (body: unknown, status = 200) => {
      response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body))
      return true
    }
    try {
      let text = ""
      for await (const part of request) text += part
      const body = text ? JSON.parse(text) : {}
      if (what === "preview") {
        await this.show({ ...NO_PREVIEW, ...body })
        return answer({})
      }
      if (what === "warm") {
        await this.getWarm()
        return answer({})
      }
      // A site whose name was bent to this computer must not get to write files.
      if ((what === "apply" || what === "undo") && !/^(\[[\da-f:]+\]|[\d.]+|([\w-]+\.)*localhost)(:\d+)?$/i.test(request.headers.host ?? "")) {
        return answer({ files: [], kept: [], error: "Open the app at localhost to write to its files." }, 403)
      }
      if (what === "apply") return answer(await this.apply(checked(body)))
      if (what === "undo") return answer(await this.undo())
      return answer({ error: "unknown" }, 404)
    } catch (error) {
      return answer({ files: [], kept: [], error: error instanceof Error ? error.message : String(error) }, 400)
    }
  }
}

/** The rules of a look by others, as written into a stylesheet: with where they are from, as the licence asks. */
const otherCss = ({ title, repo, license, css }: Others["looks"][number]) =>
  `\n/* ${title}, https://github.com/${repo} (${license}) */\n${css.trimEnd()}\n/* End of ${title} */\n`

const RULES = /\n\/\* [^\n]*, https:\/\/github\.com\/[^\n]* \*\/\n[\s\S]*?\n\/\* End of [^\n]* \*\/\n/
/** The stylesheet with the rules of this look in the place of those of the one before, or with none. */
function withRules(css: string, rules?: string) {
  for (let old = css.match(RULES); old; old = css.match(RULES)) css = css.replace(old[0], "")
  return rules ? `${css.trimEnd()}\n${rules}` : css
}

const TRACKING = /\n\nbody \{\n  letter-spacing: ([^;]+);\n\}\n/
/** The stylesheet with this letter spacing of the page in the place of the one written before, or with none. */
function withTracking(css: string, value?: string) {
  const rule = value && `\n\nbody {\n  letter-spacing: ${value};\n}\n`
  if (TRACKING.test(css)) return css.replace(TRACKING, rule || "\n")
  return rule ? css.trimEnd() + rule : css
}

const unix = (text: string) => text.replaceAll("\r\n", "\n")
/** With the line ends that the file had. */
const endedAs = (before: string, after: string) => (before.includes("\r\n") ? unix(after).replaceAll("\n", "\r\n") : after)

/** From the page itself or from this computer. An origin may also be "null", as of a sandboxed frame. */
const isLocal = (origin: string, host: string | undefined) => {
  try {
    const from = new URL(origin)
    return from.host === host || /^(localhost|127\.0\.0\.1|\[::1\]|.+\.localhost)$/.test(from.hostname)
  } catch {
    return false
  }
}

/** What goes into a file is checked first: only names and values that can be nothing but a variable. */
function checked(body: ApplyRequest): ApplyRequest {
  for (const vars of [body.light, body.dark, body.theme]) {
    for (const [name, value] of Object.entries(vars ?? {})) {
      if (!/^[\w-]+$/.test(name) || typeof value !== "string" || /[;{}]|\/\*/.test(value)) throw new Error(`Not a CSS variable: ${name}`)
    }
  }
  const fonts = (body.fonts ?? []).filter((font) => /^[\w ]+$/.test(font))
  const config = Object.fromEntries(Object.entries(body.config ?? {}).filter(([, value]) => /^[\w-]+$/.test(String(value))))
  return {
    title: String(body.title ?? "").slice(0, 80),
    style: body.style ?? null,
    menuColor: (body.menuColor as MenuColor) ?? null,
    light: body.light ?? {},
    dark: body.dark ?? {},
    theme: body.theme ?? {},
    fonts,
    tracking: /^-?[\d.]+em$/.test(body.tracking ?? "") ? body.tracking : null,
    config,
    dry: body.dry !== false,
  }
}

/** Sets back each variable that still has the value written; one changed since stays. */
function cssBack(now: string, before: string, after: string) {
  if (now === after) return before
  const file = now
  ;[now, before, after] = [unix(now), unix(before), unix(after)]
  const edit: CssEdit = {}
  for (const selector of [":root", ".dark", "@theme inline"]) {
    const names = unique([...after.matchAll(/--([\w-]+)\s*:/g)].map((match) => match[1]!))
    for (const name of names) {
      const written = readVar(after, selector, name)
      const old = readVar(before, selector, name)
      if (written === old || readVar(now, selector, name) !== written) continue
      ;(edit[selector] ??= {})[name] = old ?? null
    }
  }
  let back = editCss(now, edit)
  const added = after.split("\n").filter((line) => line.startsWith("@import url(") && !before.includes(line))
  for (const line of added) back = back.replace(`${line}\n`, "")
  // Rules and letter spacing, if they are as they were written.
  const same = (pattern: RegExp, part: number) => {
    const [is, was, had] = [back, after, before].map((css) => css.match(pattern)?.[part])
    return { still: is === was && was !== had, had }
  }
  const rules = same(RULES, 0)
  if (rules.still) back = withRules(back, rules.had)
  const spacing = same(TRACKING, 1)
  if (spacing.still) back = withTracking(back, spacing.had)
  return endedAs(file, back)
}

function jsonBack(now: string, before: string, after: string) {
  if (now === after) return before
  const value = (text: string, key: string) => text.match(new RegExp(`"${key}"\\s*:\\s*"([^"]*)"`))?.[1]
  for (const key of ["style", "menuColor", "menuAccent", "baseColor"]) {
    const written = value(after, key)
    const old = value(before, key)
    if (old === undefined || written === old || value(now, key) !== written) continue
    now = now.replace(new RegExp(`("${key}"\\s*:\\s*)"[^"]*"`), (_, head) => head + JSON.stringify(old))
  }
  return now
}
