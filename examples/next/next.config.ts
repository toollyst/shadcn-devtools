import type { NextConfig } from "next"
import { withShadcnDevtools } from "shadcn-devtools/next"

const nextConfig: NextConfig = { agentRules: false, experimental: { agentUpgrade: false } }

export default withShadcnDevtools(nextConfig)
