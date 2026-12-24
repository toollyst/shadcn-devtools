import { twMerge } from "cn"
import MagicString from "magic-string"
import { collectSites, type Site } from "./sites.ts"

export type StyleData = {
  styles: string[]
  strings: string[]
  bases: Record<string, Record<string, Array<[string, ...number[]]>>>
}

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

type Match = { site: Site; row: [string, ...number[]]; score: number }

const words = (value: string) => value.split(/\s+/).filter(Boolean)

/** How alike two class strings are, 0 to 1. */
function likeness(a: string[], b: Set<string>) {
  if (!a.length && !b.size) return 1
  let same = 0
  for (const word of a) if (b.has(word)) same++
  return (2 * same) / (a.length + b.size)
}

/** Pairs each string of the old style with the string in the file that came from it. */
function pair(sites: Site[], rows: Array<[string, ...number[]]>, data: StyleData, style: number) {
  const free = new Set(sites)
  const matches: Match[] = []
  const left: typeof rows = []
  const text = (row: [string, ...number[]]) => data.strings[row[style + 1] as number]!

  // First the untouched ones: the same words in the same place.
  const known = new Map<string, Site[]>()
  const keyOf = (scope: string, value: string) => `${scope}\n${words(value).sort().join(" ")}`
  for (const site of sites) {
    const key = keyOf(site.scope, site.value)
    known.set(key, [...(known.get(key) ?? []), site])
  }
  for (const row of rows) {
    const value = text(row)
    const site = known.get(keyOf(row[0], value))?.shift()
    if (site) {
      free.delete(site)
      matches.push({ site, row, score: 1 })
    } else if (value) left.push(row)
  }

  // Then those changed by hand: the most alike in the same place, best pairs first.
  const candidates: Match[] = []
  for (const row of left) {
    const value = new Set(words(text(row)))
    for (const site of free) {
      if (site.scope !== row[0]) continue
      const score = likeness(words(site.value), value)
      if (score >= 0.4) candidates.push({ site, row, score })
    }
  }
  candidates.sort((a, b) => b.score - a.score)
  const done = new Set<unknown>()
  for (const match of candidates) {
    if (done.has(match.row) || !free.has(match.site)) continue
    done.add(match.row)
    free.delete(match.site)
    matches.push(match)
  }
  return { matches, missing: left.filter((row) => !done.has(row)) }
}

/** The new style's classes, with what the person added kept and what they took out left out. */
export function mergeClasses(mine: string, from: string, to: string) {
  const before = new Set(words(from))
  const now = new Set(words(mine))
  if (before.size === now.size && [...now].every((word) => before.has(word))) return to
  const added = words(mine).filter((word) => !before.has(word))
  const kept = words(to).filter((word) => !before.has(word) || now.has(word))
  return twMerge(kept.join(" "), added.join(" "))
}

function quote(site: Site, value: string) {
  if (site.kind === "attribute") return `"${value.replaceAll('"', "&quot;")}"`
  if (site.kind === "template") return `\`${value.replace(/[\\`]|\$\{/g, "\\$&")}\``
  return JSON.stringify(value)
}

export function hasComponent(data: StyleData, name: string) {
  return Object.values(data.bases).some((files) => name in files)
}

/** Which base and style a component file was installed in, by its classes alone. */
export function detect(code: string, name: string, data: StyleData) {
  const sites = collectSites(code)
  let best = { base: "", style: "", score: 0 }
  for (const base in data.bases) {
    const all = data.bases[base]![name]
    if (!all) continue
    data.styles.forEach((style, index) => {
      const rows = all.filter((row) => data.strings[row[index + 1] as number])
      const { matches } = pair(sites, rows, data, index)
      const score = matches.reduce((sum, match) => sum + match.score, 0) / rows.length
      if (score > best.score + 1e-9) best = { base, style, score }
    })
  }
  return best
}

/** Puts a component's source into another style. Only strings of classes change. */
export function restyle(
  code: string,
  name: string,
  from: { base: string; style: string },
  to: string,
  data: StyleData
): Restyled | undefined {
  const rows = data.bases[from.base]?.[name]
  const old = data.styles.indexOf(from.style)
  const next = data.styles.indexOf(to)
  if (!rows || old < 0 || next < 0) return

  const { matches, missing } = pair(collectSites(code), rows, data, old)
  const out = new MagicString(code)
  let edited = 0
  let switched = 0
  for (const { site, row, score } of matches) {
    const before = data.strings[row[old + 1] as number]!
    const after = data.strings[row[next + 1] as number]!
    if (score < 1) edited++
    const value = mergeClasses(site.value, before, after)
    switched++
    if (value !== site.value) out.overwrite(site.start, site.end, quote(site, value))
  }
  return {
    code: out.toString(),
    map: out.generateMap({ hires: "boundary" }),
    switched,
    edited,
    missing: missing.map((row) => row[0]),
  }
}
