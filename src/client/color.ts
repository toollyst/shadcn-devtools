/** Colours read by the browser itself, so that every way to write one is understood. */
export type Oklch = { l: number; c: number; h: number; a: number }

const probe = document.createElement("i")
probe.style.display = "none"

/** A colour as it computes on the page; `var()` included. */
export function read(value: string, where: Element): Oklch | null {
  where.append(probe)
  probe.style.color = ""
  probe.style.color = `color-mix(in oklch, ${value} 100%, ${value})`
  const text = probe.style.color ? getComputedStyle(probe).color : ""
  probe.remove()
  const parts = text.match(/^oklch\(([\d.e+-]+%?|none) ([\d.e+-]+|none) ([\d.e+-]+|none)(?: \/ ([\d.e+-]+))?\)$/)
  if (!parts) return null
  const number = (part: string | undefined, otherwise = 0) => (!part || part === "none" ? otherwise : Number.parseFloat(part))
  return { l: number(parts[1]) / (parts[1]!.endsWith("%") ? 100 : 1), c: number(parts[2]), h: number(parts[3]), a: number(parts[4], 1) }
}

const tidy = (value: number, digits: number) => Number(value.toFixed(digits))
export const write = ({ l, c, h, a }: Oklch) =>
  `oklch(${tidy(l, 3)} ${tidy(c, 3)} ${tidy(h, 1)}${a < 1 ? ` / ${Math.round(a * 100)}%` : ""})`

const canvas = document.createElement("canvas")
canvas.width = canvas.height = 1
const pen = canvas.getContext("2d", { willReadFrequently: true })!

/** How well one colour reads on another, as WCAG counts it; both laid over the page's ground. */
export function contrast(front: Oklch, back: Oklch, ground: Oklch) {
  const light = (layers: Oklch[]) => {
    pen.clearRect(0, 0, 1, 1)
    for (const layer of layers) {
      pen.fillStyle = write(layer)
      pen.fillRect(0, 0, 1, 1)
    }
    const [r, g, b] = [...pen.getImageData(0, 0, 1, 1).data].map((part) => {
      const share = part / 255
      return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
    })
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }
  const [high, low] = [light([ground, back, front]), light([ground, back])].sort((a, b) => b - a)
  return (high! + 0.05) / (low! + 0.05)
}
