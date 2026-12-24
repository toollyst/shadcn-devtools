/** What the panel and the dev server say to one another. */
import type { MenuColor } from "./core/restyle.ts"
import type { Vars } from "./core/css.ts"

export const PATH = "/__shadcn-devtools"
/** Only our own panel sends this, and a page of another site cannot without being let to. */
export const HEADER = "x-shadcn-devtools"

/** What the dev server does to the app as it is served. */
export type Preview = {
  /** null for the app's own. */
  style: string | null
  menuColor: MenuColor | null
  /** Whether shadows are to be read from variables, so that they can be tuned. */
  shadows: boolean
}
export const NO_PREVIEW: Preview = { style: null, menuColor: null, shadows: false }

/**
 * The look that the panel shows, kept by the dev server for all browsers that have the app open.
 * It has one look to serve, so the one chosen last goes for all of them.
 */
export type Chosen = {
  /** When, in ms; 0 for never. */
  at: number
  /** In the panel's own words; null for the app's own look. */
  look: unknown
}
export type PreviewRequest = Preview & Partial<Chosen>

export type FileState = {
  name: string
  file: string
  /** Such as `base-vega`; empty when its style is not known. */
  installed: string
  switched: number
  edited: number
  missing: number
}

export type AppConfig = {
  style: string | null
  baseColor: string | null
  iconLibrary: string | null
  menuColor: MenuColor
  menuAccent: "subtle" | "bold"
}

export type ServerState = {
  preview: Preview
  chosen: Chosen
  files: FileState[]
  app: AppConfig
  /** The look last written to the files, if it can be taken back. */
  applied: { title: string; at: string; files: number } | null
  /** False on the showcase page, which has no files to write a look into. */
  writable?: false
}

/** A look to write into the files. */
export type ApplyRequest = {
  title: string
  style: string | null
  menuColor: MenuColor | null
  light: Vars
  dark: Vars
  /** Further variables of `@theme inline`, such as fonts and shadows. */
  theme: Vars
  /** Letter spacing of the page. */
  tracking: string | null
  /** Names on Google Fonts to import. */
  fonts: string[]
  /** For components.json. */
  config: Partial<{ baseColor: string; menuAccent: string }>
  /** Only say what would change. */
  dry: boolean
}
export type ApplyAnswer = { files: string[]; kept: string[]; error?: string }
