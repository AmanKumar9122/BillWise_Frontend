import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { LucideIcon } from "lucide-react"
import { TrendingUp, TrendingDown } from "lucide-react"

interface StatsCardProps {
  title: string
  value: string | number
  icon: LucideIcon
  description?: string
  trend?: {
    value: string
    isPositive: boolean
  }
}

export function StatsCard({ title, value, icon: Icon, description, trend }: StatsCardProps) {
  return (
    <Card className="relative overflow-hidden group card-hover border-border/50 bg-gradient-to-br from-card via-card to-accent/5 shadow-sm">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-accent/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
      <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 rounded-full blur-3xl -translate-y-16 translate-x-16 group-hover:scale-150 transition-transform duration-700" />

      <CardHeader className="flex flex-row items-center justify-between pb-3 space-y-0 relative z-10">
        <CardTitle className="text-sm font-semibold text-muted-foreground tracking-wide uppercase">{title}</CardTitle>
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary via-primary to-accent flex items-center justify-center shadow-lg shadow-primary/25 group-hover:shadow-xl group-hover:shadow-primary/40 transition-all duration-300 group-hover:scale-110 group-hover:rotate-6">
          <Icon className="h-6 w-6 text-primary-foreground" />
        </div>
      </CardHeader>
      <CardContent className="relative z-10">
        <div className="text-4xl font-bold tracking-tight bg-gradient-to-br from-foreground via-foreground to-foreground/70 bg-clip-text mb-2">
          {value}
        </div>
        {description && <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>}
        {trend && (
          <div
            className={`flex items-center gap-2 text-sm mt-4 font-semibold px-3 py-1.5 rounded-lg w-fit transition-all duration-300 ${
              trend.isPositive
                ? "text-success bg-success/15 ring-1 ring-success/20"
                : "text-destructive bg-destructive/15 ring-1 ring-destructive/20"
            }`}
          >
            {trend.isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
            <span>{trend.value}</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
