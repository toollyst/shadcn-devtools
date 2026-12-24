import { twMerge } from "cn"
import MagicString from "magic-string"
import { collectSites, type Site } from "./sites.ts"

/** One string of a component: where it stands, whether it is a menu, and its text in each style. */
export type Row = [scope: string, slot: string, menu: number, ...values: number[]]
const FIRST = 3

export type StyleData = {
  styles: string[]
  /** How many of them, the first ones, are shadcn's own; the others are by others. */
  official: number
  /** The classes of a translucent menu. */
  translucent: string
  strings: string[]
  bases: Record<string, Record<string, Row[]>>
}

export type MenuColor = "default" | "inverted" | "default-translucent" | "inverted-translucent"
export const MENU_COLORS: MenuColor[] = ["default", "inverted", "default-translucent", "inverted-translucent"]

export type Look = { style: string; menuColor: MenuColor }
export type Own = { base: string; style: string; score: number }

export type Restyled = {
  code: string
  map: ReturnType<MagicString["generateMap"]>
  /** Strings put into the new style. */
  switched: number
  /** Of these, how many carry changes made by hand, which were kept. */
  edited: number
  /** Strings of the old style that could not be found in this file. */
  missing: string[]
}

/** A string to look for, and what to put there instead. */
type Change = { scope: string; slot: string; from: string; to: string }
type Match = { site: Site; change: Change; score: number }

const words = (value: string) => value.split(/\s+/).filter(Boolean)

/** How alike two class strings are, 0 to 1. */
function likeness(a: string[], b: Set<string>) {
  if (!a.length && !b.size) return 1
  let same = 0
  for (const word of a) if (b.has(word)) same++
  return (2 * same) / (a.length + b.size)
}

/** Pairs each string looked for with the string in the file that came from it. */
function pair(sites: Site[], changes: Change[]) {
  const free = new Set(sites)
  const matches: Match[] = []
  const left: Change[] = []

  // First the untouched ones: the same words in the same place.
  const known = new Map<string, Site[]>()
  const keyOf = (scope: string, value: string) => `${scope}\n${words(value).sort().join(" ")}`
  for (const site of sites) {
    const key = keyOf(site.scope, site.value)
    known.set(key, [...(known.get(key) ?? []), site])
  }
  for (const change of changes) {
    const same = known.get(keyOf(change.scope, change.from))
    const at = Math.max(same?.findIndex((site) => site.slot === change.slot) ?? 0, 0)
    const site = same?.splice(at, 1)[0]
    if (site) {
      free.delete(site)
      matches.push({ site, change, score: 1 })
    } else if (change.from) left.push(change)
  }

  // Then those changed by hand: the most alike in the same place, best pairs first.
  const candidates: Match[] = []
  for (const change of left) {
    const value = new Set(words(change.from))
    for (const site of free) {
      if (site.scope !== change.scope) continue
      const score = likeness(words(site.value), value)
      if (score >= 0.4) candidates.push({ site, change, score })
    }
  }
  const slot = (match: Match) => (match.site.slot === match.change.slot ? 0.1 : 0)
  candidates.sort((a, b) => b.score + slot(b) - a.score - slot(a))
  const done = new Set<Change>()
  for (const match of candidates) {
    if (done.has(match.change) || !free.has(match.site)) continue
    done.add(match.change)
    free.delete(match.site)
    matches.push(match)
  }
  return { matches, missing: left.filter((change) => !done.has(change)) }
}

/** The new classes, with what the person added kept and what they took out left out. */
export function mergeClasses(mine: string, from: string, to: string) {
  const before = new Set(words(from))
  const now = new Set(words(mine))
  if (from === to) return mine
  if (before.size === now.size && [...now].every((word) => before.has(word))) return to
  const added = words(mine).filter((word) => !before.has(word))
  const kept = words(to).filter((word) => !before.has(word) || now.has(word))
  return twMerge(kept.join(" "), added.join(" "))
}

function quote(site: Site, value: string) {
  if (site.kind === "attribute") return `"${value.replaceAll('"', "&quot;")}"`
  if (site.kind === "raw") return `\`${value}\``
  if (site.kind === "template") return `\`${value.replace(/[\\`]|\$\{/g, "\\$&")}\``
  return JSON.stringify(value)
}

function rewrite(code: string, changes: Change[]): Restyled {
  const { matches, missing } = pair(collectSites(code), changes)
  const out = new MagicString(code)
  let edited = 0
  for (const { site, change, score } of matches) {
    if (score < 1) edited++
    const value = mergeClasses(site.value, change.from, change.to)
    if (value !== site.value) out.overwrite(site.start, site.end, quote(site, value))
  }
  return {
    code: out.toString(),
    map: out.generateMap({ hires: "boundary" }),
    switched: matches.length,
    edited,
    missing: missing.map((change) => change.scope),
  }
}

/** A menu's classes in a menu colour, as the CLI writes them. */
function menuClasses(value: string, menu: number, color: MenuColor, translucent: string) {
  if (menu & 2 && color.endsWith("translucent")) value = twMerge(value, translucent)
  if (menu & 1 && color.startsWith("inverted")) value = `dark ${value}`
  return value
}

const PRIMITIVES: Record<string, RegExp> = {
  base: /["']@base-ui\/react/,
  radix: /["'](radix-ui|@radix-ui\/)/,
  aria: /["']react-aria-components/,
  "ui-sdk": /["']@ui-sdk\//,
}

/** All classes that the components may have in these styles. */
export function classesOf(data: StyleData, styles: string[]) {
  const columns = styles.map((style) => data.styles.indexOf(style) + FIRST)
  const strings = new Set<number>()
  for (const files of Object.values(data.bases)) {
    for (const rows of Object.values(files)) for (const row of rows) for (const column of columns) strings.add(row[column] as number)
  }
  return [...new Set([...strings].flatMap((id) => data.strings[id]!.split(" ")))].filter(Boolean)
}

export function hasComponent(data: StyleData, name: string) {
  return Object.values(data.bases).some((files) => name in files)
}

const textOf = (data: StyleData, row: Row, style: number) => data.strings[row[style + FIRST] as number]!

/**
 * Which base and style a component file was installed in, by its classes alone.
 * Some components are the same in several styles: then it is the one `expected`.
 */
export function detect(code: string, name: string, data: StyleData, menuColor: MenuColor = "default", expected = ""): Own {
  const sites = collectSites(code)
  const told = Object.keys(data.bases).filter((base) => PRIMITIVES[base]?.test(code))
  let best: Own = { base: "", style: "", score: 0 }
  for (const base of told.length ? told : Object.keys(data.bases)) {
    const rows = data.bases[base]?.[name]
    if (!rows) continue
    data.styles.forEach((style, index) => {
      const changes = rows
        .map((row) => ({ scope: row[0], slot: row[1], from: menuClasses(textOf(data, row, index), row[2], menuColor, data.translucent), to: "" }))
        .filter((change) => change.from)
      const score = pair(sites, changes).matches.reduce((sum, match) => sum + match.score, 0) / changes.length
      if (score > best.score + (style === expected ? -1e-9 : 1e-9)) best = { base, style, score }
    })
  }
  return best
}

/** Puts a component's source into another look. Only strings of classes change. */
export function restyle(
  code: string,
  name: string,
  from: { base: string } & Partial<Look> & { style: string },
  to: Partial<Look> & { style: string },
  data: StyleData
): Restyled | undefined {
  const rows = data.bases[from.base]?.[name]
  const old = data.styles.indexOf(from.style)
  const next = data.styles.indexOf(to.style)
  if (!rows || old < 0 || next < 0) return
  const text = (row: Row, style: number, color: MenuColor = "default") => {
    const value = textOf(data, row, style)
    return value && menuClasses(value, row[2], color, data.translucent)
  }
  return rewrite(
    code,
    rows.map((row) => ({ scope: row[0], slot: row[1], from: text(row, old, from.menuColor), to: text(row, next, to.menuColor) }))
  )
}

/**
 * Takes a restyling back in a file that was edited since: `after` is what was
 * written then, `before` what had been there. Edits made since then stay.
 */
export function takeBack(now: string, before: string, after: string) {
  if (now === after) return before
  const old = collectSites(before)
  const written = collectSites(after)
  if (old.length !== written.length) return
  return rewrite(
    now,
    written.map((site, index) => ({ scope: site.scope, slot: site.slot, from: site.value, to: old[index]!.value }))
  ).code
}
