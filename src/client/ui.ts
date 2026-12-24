/** Small parts the panel is put together from, and the drawing of it. */
export const text = (value: string) => value.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`)

const ICON: Record<string, string> = {
  undo: "M9 14 4 9l5-5M4 9h10.500a5.500 5.500 0 0 1 0 11H11",
  redo: "m15 14 5-5-5-5M20 9H9.500a5.500 5.500 0 0 0 0 11H13",
  shuffle: "M3 7h3c5 0 7 10 12 10h3M3 17h3c1.700 0 3-1.200 4.200-2.700M14 9.500C15.200 8 16.400 7 18 7h3M18 4l3 3-3 3M18 14l3 3-3 3",
  light: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400",
  dark: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  close: "M6 6l12 12M18 6 6 18",
  back: "M19 12H5M11 6l-6 6 6 6",
  locked: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3",
  unlocked: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 5.800-1",
  check: "M5 12.500 10 17.500 19.500 7",
  fold: "m6 9 6 6 6-6",
  select: "m8 9 4-4 4 4M8 15l4 4 4-4",
  find: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4",
  pipette: "m4 20 1-4 8.500-8.500 3 3L8 19zM12 6l6 6M14.500 6.500l2-2a2.100 2.100 0 0 1 3 3l-2 2",
  open: "M20 12 12 20M19 4 4 19",
}
export const icon = (name: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICON[name]}"/></svg>`

export const tool = (act: string, label: string, { name = act, off = false, on = false } = {}) =>
  `<button class="tool" data-do="${act}" aria-label="${label}" data-tip="${label}" ${off ? "disabled" : ""} ${on ? 'aria-pressed="true"' : ""}>${icon(name)}</button>`

export const dot = (color: string) => `<i class="dot" style="background:${text(color)}"></i>`

/** A few that exclude each other, side by side. */
export const segments = (attribute: string, options: Array<[value: string, label: string]>, now: string, label: string) =>
  `<div class="segments" role="group" aria-label="${label}">${options.map(([value, title]) => `<button data-${attribute}="${value}" aria-pressed="${value === now}">${title}</button>`).join("")}</div>`

export const round = (value: number) => Number(value.toFixed(3))
// The place for the buttons is always there: if it came while the slider is held, that would be drawn anew.
export const slider = (key: string, label: string, value: number, [min, max, step]: [number, number, number], { unit = "", lock = "", back = "", off = "", changed = false } = {}) => {
  const share = Math.min(1, Math.max(0, (value - min) / (max - min))) * 100
  return `<div class="slide" ${off ? "data-off" : ""} ${changed ? "data-changed" : ""}><span class="name">${label}</span><input type="text" class="num" data-num="${key}" value="${off || `${round(value)}${unit}`}" aria-label="${label}, as a number" ${off ? "disabled" : ""} spellcheck="false" autocomplete="off"><span class="acts">${lock}${back}</span><input type="range" aria-label="${label}" data-slide="${key}" ${off ? "disabled" : ""} min="${min}" max="${max}" step="${step}" value="${round(value)}" style="--share:${share.toFixed(1)}%"></div>`
}

/**
 * Makes `now` look like `html` by changing only what differs, so that focus, scrolling, pictures
 * and a held slider stay as they are.
 */
export function morph(now: Element | ShadowRoot, html: string, held: Element | null = null) {
  const template = document.createElement("template")
  template.innerHTML = html
  children(now, template.content, held)
}
function children(now: ParentNode, next: ParentNode, held: Element | null) {
  const olds = [...now.childNodes]
  const news = [...next.childNodes]
  news.forEach((want, at) => {
    const have = olds[at]
    if (!have) now.append(want)
    else if (have instanceof Element && want instanceof Element && have.nodeName === want.nodeName && have.getAttribute("data-key") === want.getAttribute("data-key")) {
      attributes(have, want, held)
      children(have, want, held)
    } else if (have.nodeType === 3 && want.nodeType === 3) {
      if (have.nodeValue !== want.nodeValue) have.nodeValue = want.nodeValue
    } else have.replaceWith(want)
  })
  for (const extra of olds.slice(news.length)) extra.remove()
}
function attributes(have: Element, want: Element, held: Element | null) {
  for (const { name } of [...have.attributes]) if (!want.hasAttribute(name)) have.removeAttribute(name)
  for (const { name, value } of [...want.attributes]) if (have.getAttribute(name) !== value) have.setAttribute(name, value)
  if (!(have instanceof HTMLInputElement) || have === held) return
  if (have.type !== "range" && (have.getRootNode() as ShadowRoot).activeElement === have) return
  const value = want.getAttribute("value") ?? (have.type === "range" ? "" : have.value)
  if (have.value !== value) have.value = value
}
