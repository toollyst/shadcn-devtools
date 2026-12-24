type Given<C> = C | ((phase: string, context: any) => C | Promise<C>)

/** Try shadcn/ui looks on the running app. Works in `next dev` only. */
export declare function withShadcnDevtools<C extends object>(config: Given<C>): (phase: string, context: any) => Promise<C>
export default withShadcnDevtools
