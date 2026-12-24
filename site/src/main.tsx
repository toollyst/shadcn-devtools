import { createRoot } from "react-dom/client"
import "./index.css"
import { App } from "./app"
import { comeBack } from "./devtools/link"

// Open at first: the panel is what this page is about.
if (!localStorage.getItem("shadcn-devtools")) localStorage.setItem("shadcn-devtools", JSON.stringify({ open: true }))
/** No `await` outside of a function: the parts that come later wait for this file to be done. */
async function start() {
  await comeBack()
  // A command list brings its first option into view as it is drawn, and the whole page with it.
  const { scrollIntoView } = Element.prototype
  Element.prototype.scrollIntoView = () => {}
  createRoot(document.getElementById("root")!).render(<App />)
  setTimeout(() => {
    Element.prototype.scrollIntoView = scrollIntoView
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, 300)
  await import("../../src/client/index.ts")
}
void start()
