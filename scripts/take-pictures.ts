/**
 * Takes the small pictures of each style that the panel shows, from examples/vite/specimen.html
 * as the tool itself dresses it. For us, by hand, after the styles changed:
 *
 *   pnpm dev                                  # and in another terminal
 *   CHROME=<path of a Chrome> node scripts/take-pictures.ts
 */
import { spawn } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"

const root = path.join(import.meta.dirname, "..")
const out = path.join(root, "data/pictures")
const app = process.argv[2] ?? "http://localhost:5310"
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
const { styles } = JSON.parse(fs.readFileSync(path.join(root, "data/components.json"), "utf8")) as { styles: string[] }

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "shadcn-devtools-pictures-"))
const browser = spawn(chrome, ["--headless", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--hide-scrollbars", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] })
const line = await new Promise<string>((done) => {
  let said = ""
  browser.stderr.on("data", (part) => {
    said += part
    const found = said.match(/ws:\/\/\S+/)
    if (found) done(found[0])
  })
})
const pages = (await (await fetch(`http://127.0.0.1:${new URL(line).port}/json/list`)).json()) as Array<{ type: string; webSocketDebuggerUrl: string }>
const socket = new WebSocket(pages.find((page) => page.type === "page")!.webSocketDebuggerUrl)
await new Promise((done) => (socket.onopen = done))
const waiting = new Map<number, (answer: any) => void>()
let last = 0
socket.onmessage = (event) => {
  const answer = JSON.parse(event.data)
  waiting.get(answer.id)?.(answer.result)
}
const send = (method: string, params: object = {}) =>
  new Promise<any>((done) => {
    waiting.set(++last, done)
    socket.send(JSON.stringify({ id: last, method, params }))
  })
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))
/** A page that is loaded anew in the middle of it never answers. */
const run = async (expression: string): Promise<any> =>
  ((await Promise.race([send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }), pause(3000)])) as any)?.result?.value

const [width, height] = [216, 48]
await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 2, mobile: false })
fs.mkdirSync(out, { recursive: true })
await send("Page.enable")
// The panel is dark, so each is taken in the dark, and with no ground of its own.
await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } })
const mode = "dark"
for (const style of styles) {
  // Said from a page without the tool, which would write down what it is told itself.
  await send("Page.navigate", { url: `${app}/__shadcn-devtools/client.js` })
  await pause(200)
  await run(`(async () => {
    await fetch("/__shadcn-devtools/preview", { method: "POST", headers: { "content-type": "application/json", "x-shadcn-devtools": "1" }, body: JSON.stringify({ style: "${style}", menuColor: null, shadows: false, look: { style: "${style}" } }) })
    localStorage.setItem("theme", "${mode}")
    localStorage.setItem("shadcn-devtools", JSON.stringify({ mode: "${mode}" }))
    sessionStorage.clear()
  })()`)
  await send("Page.navigate", { url: `${app}/specimen.html` })
  // Until the stylesheet has come too: the switch has its size, and nothing changes any more.
  let [before, still] = ["", 0]
  for (let turn = 0; turn < 40 && still < 4; turn++) {
    await pause(150)
    const now = await run(`(() => {
      const all = [...document.querySelectorAll("#specimen *")].map((one) => [one.className, one.offsetWidth, one.offsetHeight, getComputedStyle(one).borderColor])
      return document.querySelector("#specimen [data-slot=switch]")?.offsetWidth > 20 ? JSON.stringify(all) : ""
    })()`)
    still = now && now === before ? still + 1 : 0
    before = now
  }
  if (still < 4) console.log(`${style} ${mode} did not come to rest`)
  await run(`document.fonts.ready.then(() => { document.querySelector("#shadcn-devtools").style.display = "none"; for (const one of [document.documentElement, document.body]) one.style.background = "none" })`)
  await pause(150)
  const { data } = await send("Page.captureScreenshot", { format: "webp", quality: 82 })
  fs.writeFileSync(path.join(out, `${style}.webp`), Buffer.from(data, "base64"))
}
await run(`localStorage.clear(); fetch("/__shadcn-devtools/preview", { method: "POST", headers: { "content-type": "application/json", "x-shadcn-devtools": "1" }, body: JSON.stringify({ style: null, menuColor: null, shadows: false }) })`)
socket.close()
browser.kill()
await pause(300)
fs.rmSync(profile, { recursive: true, force: true })
console.log(`${styles.length} pictures in data/pictures`)
process.exit()
