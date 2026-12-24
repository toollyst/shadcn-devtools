import remapping from "@jridgewell/remapping"
import { addPanel } from "./core/panel.ts"
import { Devtools } from "./server/devtools.ts"

type Context = {
  resourcePath: string
  getOptions(): { root: string; home: string }
  /** There in webpack only. */
  _compiler?: object
  cacheable(is: boolean): void
  addDependency(file: string): void
  async(): (error: unknown, code?: string, map?: unknown) => void
}

const kept = new Map<string, Devtools>()

/** For Turbopack and webpack: what the Vite plugin does in its `transform`. Runs in a process of its own. */
export default function loader(this: Context, code: string, map: unknown) {
  const done = this.async()
  try {
    const { root, home } = this.getOptions()
    let devtools = kept.get(root)
    if (!devtools) kept.set(root, (devtools = new Devtools(root, { home, reader: true })))
    const file = this.resourcePath
    const css = file.endsWith(".css")
    devtools.readPreview()

    const follow = (ours: string) => (this._compiler ? this.cacheable(false) : this.addDependency(ours))

    const steps = css ? [devtools.transform(file, code)] : []
    if (!css) {
      if (devtools.isComponent(file, code)) follow(devtools.previewFile)
      for (const step of [devtools.transform, devtools.transformIcons, addPanel]) {
        const before: string = steps.at(-1)?.code ?? code
        const result = step.call(devtools, file, before)
        if (result) steps.push(result)
      }
    } else follow(devtools.nudgeFile)

    const last = steps.at(-1)
    if (!last) return done(null, code, map)
    const maps = steps.flatMap((step) => (step?.map ? [step.map as never] : [])).reverse()
    done(null, last.code, maps.length ? remapping(maps, () => null) : undefined)
  } catch (error) {
    // Never in the way of the app: what we cannot read is served as it is.
    console.warn(`shadcn-devtools: ${this.resourcePath} is left as it is:`, error)
    done(null, code, map)
  }
}
