import { createRoot } from "react-dom/client"
import "./index.css"
import { App } from "./app"
import { comeBack } from "./devtools/link"

// Open at first: the panel is what this page is about. On a phone it would cover all there is to see.
if (innerWidth >= 768 && !localStorage.getItem("shadcn-devtools")) localStorage.setItem("shadcn-devtools", JSON.stringify({ open: true }))
/** No `await` outside of a function: the parts that come later wait for this file to be done. */
async function start() {
  await comeBack()
  createRoot(document.getElementById("root")!).render(<App />)
  await import("../../src/client/index.ts")
}
void start()
