import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cards } from "@/gallery/cards"
import { Columns } from "@/gallery/columns"
import { components } from "@/gallery/components"
import { elements } from "@/gallery/elements"
import { heights } from "@/gallery/heights"

const REPO = import.meta.env.VITE_REPO as string | undefined

/** One example that fails leaves the others standing. */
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

function Tile({ name, title, children }: { name: string; title: string; children: ReactNode }) {
  return (
    <section id={name} aria-label={title} className="scroll-mt-20 overflow-clip rounded-xl border p-5">
      <h3 className="mb-4 text-sm font-medium">{title}</h3>
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </section>
  )
}

/** Draws what is inside once it comes near, and then keeps it. */
function Near({ height, className, children }: { height: number; className?: string; children: ReactNode }) {
  const [near, setNear] = useState(false)
  const place = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const watch = new IntersectionObserver(
      // Several may come at once, the first of them from before a jump down the page.
      (entries) => entries.some((entry) => entry.isIntersecting) && (setNear(true), watch.disconnect()),
      { rootMargin: "1200px" }
    )
    watch.observe(place.current!)
    return () => watch.disconnect()
  }, [])
  const waiting = <Skeleton className="w-full" style={{ height }} />
  return <div ref={place} className={className}>{near ? <Suspense fallback={waiting}>{children}</Suspense> : waiting}</div>
}

/** What a tile has around its example. */
const TOP = 78

function Part({ id, title, count, children }: { id: string; title: string; count: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-14 pt-14">
      <div className="mb-6 flex items-baseline gap-3">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">{title}</h2>
        <span className="text-sm text-foreground/65">{count}</span>
      </div>
      {children}
    </section>
  )
}

export function App() {
  return (
    <TooltipProvider>
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-[1800px] items-center gap-1 px-6">
          <a href="#top" className="mr-4 text-sm font-semibold">
            shadcn-devtools
          </a>
          <Button variant="ghost" size="sm" asChild><a href="#cards">Cards</a></Button>
          <Button variant="ghost" size="sm" asChild><a href="#components">Components</a></Button>
          <Button variant="ghost" size="sm" asChild><a href="#elements">AI Elements</a></Button>
          {REPO && <Button variant="outline" size="sm" className="ml-auto" asChild><a href={REPO}>GitHub</a></Button>}
        </div>
      </header>
      <main id="top" className="mx-auto max-w-[1800px] scroll-mt-14 px-6 pb-24">
        <div className="max-w-2xl pt-16">
          <h1 className="font-heading text-4xl font-semibold tracking-tight text-balance">Every shadcn/ui component, in any look</h1>
          <p className="mt-4 text-foreground/65 text-pretty">
            Pick a template in the panel at the corner, then its colors, fonts, radius or icons. The whole page follows. In your project the same panel sits on your own running app.
          </p>
        </div>
        <section id="cards" className="scroll-mt-14 pt-10">
          <Columns heights={heights.cards}>{cards.map((Card, at) => <div key={at} className="*:w-full *:max-w-none"><Safe name={`card ${at}`}><Card /></Safe></div>)}</Columns>
        </section>
        <Part id="components" title="Components" count={`${components.length} of shadcn/ui`}>
          <Columns heights={heights.components}>
            {components.map(({ name, title, parts }) => (
              <Tile key={name} name={name} title={title}>
                {parts.map((Example, at) => <Safe key={at} name={name}><Example /></Safe>)}
              </Tile>
            ))}
          </Columns>
        </Part>
        <Part id="elements" title="AI Elements" count={`${elements.reduce((sum, { also = [] }) => sum + 1 + also.length, 0)} by Vercel`}>
          <Columns heights={heights.elements}>
            {elements.map(({ name, title, also = [], part: Example }, at) => (
              <Tile key={name} name={name} title={[title, ...also].join(", ")}>
                <Safe name={name}><Near height={heights.elements[at]! - TOP} className={name === "ai-canvas" ? "h-96" : undefined}><Example /></Near></Safe>
              </Tile>
            ))}
          </Columns>
        </Part>
      </main>
      <Toaster />
    </TooltipProvider>
  )
}
