export type Drawings = { attributes: Array<Record<string, string>>; icons: Record<string, [attributes: number, inside: string]> }
export type Store = { library: string | null; drawings: Drawings | null; listeners: Set<() => void> }

/** Shared by the panel and the app, which are two scripts on one page. */
export const store = (): Store =>
  ((globalThis as { __shadcnDevtoolsIcons?: Store }).__shadcnDevtoolsIcons ??= { library: null, drawings: null, listeners: new Set() })
