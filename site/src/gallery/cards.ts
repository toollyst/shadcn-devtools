/** Some of the cards that ui.shadcn.com/create shows its looks on. */
import type { ComponentType } from "react"
import { AnalyticsCard } from "@/examples/cards/analytics-card"
import { BookAppointment } from "@/examples/cards/book-appointment"
import { ContributionHistory } from "@/examples/cards/contribution-history"
import { DividendIncome } from "@/examples/cards/dividend-income"
import { EnvironmentVariables } from "@/examples/cards/environment-variables"
import { FeedbackForm } from "@/examples/cards/feedback-form"
import { InviteTeam } from "@/examples/cards/invite-team"
import { Invoice } from "@/examples/cards/invoice"
import { KitchenIsland } from "@/examples/cards/kitchen-island"
import { Payments } from "@/examples/cards/payments"
import { PieChartCard } from "@/examples/cards/pie-chart-card"
import { PowerUsage } from "@/examples/cards/power-usage"
import { Preferences } from "@/examples/cards/preferences"
import { SavingsProgress } from "@/examples/cards/savings-progress"
import { Shortcuts } from "@/examples/cards/shortcuts"
import { StockPerformance } from "@/examples/cards/stock-performance"
import { TransferFunds } from "@/examples/cards/transfer-funds"
import { UIElements } from "@/examples/cards/ui-elements"
import { UpcomingPayments } from "@/examples/cards/upcoming-payments"
import { UsageCard } from "@/examples/cards/usage-card"
import { WeeklyFitnessSummary } from "@/examples/cards/weekly-fitness-summary"

export const cards: ComponentType[] = [
  ContributionHistory,
  EnvironmentVariables,
  BookAppointment,
  InviteTeam,
  UIElements,
  AnalyticsCard,
  Payments,
  UpcomingPayments,
  Preferences,
  WeeklyFitnessSummary,
  TransferFunds,
  UsageCard,
  DividendIncome,
  Invoice,
  PowerUsage,
  Shortcuts,
  StockPerformance,
  KitchenIsland,
  PieChartCard,
  FeedbackForm,
  SavingsProgress,
]
