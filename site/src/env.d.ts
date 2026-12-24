/// <reference types="vite/client" />
declare module "virtual:looks" {
  export const styles: string[]
  export const menus: string[]
  export const files: import("../../src/protocol.ts").FileState[]
  export const sheets: Record<string, () => Promise<{ default: string }>>
}
