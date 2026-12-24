import assert from "node:assert/strict"
import { test } from "node:test"
import { shadcnDevtools } from "../src/vite.ts"

type Applies = (config: object, env: { command: "serve" | "build"; mode: string; isPreview?: boolean }) => boolean

test("only `vite dev` has the panel: not a build, a preview, or Vitest", () => {
  for (const { name, apply } of shadcnDevtools()) {
    const applies = apply as Applies
    assert.equal(applies({}, { command: "serve", mode: "development" }), true, name)
    assert.equal(applies({}, { command: "build", mode: "production" }), false, name)
    assert.equal(applies({}, { command: "serve", mode: "production", isPreview: true }), false, name)
    process.env.VITEST = "true"
    assert.equal(applies({}, { command: "serve", mode: "test" }), false, name)
    delete process.env.VITEST
  }
})
