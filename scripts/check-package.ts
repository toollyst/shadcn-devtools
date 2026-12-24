/**
 * Installs the package as npm would give it out into copies of the examples, outside of this
 * repository, and uses it there: what works in the workspace may still lack a file or a type.
 *
 *   pnpm check:package                                    both examples
 *   pnpm check:package next                               one of them
 *   pnpm check:package vite vite@6 @vitejs/plugin-react@4 the same with other versions
 */
import assert from "node:assert/strict"
import { execFile, spawn } from "node:child_process"
import fs from "node:fs"
import net from "node:net"
import os from "node:os"
import path from "node:path"
import { promisify } from "node:util"

const root = path.join(import.meta.dirname, "..")
const { name } = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"))
const PATH = "/__shadcn-devtools/"

const APPS = {
  // With Vite the browser asks for each file of the app, so here that is done for it.
  vite: { dev: ["vite", "--strictPort", "--port"], asks: ["/src/index.css", "/src/components/ui/button.tsx"], built: ["dist"] },
  next: { dev: ["next", "dev", "--port"], asks: [], built: [".next/static", ".next/server/app"] },
}
type App = keyof typeof APPS

const [chosen, ...versions] = process.argv.slice(2)
if (chosen && !(chosen in APPS)) throw new Error(`Not an example: ${chosen}. There are: ${Object.keys(APPS).join(", ")}`)

const env = { ...process.env, NEXT_TELEMETRY_DISABLED: "1", NODE_ENV: undefined }
const execute = promisify(execFile)
async function run(cwd: string, command: string, ...args: string[]) {
  try {
    return (await execute(command, args, { cwd, env, maxBuffer: 1 << 26 })).stdout
  } catch (error) {
    const { stdout, stderr } = error as { stdout: string; stderr: string }
    throw new Error(`${command} ${args.join(" ")} failed:\n${stdout}\n${stderr}`)
  }
}

const freePort = () =>
  new Promise<number>((done) => {
    const server = net.createServer().listen(0, () => {
      const { port } = server.address() as net.AddressInfo
      server.close(() => done(port))
    })
  })

/** The page once the dev server gives it out. */
async function page(address: string, stopped: () => boolean) {
  for (const until = Date.now() + 90_000; Date.now() < until && !stopped(); await new Promise((done) => setTimeout(done, 300))) {
    const response = await fetch(address, { headers: { accept: "text/html" } }).catch(() => null)
    if (response?.ok) return response.text()
  }
  throw new Error("The dev server gave no page")
}

async function check(app: App, tarball: string, dir: string) {
  const say = (text: string) => console.log(`${app}: ${text}`)
  const from = path.join(root, "examples", app)
  fs.cpSync(from, dir, { recursive: true, filter: (file) => !/^(node_modules|dist|\.next|.*\.tsbuildinfo)$/.test(path.basename(file)) })
  const manifest = path.join(dir, "package.json")
  const json = JSON.parse(fs.readFileSync(manifest, "utf8"))
  for (const kind of ["dependencies", "devDependencies"]) if (json[kind]?.[name]) json[kind][name] = `file:${tarball}`
  fs.writeFileSync(manifest, JSON.stringify(json, null, 2))
  await run(dir, "npm", "install", "--no-audit", "--no-fund", "--loglevel=error", ...versions)
  const version = JSON.parse(fs.readFileSync(path.join(dir, "node_modules", app, "package.json"), "utf8")).version
  say(`installed, with ${app} ${version}`)

  const port = await freePort()
  const address = `http://localhost:${port}`
  const [bin, ...args] = APPS[app].dev
  let said = ""
  let stopped = false
  // In a group of its own, so that what it starts itself ends with it.
  const server = spawn(path.join(dir, "node_modules/.bin", bin!), [...args, String(port)], { cwd: dir, env, detached: true })
  for (const stream of [server.stdout, server.stderr]) stream.on("data", (text) => (said += text))
  server.on("exit", () => (stopped = true))
  try {
    const html = await page(address, () => stopped)
    assert.ok(html.includes(`${PATH}client.js`), "the page does not ask for the panel")
    const client = await fetch(`${address}${PATH}client.js`)
    assert.equal(client.status, 200, "the panel is not given out")
    assert.match(client.headers.get("content-type") ?? "", /javascript/)
    for (const file of APPS[app].asks) assert.equal((await fetch(address + file)).status, 200, `${file} is not given out`)
    const plan = await fetch(`${address}${PATH}apply`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-shadcn-devtools": "1" },
      body: JSON.stringify({ title: "check", style: "luma", menuColor: null, light: {}, dark: {}, theme: {}, fonts: [], tracking: null, config: {}, dry: true }),
    })
    const { files, error } = await plan.json()
    assert.equal(error, undefined)
    assert.ok(files.length > 5, `only ${files.length} files would change`)
    say(`the panel is on the page, and would write a style to ${files.length} files`)
  } catch (error) {
    throw new Error(`${app} dev: ${(error as Error).message}\n${said}`)
  } finally {
    if (!stopped) process.kill(-server.pid!, "SIGKILL")
  }

  // This also checks the types, those of the package among them.
  await run(dir, "npm", "run", "build")
  for (const folder of APPS[app].built) {
    for (const file of fs.readdirSync(path.join(dir, folder), { recursive: true }) as string[]) {
      const at = path.join(dir, folder, file)
      if (/\.(js|css|html|rsc)$/.test(file) && fs.statSync(at).isFile())
        assert.ok(!fs.readFileSync(at, "utf8").includes("shadcn-devtools"), `the production build has something of ours: ${file}`)
    }
  }
  say("nothing of it is in the production build")
}

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "shadcn-devtools-package-"))
try {
  // Built anew by the `prepack` script.
  const [packed] = JSON.parse((await run(root, "npm", "pack", "--json", "--pack-destination", temporary)).replace(/^[^[]*/, ""))
  console.log(`${packed.filename}: ${packed.entryCount} files, ${(packed.size / 1e6).toFixed(1)} MB (${(packed.unpackedSize / 1e6).toFixed(1)} MB unpacked)`)
  const apps = chosen ? [chosen as App] : (Object.keys(APPS) as App[])
  const results = await Promise.allSettled(apps.map((app) => check(app, path.join(temporary, packed.filename), path.join(temporary, app))))
  for (const result of results) {
    if (result.status === "fulfilled") continue
    console.error(result.reason)
    process.exitCode = 1
  }
} finally {
  fs.rmSync(temporary, { recursive: true, force: true })
}
