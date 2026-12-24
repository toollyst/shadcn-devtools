import { useLayoutEffect, useRef, useState, type ComponentType } from "react"
import { cards } from "./cards"

/** About how high each card is, in the order of the list. */
const HEIGHTS = [506, 292, 331, 416, 448, 317, 449, 972, 424, 280, 606, 352, 465, 438, 411, 312, 420, 367, 220, 299, 340]
const [WIDTH, GAP, ZOOM] = [380, 24, 0.8]

/** As many cards as the window takes, so that all of it is seen to change at once. */
export function Wall() {
  const frame = useRef<HTMLDivElement>(null)
  const [columns, setColumns] = useState<ComponentType[][]>([])
  useLayoutEffect(() => {
    const fill = () => {
      const { clientWidth, clientHeight } = frame.current!
      const [width, height] = [clientWidth / ZOOM, clientHeight / ZOOM]
      const filled = Array.from({ length: Math.max(1, Math.round(width / (WIDTH + GAP))) }, () => ({ height: 0, cards: [] as ComponentType[] }))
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
    <div ref={frame} className="size-full overflow-hidden bg-muted dark:bg-background">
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
