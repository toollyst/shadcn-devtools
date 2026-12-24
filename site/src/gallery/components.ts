/** Every component of shadcn/ui, each with a few of its own examples. */
import type { ComponentType } from "react"
import { SidebarNav } from "@/examples/cards/sidebar-nav"
import { Direction } from "./direction"
import * as accordion from "@/examples/ui/accordion"
import * as alert from "@/examples/ui/alert"
import * as alertDialog from "@/examples/ui/alert-dialog"
import * as aspectRatio from "@/examples/ui/aspect-ratio"
import * as attachment from "@/examples/ui/attachment"
import * as avatar from "@/examples/ui/avatar"
import * as badge from "@/examples/ui/badge"
import * as breadcrumb from "@/examples/ui/breadcrumb"
import * as bubble from "@/examples/ui/bubble"
import * as button from "@/examples/ui/button"
import * as buttonGroup from "@/examples/ui/button-group"
import * as calendar from "@/examples/ui/calendar"
import * as card from "@/examples/ui/card"
import * as carousel from "@/examples/ui/carousel"
import * as chart from "@/examples/ui/chart"
import * as checkbox from "@/examples/ui/checkbox"
import * as codeBlock from "@/examples/ui/code-block"
import * as collapsible from "@/examples/ui/collapsible"
import * as combobox from "@/examples/ui/combobox"
import * as command from "@/examples/ui/command"
import * as contextMenu from "@/examples/ui/context-menu"
import * as dialog from "@/examples/ui/dialog"
import * as drawer from "@/examples/ui/drawer"
import * as dropdownMenu from "@/examples/ui/dropdown-menu"
import * as empty from "@/examples/ui/empty"
import * as field from "@/examples/ui/field"
import * as hoverCard from "@/examples/ui/hover-card"
import * as input from "@/examples/ui/input"
import * as inputGroup from "@/examples/ui/input-group"
import * as inputOtp from "@/examples/ui/input-otp"
import * as item from "@/examples/ui/item"
import * as kbd from "@/examples/ui/kbd"
import * as label from "@/examples/ui/label"
import * as marker from "@/examples/ui/marker"
import * as menubar from "@/examples/ui/menubar"
import * as message from "@/examples/ui/message"
import * as messageScroller from "@/examples/ui/message-scroller"
import * as nativeSelect from "@/examples/ui/native-select"
import * as navigationMenu from "@/examples/ui/navigation-menu"
import * as pagination from "@/examples/ui/pagination"
import * as popover from "@/examples/ui/popover"
import * as progress from "@/examples/ui/progress"
import * as questionnaire from "@/examples/ui/questionnaire"
import * as radioGroup from "@/examples/ui/radio-group"
import * as resizable from "@/examples/ui/resizable"
import * as scrollArea from "@/examples/ui/scroll-area"
import * as select from "@/examples/ui/select"
import * as separator from "@/examples/ui/separator"
import * as sheet from "@/examples/ui/sheet"
import * as skeleton from "@/examples/ui/skeleton"
import * as slider from "@/examples/ui/slider"
import * as sonner from "@/examples/ui/sonner"
import * as spinner from "@/examples/ui/spinner"
import * as switches from "@/examples/ui/switch"
import * as table from "@/examples/ui/table"
import * as tabs from "@/examples/ui/tabs"
import * as textarea from "@/examples/ui/textarea"
import * as toggle from "@/examples/ui/toggle"
import * as toggleGroup from "@/examples/ui/toggle-group"
import * as tooltip from "@/examples/ui/tooltip"
import * as trace from "@/examples/ui/trace"

export type Tile = { name: string; title: string; parts: ComponentType[] }

export const components: Tile[] = [
  { name: "accordion", title: "Accordion", parts: [accordion.AccordionBasic] },
  { name: "alert", title: "Alert", parts: [alert.AlertExample1, alert.AlertExample5] },
  { name: "alert-dialog", title: "Alert Dialog", parts: [alertDialog.AlertDialogBasic, alertDialog.AlertDialogDestructive] },
  { name: "aspect-ratio", title: "Aspect Ratio", parts: [aspectRatio.AspectRatio16x9] },
  { name: "attachment", title: "Attachment", parts: [attachment.AttachmentFiles, attachment.AttachmentImages] },
  { name: "avatar", title: "Avatar", parts: [avatar.AvatarSizes, avatar.AvatarGroupWithCount] },
  { name: "badge", title: "Badge", parts: [badge.BadgeVariants, badge.BadgeWithIconLeft] },
  { name: "breadcrumb", title: "Breadcrumb", parts: [breadcrumb.BreadcrumbBasic, breadcrumb.BreadcrumbWithDropdown] },
  { name: "bubble", title: "Bubble", parts: [bubble.BubbleVariants] },
  { name: "button", title: "Button", parts: [button.ButtonVariantsAndSizes, button.ButtonIconLeft] },
  { name: "button-group", title: "Button Group", parts: [buttonGroup.ButtonGroupBasic, buttonGroup.ButtonGroupWithDropdown, buttonGroup.ButtonGroupPagination] },
  { name: "calendar", title: "Calendar", parts: [calendar.CalendarSingle, calendar.DatePickerWithRange] },
  { name: "card", title: "Card", parts: [card.CardLogin] },
  { name: "carousel", title: "Carousel", parts: [carousel.CarouselBasic] },
  { name: "chart", title: "Chart", parts: [chart.ChartAreaExample, chart.ChartBarExample, chart.ChartPieExample] },
  { name: "checkbox", title: "Checkbox", parts: [checkbox.CheckboxBasic, checkbox.CheckboxWithTitle, checkbox.CheckboxGroup] },
  { name: "code-block", title: "Code Block", parts: [codeBlock.CodeBlockWithHeader] },
  { name: "collapsible", title: "Collapsible", parts: [collapsible.CollapsibleSettings, collapsible.CollapsibleFileTree] },
  { name: "combobox", title: "Combobox", parts: [combobox.ComboboxBasic, combobox.ComboboxMultiple] },
  { name: "command", title: "Command", parts: [command.CommandInline] },
  { name: "context-menu", title: "Context Menu", parts: [contextMenu.ContextMenuBasic] },
  { name: "dialog", title: "Dialog", parts: [dialog.DialogWithForm, dialog.DialogChatSettings] },
  { name: "direction", title: "Direction", parts: [Direction] },
  { name: "drawer", title: "Drawer", parts: [drawer.DrawerWithSides] },
  { name: "dropdown-menu", title: "Dropdown Menu", parts: [dropdownMenu.DropdownMenuComplex, dropdownMenu.DropdownMenuWithCheckboxes] },
  { name: "empty", title: "Empty", parts: [empty.EmptyWithBorder] },
  { name: "field", title: "Field", parts: [field.RadioFields, field.SwitchFields] },
  { name: "hover-card", title: "Hover Card", parts: [hoverCard.HoverCardSides] },
  { name: "input", title: "Input", parts: [input.InputWithDescription, input.InputInvalid, input.InputWithButton] },
  { name: "input-group", title: "Input Group", parts: [inputGroup.InputGroupBasic, inputGroup.InputGroupWithButtons] },
  { name: "input-otp", title: "Input OTP", parts: [inputOtp.InputOTPWithSeparator, inputOtp.InputOTPFourDigits] },
  { name: "item", title: "Item", parts: [item.OutlineVariantItems] },
  { name: "kbd", title: "Kbd", parts: [kbd.KbdBasic, kbd.KbdModifierKeys, kbd.KbdInInputGroup] },
  { name: "label", title: "Label", parts: [label.LabelWithCheckbox, label.LabelWithInput] },
  { name: "marker", title: "Marker", parts: [marker.MarkerExample] },
  { name: "menubar", title: "Menubar", parts: [menubar.MenubarBasic] },
  { name: "message", title: "Message", parts: [message.MessageWithAvatar] },
  { name: "message-scroller", title: "Message Scroller", parts: [messageScroller.MessageScrollerDemo] },
  { name: "native-select", title: "Native Select", parts: [nativeSelect.NativeSelectBasic, nativeSelect.NativeSelectSizes] },
  { name: "navigation-menu", title: "Navigation Menu", parts: [navigationMenu.NavigationMenuWithViewport] },
  { name: "pagination", title: "Pagination", parts: [pagination.PaginationBasic] },
  { name: "popover", title: "Popover", parts: [popover.PopoverBasic, popover.PopoverWithForm] },
  { name: "progress", title: "Progress", parts: [progress.ProgressValues, progress.FileUploadList] },
  { name: "questionnaire", title: "Questionnaire", parts: [questionnaire.QuestionnaireCard] },
  { name: "radio-group", title: "Radio Group", parts: [radioGroup.RadioGroupWithDescriptions, radioGroup.RadioGroupGrid] },
  { name: "resizable", title: "Resizable", parts: [resizable.ResizableWithHandle] },
  { name: "scroll-area", title: "Scroll Area", parts: [scrollArea.ScrollAreaVertical] },
  { name: "select", title: "Select", parts: [select.SelectBasic, select.SelectWithIcons, select.SelectSizes] },
  { name: "separator", title: "Separator", parts: [separator.SeparatorHorizontal, separator.SeparatorVertical] },
  { name: "sheet", title: "Sheet", parts: [sheet.SheetWithForm, sheet.SheetWithSides] },
  { name: "sidebar", title: "Sidebar", parts: [SidebarNav] },
  { name: "skeleton", title: "Skeleton", parts: [skeleton.SkeletonCard, skeleton.SkeletonText] },
  { name: "slider", title: "Slider", parts: [slider.SliderBasic, slider.SliderRange, slider.SliderControlled] },
  { name: "sonner", title: "Sonner", parts: [sonner.SonnerBasic, sonner.SonnerWithDescription] },
  { name: "spinner", title: "Spinner", parts: [spinner.SpinnerBasic, spinner.SpinnerInButtons, spinner.SpinnerInBadges] },
  { name: "switch", title: "Switch", parts: [switches.SwitchWithDescription, switches.SwitchSizes] },
  { name: "table", title: "Table", parts: [table.TableWithBadges] },
  { name: "tabs", title: "Tabs", parts: [tabs.TabsBasic, tabs.TabsLine, tabs.TabsWithContent] },
  { name: "textarea", title: "Textarea", parts: [textarea.TextareaWithDescription] },
  { name: "toggle", title: "Toggle", parts: [toggle.ToggleOutline, toggle.ToggleWithIcon] },
  { name: "toggle-group", title: "Toggle Group", parts: [toggleGroup.ToggleGroupOutline, toggleGroup.ToggleGroupWithIcons, toggleGroup.ToggleGroupFontWeightSelector] },
  { name: "tooltip", title: "Tooltip", parts: [tooltip.TooltipSides, tooltip.TooltipWithKeyboard] },
  { name: "trace", title: "Trace", parts: [trace.TraceChainOfThought, trace.TraceToolCalls, trace.TraceTask] },
]
