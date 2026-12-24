/** In the place of `next/image`, which the examples of shadcn use. */
export default function Image({ fill, className, alt, ...props }: React.ComponentProps<"img"> & { fill?: boolean }) {
  return <img alt={alt} loading="lazy" {...props} className={fill ? `absolute inset-0 size-full ${className ?? ""}` : className} />
}
