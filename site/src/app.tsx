import { Component, Suspense, useDeferredValue, useEffect, useSyncExternalStore, type ReactNode } from "react"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { places, type Place } from "@/gallery/places"
import { cn } from "@/lib/utils"
import { Shell } from "./shell"

const HOME = "shadcn-devtools"

/** What is looked at, by the end of the address, so that it can be sent to others. */
const usePlace = () => {
  const id = useSyncExternalStore(
    (changed) => (window.addEventListener("hashchange", changed), () => window.removeEventListener("hashchange", changed)),
    () => location.hash.slice(1)
  )
  return places.find((place) => place.id === id) ?? places[0]!
}

/** Examples wider than a phone: these scroll or wrap by themselves there, and not the whole page. */
const WIDE: Record<string, string> = {
  "navigation-menu": "max-md:[&_[data-slot=navigation-menu-list]]:flex-wrap",
  "ai-environment-variables": "max-md:*:overflow-x-auto",
  "ai-test-results": "max-md:*:overflow-x-auto",
}

/** One example that fails leaves the rest standing. */
class Safe extends Component<{ name: string; children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: Error) {
    console.error(`${this.props.name}: ${error.message}`)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

function View({ id, title, also, parts, whole }: Place) {
  const shown = parts.map((Part, at) => <Safe key={at} name={id}><Part /></Safe>)
  if (whole) return <div className={cn("h-full", id === "chat" && "xl:pr-[364px]")}>{shown}</div>
  return (
    // From a certain width the panel has a place of its own beside what it changes.
    <div className="h-full overflow-y-auto p-4 pb-20 md:p-8 xl:pr-[388px]">
      <h1 className="font-heading text-2xl font-semibold tracking-tight">{title}</h1>
      {also && <p className="mt-1 text-sm text-foreground/65">With {also.join(", ")}</p>}
      <div className={cn("mt-8 flex max-w-3xl flex-col gap-10 [&>button]:self-start [&>img]:self-start", id === "ai-canvas" && "h-[60svh]", WIDE[id])}>{shown}</div>
    </div>
  )
}

export function App() {
  const chosen = usePlace()
  // The menu answers at once, also when what was chosen takes a moment.
  const place = useDeferredValue(chosen)
  useEffect(() => {
    document.title = chosen === places[0] ? HOME : `${chosen.title} · ${HOME}`
  }, [chosen])
  return (
    <TooltipProvider>
      <Shell chosen={chosen}>
        <Suspense><View key={place.id} {...place} /></Suspense>
      </Shell>
      <Toaster />
    </TooltipProvider>
  )
}
