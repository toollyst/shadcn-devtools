import { PackageIcon } from "lucide-react"

import { Orders } from "@/components/orders"
import { Badge } from "@/components/ui/badge"

// This page is a server component, and so are the icon and the badge in it.
export default function Page() {
  return (
    <>
      <p className="mx-auto flex max-w-4xl items-center gap-2 px-6 pt-6 text-sm">
        <PackageIcon className="size-4" /> Rendered on the server <Badge variant="secondary">RSC</Badge>
      </p>
      <Orders />
    </>
  )
}
