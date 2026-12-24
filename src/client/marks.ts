/**
 * A mark for each template. Those of shadcn have the shapes of its own, from
 * apps/v4/registry/styles.tsx (MIT), and a color each to be told apart by. New York, which has none there, and the looks by others are drawn after their button.
 */
const MARKS: Record<string, string> = {
  vega: '<path d="M2.5 12C2.5 7.52 2.5 5.28 3.89 3.89C5.28 2.5 7.52 2.5 12 2.5C16.48 2.5 18.72 2.5 20.11 3.89C21.5 5.28 21.5 7.52 21.5 12C21.5 16.48 21.5 18.72 20.11 20.11C18.72 21.5 16.48 21.5 12 21.5C7.52 21.5 5.28 21.5 3.89 20.11C2.5 18.72 2.5 16.48 2.5 12Z" fill="#38bdf8"/>',
  nova: '<path d="M2 12C2 9.2 2 7.8 2.54 6.73C3.02 5.79 3.79 5.02 4.73 4.54C5.8 4 7.2 4 10 4H14C16.8 4 18.2 4 19.27 4.54C20.21 5.02 20.98 5.79 21.45 6.73C22 7.8 22 9.2 22 12C22 14.8 22 16.2 21.45 17.27C20.98 18.21 20.21 18.98 19.27 19.45C18.2 20 16.8 20 14 20H10C7.2 20 5.8 20 4.73 19.45C3.79 18.98 3.02 18.21 2.54 17.27C2 16.2 2 14.8 2 12Z" fill="#a78bfa"/>',
  maia: '<circle cx="12" cy="12" r="10" fill="#34d399"/>',
  lyra: '<path d="M7.84 3.8C9.87 2.6 10.89 2 12 2C13.11 2 14.13 2.6 16.16 3.8L16.84 4.21C18.87 5.41 19.89 6.01 20.44 7C21 7.99 21 9.19 21 11.59V12.41C21 14.81 21 16.01 20.44 17C19.89 17.99 18.87 18.59 16.84 19.79L16.16 20.2C14.13 21.4 13.11 22 12 22C10.89 22 9.87 21.4 7.84 20.2L7.16 19.79C5.13 18.59 4.11 17.99 3.56 17C3 16.01 3 14.81 3 12.41V11.59C3 9.19 3 7.99 3.56 7C4.11 6.01 5.13 5.41 7.16 4.21L7.84 3.8Z" fill="#fbbf24"/>',
  mira: '<path d="M5.92 5.92C8.16 3.68 9.28 2.56 10.59 2.2C11.51 1.93 12.49 1.93 13.41 2.2C14.72 2.56 15.84 3.68 18.08 5.92C20.32 8.16 21.44 9.28 21.8 10.59C22.07 11.51 22.07 12.49 21.8 13.41C21.44 14.72 20.32 15.84 18.08 18.08C15.84 20.32 14.72 21.44 13.41 21.8C12.49 22.07 11.51 22.07 10.59 21.8C9.28 21.44 8.16 20.32 5.92 18.08C3.68 15.84 2.56 14.72 2.2 13.41C1.93 12.49 1.93 11.51 2.2 10.59C2.56 9.28 3.68 8.16 5.92 5.92Z" fill="#f472b6"/>',
  luma: '<path d="M2 12C2 8.13 5.13 5 9 5H15C18.87 5 22 8.13 22 12C22 15.87 18.87 19 15 19H9C5.13 19 2 15.87 2 12Z" fill="#60a5fa"/>',
  sera: '<rect x="3" y="3" width="18" height="18" fill="#fb923c"/>',
  rhea: '<path d="M3 12C3 9.79 4.79 8 7 8H17C19.21 8 21 9.79 21 12C21 14.21 19.21 16 17 16H7C4.79 16 3 14.21 3 12Z" fill="#a3e635"/>',
  "new-york": '<rect x="3" y="2" width="18" height="16" rx="3" fill="#94a3b8"/><path d="M6 22h12" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>',
  // By others: in the color, corners and lines that they have.
  blode: '<rect x="3" y="3" width="18" height="18" rx="6" fill="#e5e5e5"/>',
  "brut-ui": '<path d="M7 7h16v16H7z" fill="#000"/><rect x="2" y="2" width="17" height="17" rx="2" fill="#f5bc00" stroke="#000" stroke-width="1.5"/>',
  glasscn: '<rect x="3" y="3" width="18" height="18" rx="6" fill="#ffffff30" stroke="#ffffffb0" stroke-width="1.5"/>',
  herocn: '<circle cx="12" cy="12" r="9.5" fill="#0485f7"/>',
  materialcn: '<rect x="2.5" y="2.5" width="19" height="19" rx="7" fill="#d0bcff"/><circle cx="12" cy="12" r="4" fill="#381e72"/>',
  "neobrutal-ui": '<path d="M7 7h16v16H7z" fill="#000"/><rect x="2" y="2" width="17" height="17" fill="#e2e8f0" stroke="#000" stroke-width="2"/>',
  sortui: '<rect x="3" y="3" width="18" height="18" rx="7" fill="#615fff"/>',
  ui95: '<path d="M3 3h18v18H3z" fill="#10120a"/><path d="M4 21V4h17" stroke="#d3dba6" stroke-width="2.5"/><path d="M20 3v17H3" stroke="#7d8560" stroke-width="2.5"/>',
  uiable: '<rect x="3" y="3" width="18" height="18" rx="4" fill="#fb2c36"/>',
  vectorstudio: '<rect x="3" y="3" width="18" height="18" rx="6" fill="#ff5500"/>',
}
export const mark = (style: string) =>
  MARKS[style] ? `<svg class="mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">${MARKS[style]}</svg>` : ""
