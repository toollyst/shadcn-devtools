import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { wrapIcons, type IconNames } from "../src/core/icons.ts"

const names: IconNames = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "../data/icons/names.json"), "utf8"))
const wrap = (code: string, file = "a.tsx") => wrapIcons(code, file, names, "/run.mjs")?.code

test("wraps icons under any of their names, and leaves types alone", () => {
  const code = wrap(`"use client"\nimport { XIcon, Home as Start, type LucideIcon, LucideProps } from "lucide-react"\nexport const a = <XIcon />\n`)!
  assert.ok(code.startsWith('"use client"\n'))
  assert.match(code, /const XIcon = __sdt_icon\("lucide", "X", __sdt_XIcon\)/)
  assert.match(code, /const Start = __sdt_icon\("lucide", "House", __sdt_Start\)/)
  assert.match(code, /type LucideIcon, LucideProps \}/)
  assert.equal(code.split("\n").length, 4)
})
test("knows the other libraries by Lucide's names", () => {
  assert.match(wrap(`import { IconSettings } from "@tabler/icons-react"`, "a.ts")!, /"tabler", "[A-Z]\w+", __sdt_IconSettings/)
  const huge = wrap(`import { HugeiconsIcon } from "@hugeicons/react"\nimport { FileIcon } from "@hugeicons/core-free-icons"`)!
  assert.match(huge, /const HugeiconsIcon = __sdt_hugeicon\(__sdt_HugeiconsIcon\)/)
  assert.match(huge, /const FileIcon = __sdt_drawing\("\w+", __sdt_FileIcon\)/)
})
test("touches nothing without icons", () => {
  assert.equal(wrap(`import { x } from "y"`), undefined)
  assert.equal(wrap(`import type { LucideIcon } from "lucide-react"`), undefined)
})
