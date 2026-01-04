import { LoginForm } from "@/components/login-form"
import { Layers, Shield, TrendingUp, Zap } from "lucide-react"

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/5 to-accent/5 p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-grid-pattern opacity-5" />

      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-12 items-center relative z-10">
        {/* Left side - Branding */}
        <div className="hidden lg:block space-y-8 animate-fade-in">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-accent to-accent/80 flex items-center justify-center shadow-xl">
                <Layers className="w-8 h-8 text-sidebar-primary-foreground" />
              </div>
              <div>
                <h1 className="text-5xl font-bold tracking-tight">BillWise</h1>
                <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider">Enterprise Suite</p>
              </div>
            </div>
            <h2 className="text-2xl font-semibold text-foreground/90 leading-tight max-w-md">
              Intelligent Billing & Inventory Management Platform
            </h2>
          </div>

          <div className="space-y-4 pt-4">
            <div className="flex items-start gap-4 p-5 rounded-xl bg-card border border-border/50 shadow-sm hover:shadow-md transition-all card-hover">
              <div className="w-11 h-11 rounded-lg bg-primary/10 flex items-center justify-center ring-1 ring-primary/20">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-base mb-1">Enterprise Security</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Bank-grade encryption and role-based access control
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-5 rounded-xl bg-card border border-border/50 shadow-sm hover:shadow-md transition-all card-hover">
              <div className="w-11 h-11 rounded-lg bg-accent/10 flex items-center justify-center ring-1 ring-accent/20">
                <Zap className="w-5 h-5 text-accent" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-base mb-1">Real-time Insights</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Live analytics dashboard with comprehensive reporting
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-5 rounded-xl bg-card border border-border/50 shadow-sm hover:shadow-md transition-all card-hover">
              <div className="w-11 h-11 rounded-lg bg-success/10 flex items-center justify-center ring-1 ring-success/20">
                <TrendingUp className="w-5 h-5 text-success" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-base mb-1">AI-Powered Forecasting</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Machine learning algorithms predict demand and optimize inventory
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right side - Login form */}
        <div className="w-full animate-slide-up">
          <LoginForm />

          <p className="text-center text-sm text-muted-foreground mt-6">
            Contact your administrator for access credentials
          </p>
        </div>
      </div>
    </div>
  )
}
