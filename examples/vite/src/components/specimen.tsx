/** What scripts/take-pictures.ts takes pictures of, for the select of styles in the panel. */
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"

export function Specimen() {
  return (
    <div id="specimen" className="flex h-12 w-54 items-center justify-between bg-background px-3 text-foreground">
      <Button>Save</Button>
      <Badge variant="secondary">Paid</Badge>
      <Switch defaultChecked aria-label="On" />
    </div>
  )
}
