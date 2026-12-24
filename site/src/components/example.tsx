import { cn } from "@/lib/utils"

/** The examples of shadcn come in these; here without a frame, since each component has one already. */
export function Example({ title, children, className, containerClassName, ...props }: React.ComponentProps<"div"> & { title?: string; containerClassName?: string }) {
  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-2.5", containerClassName)} {...props}>
      {title && <p className="text-xs text-foreground/65">{title}</p>}
      <div className={cn("flex min-w-0 flex-col items-start gap-4 *:[div:not([class*='w-'])]:w-full", className)}>{children}</div>
    </div>
  )
}
export function ExampleWrapper({ children }: React.ComponentProps<"div">) {
  return <>{children}</>
}
