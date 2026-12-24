import { useLayoutEffect, useRef, useState, type ComponentType } from "react"
import { Button } from "@/components/ui/button"
import { cards } from "./cards"

const REPO = import.meta.env.VITE_REPO as string | undefined

/** About how high each card is, in the order of the list. */
const HEIGHTS = [506, 292, 331, 416, 448, 317, 449, 972, 424, 280, 606, 352, 465, 438, 411, 312, 420, 367, 220, 299, 340]
const [WIDTH, GAP, ZOOM] = [380, 24, 0.8]

/** For who comes here from a link: what this is, what to do, and where to get it. */
function Intro() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pt-5">
      <div className="min-w-0">
        <h1 className="text-base font-semibold">Restyle a running shadcn/ui app</h1>
        <p className="mt-0.5 max-w-2xl text-sm text-pretty text-foreground/65">
          Choose a template, color or font in the panel and this page changes at once. In your own project, the look can then be written to your files, and taken back.
        </p>
      </div>
      {REPO && <Button size="sm" asChild><a href={`${REPO}#install`}>Add it to your app</a></Button>}
    </div>
  )
}

/** As many cards as the window takes, none narrower than it was drawn for, so that all of it is seen to change at once. */
export function Wall() {
  const frame = useRef<HTMLDivElement>(null)
  const [columns, setColumns] = useState<ComponentType[][]>([])
  useLayoutEffect(() => {
    const fill = () => {
      const { clientWidth, clientHeight } = frame.current!
      const width = clientWidth / ZOOM
      const count = Math.max(1, Math.floor((width - GAP) / (WIDTH + GAP)))
      // Of a single column little is in sight: there is more below, to scroll to.
      const height = (clientHeight / ZOOM) * (count === 1 ? 4 : 1)
      const filled = Array.from({ length: count }, () => ({ height: 0, cards: [] as ComponentType[] }))
      cards.forEach((card, at) => {
        const shortest = filled.reduce((one, other) => (other.height < one.height ? other : one))
        if (shortest.height >= height) return
        shortest.height += HEIGHTS[at]! + GAP
        shortest.cards.push(card)
      })
      setColumns((before) => (before.length === filled.length && before.every((one, at) => one.length === filled[at]!.cards.length) ? before : filled.map((one) => one.cards)))
    }
    const watch = new ResizeObserver(fill)
    watch.observe(frame.current!)
    return () => watch.disconnect()
  }, [])
  return (
    <div ref={frame} className="size-full overflow-x-hidden overflow-y-auto bg-muted dark:bg-background">
      <Intro />
      <div className="flex items-start gap-6 p-6" style={{ zoom: ZOOM }}>
        {columns.map((column, at) => (
          <div key={at} className="flex min-w-0 flex-1 flex-col gap-6 *:w-full *:max-w-none">
            {column.map((Card, at) => <Card key={at} />)}
          </div>
        ))}
      </div>
    </div>
  )
}
