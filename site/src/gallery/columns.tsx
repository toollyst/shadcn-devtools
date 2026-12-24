import { Children, useSyncExternalStore, type ReactNode } from "react"

const WIDE = [1500, 700]
const listen = (listener: () => void) => {
  window.addEventListener("resize", listener)
  return () => window.removeEventListener("resize", listener)
}

/**
 * Tiles in columns. Each keeps its column whatever the look makes of its height, so that a change
 * moves things a little down or up, and never to another place.
 */
export function Columns({ heights, aside = 0, children }: { heights: number[]; aside?: number; children: ReactNode }) {
  const count = useSyncExternalStore(listen, () => 1 + WIDE.filter((width) => window.innerWidth - aside >= width).length)
  const columns = Array.from({ length: count }, () => ({ height: 0, tiles: [] as ReactNode[] }))
  Children.toArray(children).forEach((tile, at) => {
    const shortest = columns.reduce((one, other) => (other.height < one.height ? other : one))
    shortest.height += heights[at] ?? 260
    shortest.tiles.push(tile)
  })
  return (
    <div className="flex items-start gap-6">
      {columns.map(({ tiles }, at) => (
        <div key={at} className="flex min-w-0 flex-1 flex-col gap-6">
          {tiles}
        </div>
      ))}
    </div>
  )
}
