import type { Vars } from "./css.ts"

/** What data/others.json holds: looks and themes made by others. */
export type Others = {
  looks: Array<{
    name: string
    title: string
    site: string
    repo: string
    license: string
    /** Names on Google Fonts. */
    fonts: string[]
    light: Vars
    dark: Vars
    /** For `@theme inline`. */
    theme: Vars
    /** Its own rules and utilities. */
    css: string
  }>
  themes: Array<{ name: string; title: string; light: Vars; dark: Vars; fonts: string[] }>
}
