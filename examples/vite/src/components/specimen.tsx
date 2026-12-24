/** What scripts/take-pictures.ts takes pictures of, for the lists of styles in the panel. */
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"

export function Specimen() {
  return (
    <div id="specimen" className="flex h-42 w-70 items-center justify-center bg-background p-4 text-foreground">
      <Card className="w-full">
        <CardContent className="flex flex-col gap-3">
          <Input defaultValue="Paper & Thread" aria-label="Name" />
          <div className="flex items-center justify-between">
            <Button>Save</Button>
            <Badge variant="secondary">Paid</Badge>
            <Switch defaultChecked aria-label="On" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
