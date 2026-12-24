import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { detect, restyle, type StyleData } from "../src/core/restyle.ts"

const root = path.join(import.meta.dirname, "..")
const data: StyleData = JSON.parse(fs.readFileSync(path.join(root, "data/components.json"), "utf8"))
const ui = path.join(root, "examples/vite/src/components/ui")
const files = fs.readdirSync(ui).map((file) => ({
  name: file.replace(/\.tsx$/, ""),
  code: fs.readFileSync(path.join(ui, file), "utf8"),
}))
// The example changes its badge by hand; the last test is about such changes.
const known = files.filter((file) => data.bases.base![file.name] && file.name !== "badge")
const vega = { base: "base", style: "vega" }

test("finds the style a component was installed in", () => {
  for (const { name, code } of known) {
    const found = detect(code, name, data)
    assert.equal(found.score, 1, `${name}: ${JSON.stringify(found)}`)
  }
  assert.deepEqual(detect(files.find((f) => f.name === "button")!.code, "button", data), { ...vega, score: 1 })
})

test("going to any style and back gives the very same file", () => {
  for (const { name, code } of known) {
    for (const style of data.styles) {
      const there = restyle(code, name, vega, { style }, data)!.code
      const back = restyle(there, name, { base: "base", style }, vega, data)!.code
      assert.equal(back.replace(/\s+/g, " "), code.replace(/\s+/g, " "), `${name} ${style}`)
    }
  }
})

test("keeps what the person changed, there and back, even when changed after applying", () => {
  const button = files.find((f) => f.name === "button")!.code
  const mine = button.replace("h-9 gap-1.5 px-2.5 in-data", "h-12 gap-1.5 px-2.5 in-data").replace("rounded-md border", "uppercase rounded-md border")
  assert.notEqual(mine, button)
  const luma = restyle(mine, "button", vega, { style: "luma" }, data)!
  assert.match(luma.code, /\bh-12\b/)
  assert.match(luma.code, /uppercase/)
  assert.match(luma.code, /rounded-4xl/)
  assert.ok(luma.edited >= 2)

  const applied = restyle(button, "button", vega, { style: "luma" }, data)!.code
  const later = applied.replace("rounded-4xl border", "tracking-wide rounded-4xl border") + "\nexport const added = 1\n"
  const undone = restyle(later, "button", { base: "base", style: "luma" }, vega, data)!.code
  assert.match(undone, /tracking-wide/)
  assert.match(undone, /rounded-md border/)
  assert.doesNotMatch(undone, /rounded-4xl/)
  assert.match(undone, /added = 1/)
})
