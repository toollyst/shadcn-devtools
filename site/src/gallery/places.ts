/** Everything there is to look at, as the menu of the app at the side has it. */
import { lazy, type ComponentType } from "react"
import {
  AudioLinesIcon, BellIcon, BrainCircuitIcon, ChartColumnIcon, CodeXmlIcon, CompassIcon, LayersIcon, LayoutDashboardIcon, MessageSquareIcon, MessagesSquareIcon,
  MousePointerClickIcon, PanelsTopLeftIcon, SparklesIcon, TextCursorInputIcon, WorkflowIcon, type LucideIcon,
} from "lucide-react"
import { components } from "./components"
import { elements } from "./elements"
import { Wall } from "./wall"

export type Place = {
  id: string
  title: string
  /** Under the title, where one example shows several components. */
  also?: string[]
  parts: ComponentType[]
  /** Takes the whole view, without a title or room around it. */
  whole?: boolean
  /** Fetches what comes only when it is asked for. */
  load?: () => unknown
}
export type Entry = { title: string; icon: LucideIcon; places: Place[] }

const all = new Map<string, Place>()
for (const { name, title, parts, load } of components) all.set(name, { id: name, title, parts, load })
for (const { name, title, also, load } of elements) all.set(name, { id: name, title, also, load, parts: [lazy(load)] })
const left = new Set(all.keys())
const entry = (title: string, icon: LucideIcon, names: string): Entry => ({
  title,
  icon,
  places: names.split(" ").map((name) => {
    if (!left.delete(name)) throw new Error(`${name} is not there, or twice in the menu`)
    return all.get(name)!
  }),
})
const ai = (title: string, icon: LucideIcon, names: string) => entry(title, icon, names.replace(/\S+/g, "ai-$&"))

const chat = () => import("@/examples/ai/chatbot")
/** An entry with one place goes there; one with more unfolds. */
export const menu: Array<{ title: string; entries: Entry[] }> = [
  {
    title: "App",
    entries: [
      { title: "Dashboard", icon: LayoutDashboardIcon, places: [{ id: "dashboard", title: "Dashboard", parts: [Wall], whole: true }] },
      { title: "Chat", icon: MessageSquareIcon, places: [{ id: "chat", title: "Chat", parts: [lazy(chat)], whole: true, load: chat }] },
    ],
  },
  {
    title: "Components",
    entries: [
      entry("Actions", MousePointerClickIcon, "button button-group toggle toggle-group dropdown-menu context-menu"),
      entry("Forms", TextCursorInputIcon, "calendar checkbox combobox field input input-group input-otp label native-select questionnaire radio-group select slider switch textarea"),
      entry("Navigation", CompassIcon, "breadcrumb command menubar navigation-menu pagination sidebar tabs"),
      entry("Overlays", LayersIcon, "alert-dialog dialog drawer hover-card popover sheet tooltip"),
      entry("Data", ChartColumnIcon, "aspect-ratio avatar badge card carousel chart code-block item kbd table"),
      entry("Feedback", BellIcon, "alert empty progress skeleton sonner spinner"),
      entry("Layout", PanelsTopLeftIcon, "accordion collapsible direction resizable scroll-area separator"),
      entry("Messages", MessagesSquareIcon, "attachment bubble marker message message-scroller trace"),
    ],
  },
  {
    title: "AI Elements",
    entries: [
      ai("Conversation", SparklesIcon, "attachments checkpoint context conversation message model-selector open-in-chat prompt-input question queue suggestion"),
      ai("Reasoning", BrainCircuitIcon, "agent chain-of-thought confirmation inline-citation plan reasoning shimmer sources task tool"),
      ai("Code", CodeXmlIcon, "artifact code-block commit environment-variables file-tree jsx-preview package-info sandbox schema-display snippet stack-trace terminal test-results web-preview"),
      ai("Voice and media", AudioLinesIcon, "audio-player image mic-selector persona speech-input transcription voice-selector"),
      ai("Canvas", WorkflowIcon, "canvas"),
    ],
  },
]
if (left.size) throw new Error(`Not in the menu: ${[...left].join(", ")}`)

export const places = menu.flatMap(({ entries }) => entries.flatMap(({ places }) => places))
export const entryOf = (place: Place) => menu.flatMap(({ entries }) => entries).find(({ places }) => places.includes(place))!
