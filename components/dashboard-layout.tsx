"use client"

import type React from "react"
import { usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import {
  LayoutDashboard,
  Package,
  Users,
  FileText,
  TrendingUp,
  BarChart3,
  PackageSearch,
  LogOut,
  Menu,
  X,
  Layers,
  UserPlus,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/auth"
import { useState } from "react"
import { cn } from "@/lib/utils"

interface DashboardLayoutProps {
  children: React.ReactNode
}

const navItems = [
  {
    href: "/dashboard",
    icon: LayoutDashboard,
    label: "Dashboard",
    roles: ["ADMIN", "MANAGER", "USER"],
  },
  {
    href: "/dashboard/products",
    icon: Package,
    label: "Products",
    roles: ["ADMIN", "MANAGER"],
  },
  {
    href: "/dashboard/customers",
    icon: Users,
    label: "Customers",
    roles: ["ADMIN", "MANAGER", "USER"],
  },
  {
    href: "/dashboard/invoices",
    icon: FileText,
    label: "Invoices",
    roles: ["ADMIN", "MANAGER", "USER"],
  },
  {
    href: "/dashboard/inventory",
    icon: PackageSearch,
    label: "Inventory",
    roles: ["ADMIN", "MANAGER"],
  },
  {
    href: "/dashboard/forecast",
    icon: TrendingUp,
    label: "Sales Forecast",
    roles: ["ADMIN", "MANAGER"],
  },
  {
    href: "/dashboard/analytics",
    icon: BarChart3,
    label: "Analytics",
    roles: ["ADMIN", "MANAGER"],
  },
]

const adminItems = [
  {
    href: "/dashboard/admin/users",
    icon: UserPlus,
    label: "User Management",
    roles: ["ADMIN"],
  },
  {
    href: "/dashboard/admin/products",
    icon: Package,
    label: "Product Admin",
    roles: ["ADMIN"],
  },
]

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout, hasRole } = useAuth()
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    router.push("/login")
  }

  const filteredNavItems = navItems.filter((item) => item.roles.some((role) => hasRole(role)))
  const filteredAdminItems = adminItems.filter((item) => item.roles.some((role) => hasRole(role)))

  return (
    <div className="flex h-screen bg-gradient-to-br from-background via-muted/10 to-background">
      <aside className="hidden md:flex w-72 flex-col bg-sidebar/95 backdrop-blur-xl border-r border-sidebar-border shadow-2xl">
        <div className="p-6 border-b border-sidebar-border/50">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary via-accent to-primary flex items-center justify-center shadow-lg shadow-primary/30 relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
              <Layers className="w-7 h-7 text-primary-foreground relative z-10" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-sidebar-foreground tracking-tight bg-gradient-to-r from-sidebar-foreground to-sidebar-foreground/70 bg-clip-text">
                BillWise
              </h1>
              <p className="text-[11px] text-sidebar-foreground/50 font-semibold uppercase tracking-widest">
                Enterprise Suite
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn(
                    "w-full justify-start gap-3 h-11 transition-all duration-300 rounded-xl relative overflow-hidden group",
                    isActive
                      ? "bg-gradient-to-r from-primary/15 via-accent/10 to-primary/15 text-sidebar-foreground shadow-md shadow-primary/10 font-semibold border border-primary/20"
                      : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/70 hover:shadow-sm",
                  )}
                >
                  {isActive && (
                    <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-accent/5 to-transparent animate-shimmer" />
                  )}
                  <Icon className={cn("h-5 w-5 flex-shrink-0 relative z-10", isActive && "text-primary")} />
                  <span className="text-sm relative z-10">{item.label}</span>
                </Button>
              </Link>
            )
          })}

          {filteredAdminItems.length > 0 && (
            <>
              <div className="pt-4 pb-2 px-2">
                <p className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">
                  Administration
                </p>
              </div>
              {filteredAdminItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link key={item.href} href={item.href}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      className={cn(
                        "w-full justify-start gap-3 h-10 transition-all duration-200 rounded-lg",
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm font-semibold"
                          : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50",
                      )}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      <span className="text-sm">{item.label}</span>
                    </Button>
                  </Link>
                )
              })}
            </>
          )}
        </nav>

        <div className="p-4 border-t border-sidebar-border/50">
          <div className="mb-3 p-4 rounded-xl bg-gradient-to-br from-sidebar-accent/60 to-sidebar-accent/40 border border-sidebar-border/50 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-gradient-to-br from-primary via-accent to-primary flex items-center justify-center text-primary-foreground font-bold text-base shadow-lg shadow-primary/20 ring-2 ring-sidebar-border/50">
                {user?.username?.[0]?.toUpperCase() || "U"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-sidebar-foreground truncate">{user?.username}</p>
                <p className="text-xs text-sidebar-foreground/60 truncate font-semibold">
                  {user?.roles[0]?.replace("ROLE_", "") || "USER"}
                </p>
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 h-11 text-sidebar-foreground/70 hover:text-destructive hover:bg-destructive/10 transition-all rounded-xl font-medium group"
            onClick={handleLogout}
          >
            <LogOut className="h-5 w-5 group-hover:rotate-12 transition-transform duration-300" />
            <span className="text-sm">Logout</span>
          </Button>
        </div>
      </aside>

      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-sidebar/98 backdrop-blur-lg border-b border-sidebar-border px-4 py-3 shadow-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-accent to-accent/80 flex items-center justify-center shadow">
              <Layers className="w-5 h-5 text-sidebar-primary-foreground" />
            </div>
            <h1 className="text-lg font-bold text-sidebar-foreground">BillWise</h1>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="text-sidebar-foreground hover:bg-sidebar-accent"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="relative bg-sidebar h-full w-4/5 max-w-sm shadow-2xl animate-slide-in-left overflow-y-auto">
            <div className="pt-20 p-4 space-y-1">
              {filteredNavItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link key={item.href} href={item.href} onClick={() => setIsMobileMenuOpen(false)}>
                    <Button
                      variant={isActive ? "secondary" : "ghost"}
                      className={cn(
                        "w-full justify-start gap-3",
                        isActive
                          ? "bg-sidebar-accent text-sidebar-accent-foreground border-l-2 border-sidebar-primary"
                          : "text-sidebar-foreground/70 hover:text-sidebar-foreground",
                      )}
                    >
                      <Icon className="h-5 w-5" />
                      {item.label}
                    </Button>
                  </Link>
                )
              })}

              {filteredAdminItems.length > 0 && (
                <>
                  <div className="pt-4 pb-2">
                    <p className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider px-2">
                      Administration
                    </p>
                  </div>
                  {filteredAdminItems.map((item) => {
                    const Icon = item.icon
                    const isActive = pathname === item.href
                    return (
                      <Link key={item.href} href={item.href} onClick={() => setIsMobileMenuOpen(false)}>
                        <Button
                          variant={isActive ? "secondary" : "ghost"}
                          className={cn(
                            "w-full justify-start gap-3",
                            isActive
                              ? "bg-sidebar-accent text-sidebar-accent-foreground border-l-2 border-sidebar-primary"
                              : "text-sidebar-foreground/70 hover:text-sidebar-foreground",
                          )}
                        >
                          <Icon className="h-5 w-5" />
                          {item.label}
                        </Button>
                      </Link>
                    )
                  })}
                </>
              )}

              <div className="pt-4 mt-4 border-t border-sidebar-border/50">
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-3 text-sidebar-foreground/70 hover:text-destructive"
                  onClick={handleLogout}
                >
                  <LogOut className="h-5 w-5" />
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto pt-16 md:pt-0 bg-gradient-to-br from-background via-muted/5 to-background">
        <div className="p-6 md:p-8 animate-fade-in">{children}</div>
      </main>
    </div>
  )
}
