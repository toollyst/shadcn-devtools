import assert from "node:assert/strict"
import fs from "node:fs"
import http from "node:http"
import type { AddressInfo } from "node:net"
import os from "node:os"
import path from "node:path"
import { after, test } from "node:test"
import type { ApplyRequest } from "../src/protocol.ts"
import { Devtools } from "../src/server/devtools.ts"

const example = path.join(import.meta.dirname, "../examples/vite")
const made: string[] = []
after(() => made.forEach((dir) => fs.rmSync(dir, { recursive: true })))

/** A copy of the example app, with its files already asked for once, as a page would. */
function app() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "shadcn-devtools-test-"))
  made.push(root)
  fs.cpSync(path.join(example, "src"), path.join(root, "src"), { recursive: true })
  fs.copyFileSync(path.join(example, "components.json"), path.join(root, "components.json"))
  const devtools = new Devtools(root)
  const at = (file: string) => path.join(root, "src", file)
  const read = (file: string) => fs.readFileSync(at(file), "utf8")
  /** As the page asks for them: at first, and after each change of the files. */
  const load = () => ["components/ui/button.tsx", "index.css"].forEach((file) => devtools.transform(at(file), read(file)))
  load()
  const all = () =>
    Object.fromEntries(
      (fs.readdirSync(root, { recursive: true }) as string[])
        .filter((file) => !file.startsWith("node_modules") && fs.statSync(path.join(root, file)).isFile())
        .map((file) => [file, fs.readFileSync(path.join(root, file), "utf8")])
    )
  return { root, devtools, load, read, all, write: (file: string, text: string) => fs.writeFileSync(at(file), text) }
}

const look: ApplyRequest = {
  title: "test", style: "luma", menuColor: "inverted-translucent",
  light: { primary: "oklch(0.5 0.2 260)", radius: "0.875rem", spacing: "0.27rem" }, dark: { primary: "oklch(0.7 0.2 260)" },
  theme: { "font-sans": '"Lora", serif' }, fonts: ["Lora"], tracking: "0.01em",
  config: { baseColor: "stone", menuAccent: "bold" }, dry: false,
}

test("a trial run and a preview write nothing", async () => {
  const { devtools, all } = app()
  const before = all()
  const answer = await devtools.apply({ ...look, dry: true })
  assert.ok(answer.files.length > 40, `${answer.files.length} files`)
  await devtools.show({ style: "luma", menuColor: "inverted", shadows: true })
  assert.deepEqual(all(), before)
})

test("written, then taken back: every file is the very same", async () => {
  const { devtools, all, read, root } = app()
  const before = all()
  await devtools.apply(look)
  assert.match(read("index.css"), /--primary: oklch\(0\.5 0\.2 260\);/)
  assert.match(read("index.css"), /--spacing: 0\.27rem;/)
  const config = JSON.parse(fs.readFileSync(path.join(root, "components.json"), "utf8"))
  assert.equal(config.style, "base-luma")
  assert.equal(config.menuColor, "inverted-translucent")
  assert.notDeepEqual(all(), before)
  await devtools.undo()
  assert.deepEqual(all(), before)
})

test("twice written, twice taken back", async () => {
  const { devtools, all } = app()
  const before = all()
  await devtools.apply(look)
  const once = all()
  await devtools.apply({ ...look, style: "sera", menuColor: "default", light: { primary: "red" }, fonts: [], theme: {}, tracking: null })
  await devtools.undo()
  assert.deepEqual(all(), once)
  await devtools.undo()
  assert.deepEqual(all(), before)
})

test("what was edited after writing stays when it is taken back", async () => {
  const { devtools, read, write, all } = app()
  const before = all()
  await devtools.apply(look)
  const mark = (text: string) => text.replace("function Button(", "// mine\nfunction Button(")
  write("components/ui/button.tsx", mark(read("components/ui/button.tsx")).replace(/cva\(\s*"/, (head) => `${head}my-class `))
  write("index.css", read("index.css").replace("--primary: oklch(0.5 0.2 260);", "--primary: hotpink;") + "\n.mine { color: red; }\n")
  const answer = await devtools.undo()
  assert.deepEqual(answer.kept, [])

  const button = read("components/ui/button.tsx")
  assert.match(button, /\/\/ mine/)
  assert.match(button, /my-class/)
  const own = before["src/components/ui/button.tsx"]!
  assert.equal(button.replace("// mine\n", "").replace(/ ?my-class ?/, ""), own.replace(/ ?my-class ?/, ""))
  const css = read("index.css")
  assert.match(css, /--primary: hotpink;/)
  assert.match(css, /\.mine/)
  assert.doesNotMatch(css, /0\.27rem|Lora|letter-spacing/)
  assert.equal(css.match(/--radius: [^;]+/)![0], before["src/index.css"]!.match(/--radius: [^;]+/)![0])
})

test("an app of the time before styles gets the new style's name, and its own back", async () => {
  const { devtools, all, root } = app()
  const at = path.join(root, "components.json")
  fs.writeFileSync(at, fs.readFileSync(at, "utf8").replace('"base-vega"', '"new-york"'))
  const before = all()
  await devtools.apply(look)
  assert.equal(JSON.parse(fs.readFileSync(at, "utf8")).style, "base-luma")
  await devtools.undo()
  assert.deepEqual(all(), before)
})

test("a look by others is written with its rules and where they come from, and taken back whole", async () => {
  const { devtools, all, read, root } = app()
  const before = all()
  for (const style of ["ui95", "materialcn", "herocn"]) {
    const { files } = await devtools.apply({ ...look, style, menuColor: null, config: {} })
    assert.ok(files.length > 20, `${style}: ${files.length} files`)
    const css = read("index.css")
    assert.match(css, /\/\* \S+, https:\/\/github\.com\/\S+ \(MIT\) \*\//)
    assert.match(css, /\/\* End of /)
    // It is no style that shadcn knows.
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, "components.json"), "utf8")).style, "base-vega")
    await devtools.undo()
    assert.deepEqual(all(), before, style)

    // The same with something added below it since.
    await devtools.apply({ ...look, style, menuColor: null, config: {} })
    fs.appendFileSync(path.join(root, "src/index.css"), ".mine { color: red; }\n")
    assert.deepEqual((await devtools.undo()).kept, [])
    assert.equal(read("index.css"), `${before["src/index.css"]!.trimEnd()}\n.mine { color: red; }\n`)
    fs.writeFileSync(path.join(root, "src/index.css"), before["src/index.css"]!)
    assert.deepEqual(all(), before, style)
  }
})

test("of two browsers, the one that chose last has its look served", async () => {
  const { devtools } = app()
  const asked = (style: string, at: number) => devtools.show({ style, menuColor: null, shadows: false, at, look: { style } })
  await asked("luma", 200)
  await asked("sera", 100)
  assert.equal(devtools.state().preview.style, "luma")
  assert.deepEqual(devtools.state().chosen, { at: 200, look: { style: "luma" } })
  await asked("sera", 300)
  assert.equal(devtools.state().preview.style, "sera")
})

test("the classes of the styles come in once, when the panel is opened, and stay", async () => {
  const { devtools } = app()
  const asked: Array<{ components: boolean; css: boolean }> = []
  devtools.onChange = async (what) => void asked.push(what)
  await devtools.getWarm()
  await devtools.getWarm()
  await devtools.show({ style: "luma", menuColor: null, shadows: false })
  assert.deepEqual(asked, [{ components: false, css: true }, { components: true, css: false }])
})

const plain: ApplyRequest = { ...look, menuColor: null, light: {}, dark: {}, theme: {}, fonts: [], tracking: null, config: {} }
const blocks = (css: string) => css.match(/\/\* End of /g)?.length ?? 0

test("an app in a look by others says so, though components.json cannot", async () => {
  const { devtools, load } = app()
  assert.equal(devtools.state().app.style, "base-vega")
  await devtools.apply({ ...plain, style: "brut-ui" })
  load()
  assert.equal(devtools.state().app.style, "base-brut-ui")
  await devtools.undo()
  load()
  assert.equal(devtools.state().app.style, "base-vega")
})

test("one look after another leaves nothing of the one before in the stylesheet", async () => {
  const { devtools, all, read } = app()
  const before = all()
  await devtools.apply({ ...plain, style: "ui95", tracking: "0.01em" })
  const first = read("index.css")
  assert.equal(blocks(first), 1)

  await devtools.apply({ ...plain, style: "herocn", tracking: "0.02em" })
  assert.equal(blocks(read("index.css")), 1)
  assert.match(read("index.css"), /End of HeroCN/i)
  assert.deepEqual(read("index.css").match(/letter-spacing: 0\.\d+em/g), ["letter-spacing: 0.02em"])

  await devtools.apply({ ...plain, style: "luma" })
  assert.equal(blocks(read("index.css")), 0)

  await devtools.undo()
  await devtools.undo()
  assert.equal(read("index.css"), first)
  await devtools.undo()
  assert.deepEqual(all(), before)
})

test("a stylesheet with Windows line ends keeps them, and comes back the same", async () => {
  const { devtools, read, write } = app()
  const before = read("index.css").replaceAll("\n", "\r\n")
  write("index.css", before)
  await devtools.apply({ ...look, style: "brut-ui" })
  assert.notEqual(read("index.css"), before)
  assert.doesNotMatch(read("index.css"), /[^\r]\n/)
  await devtools.undo()
  assert.equal(read("index.css"), before)
})

test("what is no style is refused in plain words, and nothing is written", async () => {
  const { devtools, all } = app()
  const before = all()
  await assert.rejects(devtools.apply({ ...plain, style: "nope" }), /Not a style: nope/)
  await assert.rejects(devtools.apply({ ...plain, menuColor: "nope" as never }), /Not a menu color: nope/)
  assert.deepEqual(all(), before)
})

test("only pages of this computer are answered", async () => {
  const { devtools } = app()
  const server = http.createServer((request, response) => {
    devtools.handle(request, response).catch(() => response.writeHead(500).end())
  })
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done))
  const { port } = server.address() as AddressInfo
  const from = async (origin?: string) =>
    (await fetch(`http://127.0.0.1:${port}/__shadcn-devtools/`, { method: "OPTIONS", headers: origin ? { origin } : {} })).status
  assert.equal(await from(), 204)
  assert.equal(await from("http://localhost:3000"), 204)
  assert.equal(await from("http://app.localhost"), 204)
  assert.equal(await from("https://example.com"), 403)
  assert.equal(await from("https://localhost.example.com"), 403)
  // As a sandboxed frame says it.
  assert.equal(await from("null"), 403)
  server.closeAllConnections()
  server.close()
})
