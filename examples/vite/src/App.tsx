import { MoreHorizontalIcon, PlusIcon, SearchIcon, TriangleAlertIcon } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"

const orders = [
  { id: "2041", who: "Mina Park", state: "Paid", total: "$248.00" },
  { id: "2040", who: "Jonas Weber", state: "Pending", total: "$96.50" },
  { id: "2039", who: "Ada Obi", state: "Refunded", total: "$1,120.00" },
  { id: "2038", who: "Leo Marin", state: "Paid", total: "$42.00" },
]
const plans = { starter: "Starter", team: "Team", business: "Business" }

export function App() {
  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-6 p-6 pb-24">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto font-heading text-2xl font-semibold">Orders</h1>
        <InputGroup className="w-56">
          <InputGroupInput placeholder="Find an order" aria-label="Find an order" />
          <InputGroupAddon>
            <SearchIcon />
          </InputGroupAddon>
        </InputGroup>
        <Dialog>
          <DialogTrigger render={<Button />}>
            <PlusIcon data-icon="inline-start" />
            New order
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New order</DialogTitle>
              <DialogDescription>The customer gets a link to pay.</DialogDescription>
            </DialogHeader>
            <Field>
              <FieldLabel htmlFor="email">Customer email</FieldLabel>
              <Input id="email" type="email" placeholder="name@example.com" />
            </Field>
            <DialogFooter>
              <Button variant="outline">Save draft</Button>
              <Button>Send link</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </header>

      <Alert>
        <TriangleAlertIcon />
        <AlertTitle>One payment needs a look</AlertTitle>
        <AlertDescription>Order 2040 has waited for three days.</AlertDescription>
      </Alert>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="paid">Paid</TabsTrigger>
          <TabsTrigger value="pending">Pending</TabsTrigger>
        </TabsList>
        <TabsContent value="all">
          <Card>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox aria-label="Select all" />
                    </TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order, index) => (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Checkbox defaultChecked={index === 0} aria-label={`Select ${order.id}`} />
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <Avatar size="sm">
                            <AvatarFallback>{order.who[0]}</AvatarFallback>
                          </Avatar>
                          {order.who}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            order.state === "Paid"
                              ? "secondary"
                              : order.state === "Pending"
                                ? "outline"
                                : "destructive"
                          }
                        >
                          {order.state}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{order.total}</TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            render={<Button variant="ghost" size="icon-sm" aria-label="More" />}
                          >
                            <MoreHorizontalIcon />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem>Open</DropdownMenuItem>
                            <DropdownMenuItem>Send receipt</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive">Refund</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Shop settings</CardTitle>
            <CardDescription>Shown on every receipt.</CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="shop">Shop name</FieldLabel>
                <Input id="shop" defaultValue="Paper & Thread" />
              </Field>
              <Field>
                <FieldLabel>Plan</FieldLabel>
                <Select items={plans} defaultValue="team">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(plans).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="note">Note</FieldLabel>
                <Textarea id="note" placeholder="Thank you for your order" />
                <FieldDescription>Up to 200 letters.</FieldDescription>
              </Field>
            </FieldGroup>
          </CardContent>
          <CardFooter className="gap-2">
            <Button className="h-12 px-8">Save</Button>
            <Button variant="outline">Cancel</Button>
            <Button variant="link">Learn more</Button>
          </CardFooter>
        </Card>

        <Card size="sm">
          <CardHeader>
            <CardTitle>This month</CardTitle>
            <CardDescription>$6,420 of $10,000</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <Progress value={64} />
            <Field orientation="horizontal">
              <FieldLabel htmlFor="mail">Email me each sale</FieldLabel>
              <Switch id="mail" defaultChecked />
            </Field>
            <Slider defaultValue={[40]} aria-label="Discount" />
            <div className="flex flex-wrap gap-2">
              <Button size="xs" variant="secondary">
                Extra small
              </Button>
              <Button size="sm" variant="secondary">
                Small
              </Button>
              <Button size="lg" variant="destructive">
                Delete shop
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

export default App
