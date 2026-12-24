/** The app around what is shown: a sidebar, a bar above and a search, all of shadcn/ui. */
import { useEffect, useRef, useState, type ReactNode } from "react"
import { SiGithub } from "@icons-pack/react-simple-icons"
import { ChevronRightIcon, MoonIcon, PaletteIcon, SearchIcon, SunIcon } from "lucide-react"
import { Breadcrumb, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Kbd } from "@/components/ui/kbd"
import { Separator } from "@/components/ui/separator"
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarMenuSub,
  SidebarMenuSubButton, SidebarMenuSubItem, SidebarProvider, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar"
import { entryOf, menu, type Entry, type Place } from "@/gallery/places"

const REPO = import.meta.env.VITE_REPO as string | undefined
const SEARCH_KEYS = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"

/** Kept for the next visit. `index.html` reads it, before anything is drawn. */
function turnMode() {
  const dark = document.documentElement.classList.toggle("dark")
  localStorage.setItem("shadcn-devtools-site-mode", dark ? "dark" : "light")
}

function EntryItem({ entry, chosen, open, onOpen }: { entry: Entry; chosen: Place; open: boolean; onOpen: (open: boolean) => void }) {
  const { state, setOpen } = useSidebar()
  const { title, icon: Icon, places } = entry
  const inIt = places.includes(chosen)
  if (places.length === 1) {
    const [place] = places as [Place]
    return (
      <SidebarMenuItem>
        <SidebarMenuButton tooltip={title} isActive={inIt} asChild>
          <a href={`#${place.id}`} onPointerEnter={() => void place.load?.()}><Icon /><span>{title}</span></a>
        </SidebarMenuButton>
      </SidebarMenuItem>
    )
  }
  const folded = state === "collapsed"
  return (
    <Collapsible open={open} onOpenChange={(next) => (folded ? (setOpen(true), onOpen(true)) : onOpen(next))} className="group/entry" asChild>
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={title} isActive={inIt && (folded || !open)}>
            <Icon /><span>{title}</span>
            <ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-open/entry:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {places.map((place) => (
              <SidebarMenuSubItem key={place.id}>
                <SidebarMenuSubButton isActive={place === chosen} asChild>
                  <a href={`#${place.id}`} onPointerEnter={() => void place.load?.()}><span>{place.title}</span></a>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  )
}

function AppSidebar({ chosen }: { chosen: Place }) {
  // One at a time, so that the whole menu stays in sight.
  const [open, setOpen] = useState<Entry | null>(null)
  const content = useRef<HTMLDivElement>(null)
  // On a phone the menu lies over the page: it goes once something was chosen in it.
  const { setOpenMobile } = useSidebar()
  const leave = ({ target }: { target: EventTarget }) => {
    if ((target as Element).closest("a")) setOpenMobile(false)
  }
  useEffect(() => setOpen(entryOf(chosen)), [chosen])
  // What was chosen in the search or came with the address may be far down in the menu.
  useEffect(() => {
    if (open === entryOf(chosen)) content.current?.querySelector(`[href="#${chosen.id}"]`)?.scrollIntoView({ block: "nearest" })
  }, [chosen, open])
  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader onClick={leave}>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="#dashboard">
                <span className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground"><PaletteIcon /></span>
                <span className="grid flex-1 text-left leading-tight">
                  <span className="truncate text-sm font-medium">shadcn-devtools</span>
                  <span className="truncate text-xs">Every component</span>
                </span>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent ref={content} className="gap-0" onClick={leave}>
        {menu.map(({ title, entries }) => (
          <SidebarGroup key={title}>
            <SidebarGroupLabel>{title}</SidebarGroupLabel>
            <SidebarMenu>
              {entries.map((entry) => (
                <EntryItem key={entry.title} entry={entry} chosen={chosen} open={open === entry} onOpen={(next) => setOpen(next ? entry : null)} />
              ))}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  )
}

function Search() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const keys = (event: KeyboardEvent) => {
      if (event.key !== "k" || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      setOpen((open) => !open)
    }
    window.addEventListener("keydown", keys)
    return () => window.removeEventListener("keydown", keys)
  }, [])
  return (
    <>
      <Button variant="outline" size="sm" className="justify-start gap-2 font-normal text-foreground/65 md:w-44" aria-label="Search" onClick={() => setOpen(true)}>
        <SearchIcon /> <span className="max-md:hidden">Search</span> <Kbd className="ml-auto max-md:hidden">{SEARCH_KEYS}</Kbd>
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Search" description="Go to a component">
        {/* By the letters as typed: "term" is Terminal, and not every word with these four somewhere. */}
        <Command filter={(_, typed, names) => (names?.some((name) => name.toLowerCase().includes(typed.trim().toLowerCase())) ? 1 : 0)}>
          <CommandInput placeholder="Go to a component" />
          <CommandList>
            <CommandEmpty>No component found</CommandEmpty>
            {menu.map(({ title, entries }) => (
              <CommandGroup key={title} heading={title}>
                {entries.flatMap(({ icon: Icon, places }) =>
                  places.map((place) => (
                    <CommandItem key={place.id} value={place.id} keywords={[place.title, ...(place.also ?? [])]} onSelect={() => ((location.hash = place.id), setOpen(false))}>
                      <Icon /> {place.title}
                    </CommandItem>
                  ))
                )}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}

export function Shell({ chosen, children }: { chosen: Place; children: ReactNode }) {
  const entry = entryOf(chosen)
  return (
    <SidebarProvider className="h-svh" style={{ "--sidebar-width": "14rem" } as React.CSSProperties}>
      <AppSidebar chosen={chosen} />
      <SidebarInset className="min-w-0 overflow-hidden">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4! self-center!" />
          <Breadcrumb className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
              {entry.places.length > 1 && (<><BreadcrumbItem className="max-md:hidden">{entry.title}</BreadcrumbItem><BreadcrumbSeparator className="max-md:hidden" /></>)}
              <BreadcrumbItem className="min-w-0"><BreadcrumbPage className="truncate">{chosen.title}</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <Search />
            <Button variant="ghost" size="icon-sm" aria-label="Switch between light and dark" onClick={turnMode}>
              <SunIcon className="dark:hidden" /><MoonIcon className="hidden dark:block" />
            </Button>
            {REPO && <Button variant="ghost" size="icon-sm" asChild><a href={REPO} aria-label="shadcn-devtools on GitHub"><SiGithub /></a></Button>}
          </div>
        </header>
        <div className="min-h-0 flex-1">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
