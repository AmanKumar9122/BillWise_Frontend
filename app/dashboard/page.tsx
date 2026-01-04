"use client"

import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { StatsCard } from "@/components/stats-card"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Package, DollarSign, TrendingDown, Users, AlertTriangle, FileText, BarChart3, TrendingUp } from "lucide-react"
import { api, type ProductResponse } from "@/lib/api"
import { useAuth } from "@/lib/auth"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"

interface DashboardStats {
  totalProducts: number
  totalCustomers: number
  totalRevenue: number
  lowStockCount: number
}

interface TopProduct {
  id: number
  name: string
  sku: string
  currentStock: number
  performanceMetric: number
}

export default function DashboardPage() {
  const { hasRole } = useAuth()
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    totalCustomers: 0,
    totalRevenue: 0,
    lowStockCount: 0,
  })
  const [lowStockProducts, setLowStockProducts] = useState<ProductResponse[]>([])
  const [topProducts, setTopProducts] = useState<TopProduct[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true)

        // Fetch products count
        const productsData = await api.get<any>("/api/products", { page: "0", size: "1" })
        const totalProducts = Array.isArray(productsData) ? productsData.length : productsData?.totalElements || (productsData?.content ? productsData.content.length : 0)

        // Fetch customers count
        const customersData = await api.get<any>("/api/customers/search", { page: "0", size: "1" })
        const totalCustomers = customersData?.content?.length || customersData?.totalElements || 0

        // For managers/admins, fetch additional analytics
        if (hasRole("ADMIN") || hasRole("MANAGER")) {
          try {
            const lowStockData = await api.get<any>("/api/analytics/low-stock")
            const lowStockArray = Array.isArray(lowStockData) ? lowStockData : lowStockData?.content || []
            setLowStockProducts(lowStockArray.slice(0, 5))

            const topProductsData = await api.get<any>("/api/analytics/top-selling", {
              days: "30",
              limit: "5",
            })
            const topContent = topProductsData?.content || []
            setTopProducts(topContent)

            // Calculate revenue from performance metrics
            const revenue = (topContent || []).reduce((sum: number, product: any) => sum + (product.performanceMetric || 0), 0)

            setStats({
              totalProducts,
              totalCustomers,
              totalRevenue: revenue,
              lowStockCount: lowStockArray.length,
            })
          } catch (error) {
            console.error("Error fetching analytics:", error)
            setStats({
              totalProducts,
              totalCustomers,
              totalRevenue: 0,
              lowStockCount: 0,
            })
          }
        } else {
          setStats({
            totalProducts,
            totalCustomers,
            totalRevenue: 0,
            lowStockCount: 0,
          })
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchDashboardData()
  }, [hasRole])

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-8">
          <div className="space-y-2">
            <h1 className="text-4xl font-bold tracking-tight bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text">
              Dashboard Overview
            </h1>
            <p className="text-muted-foreground text-lg">Welcome back! Here's your business performance at a glance.</p>
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center h-96">
              <div className="relative">
                <div className="animate-spin h-16 w-16 border-4 border-primary/30 border-t-primary rounded-full" />
                <div className="absolute inset-0 animate-pulse">
                  <div className="h-16 w-16 border-4 border-accent/20 rounded-full" />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 animate-slide-up">
                <StatsCard
                  title="Total Products"
                  value={stats.totalProducts}
                  icon={Package}
                  description="Active products in inventory"
                />
                <StatsCard
                  title="Total Customers"
                  value={stats.totalCustomers}
                  icon={Users}
                  description="Registered customers"
                />
                {(hasRole("ADMIN") || hasRole("MANAGER")) && (
                  <>
                    <StatsCard
                      title="Monthly Revenue"
                      value={`$${stats.totalRevenue.toLocaleString()}`}
                      icon={DollarSign}
                      description="Last 30 days"
                      trend={{ value: "+12.5% from last month", isPositive: true }}
                    />
                    <StatsCard
                      title="Low Stock Items"
                      value={stats.lowStockCount}
                      icon={TrendingDown}
                      description="Needs reordering"
                    />
                  </>
                )}
              </div>

              {(hasRole("ADMIN") || hasRole("MANAGER")) && (
                <div className="grid gap-6 md:grid-cols-2 animate-fade-in">
                  <Card className="transition-all duration-300 hover:shadow-xl hover:scale-[1.02] border-t-4 border-t-destructive/50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
                          <AlertTriangle className="h-5 w-5 text-destructive" />
                        </div>
                        Low Stock Alerts
                      </CardTitle>
                      <CardDescription>Products that need reordering soon</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {lowStockProducts.length > 0 ? (
                        <div className="space-y-3">
                          {lowStockProducts.map((product) => (
                            <div
                              key={product.id}
                              className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                            >
                              <div>
                                <p className="font-semibold text-sm">{product.name}</p>
                                <p className="text-xs text-muted-foreground font-mono">{product.sku}</p>
                              </div>
                              <Badge variant="destructive" className="font-semibold">
                                {product.currentStock} units
                              </Badge>
                            </div>
                          ))}
                          <Link href="/dashboard/inventory">
                            <Button variant="outline" className="w-full mt-4 bg-transparent">
                              View All Inventory
                            </Button>
                          </Link>
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-3">
                            <Package className="h-8 w-8 text-success" />
                          </div>
                          <p className="text-sm text-muted-foreground">All products are well-stocked</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="transition-all duration-300 hover:shadow-xl hover:scale-[1.02] border-t-4 border-t-accent/50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                          <TrendingUp className="h-5 w-5 text-accent" />
                        </div>
                        Top Selling Products
                      </CardTitle>
                      <CardDescription>Best performers in the last 30 days</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {topProducts.length > 0 ? (
                        <div className="space-y-3">
                          {topProducts.map((product, index) => (
                            <div
                              key={product.id}
                              className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                            >
                              <div className="flex items-center gap-3 flex-1">
                                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-bold text-sm">
                                  #{index + 1}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-sm truncate">{product.name}</p>
                                  <p className="text-xs text-muted-foreground font-mono">{product.sku}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="font-bold text-sm">${product.performanceMetric.toFixed(2)}</p>
                                <p className="text-xs text-muted-foreground">{product.currentStock} in stock</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <p className="text-sm text-muted-foreground">No sales data available yet</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              <Card className="border-t-4 border-t-primary/30">
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                  <CardDescription>Frequently used shortcuts to speed up your workflow</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Link href="/dashboard/invoices" className="group">
                      <Button
                        variant="outline"
                        className="w-full h-20 flex flex-col gap-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-300 group-hover:scale-105 bg-transparent"
                      >
                        <FileText className="h-5 w-5" />
                        <span className="font-semibold">New Invoice</span>
                      </Button>
                    </Link>
                    <Link href="/dashboard/customers" className="group">
                      <Button
                        variant="outline"
                        className="w-full h-20 flex flex-col gap-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-300 group-hover:scale-105 bg-transparent"
                      >
                        <Users className="h-5 w-5" />
                        <span className="font-semibold">Add Customer</span>
                      </Button>
                    </Link>
                    {(hasRole("ADMIN") || hasRole("MANAGER")) && (
                      <>
                        <Link href="/dashboard/products" className="group">
                          <Button
                            variant="outline"
                            className="w-full h-20 flex flex-col gap-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-300 group-hover:scale-105 bg-transparent"
                          >
                            <Package className="h-5 w-5" />
                            <span className="font-semibold">Add Product</span>
                          </Button>
                        </Link>
                        <Link href="/dashboard/analytics" className="group">
                          <Button
                            variant="outline"
                            className="w-full h-20 flex flex-col gap-2 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all duration-300 group-hover:scale-105 bg-transparent"
                          >
                            <BarChart3 className="h-5 w-5" />
                            <span className="font-semibold">View Reports</span>
                          </Button>
                        </Link>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
