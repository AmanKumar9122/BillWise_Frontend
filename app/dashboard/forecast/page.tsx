"use client"

import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { TrendingUp, Calendar, Package, BarChart3 } from "lucide-react"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"

interface Product {
  id: number
  name: string
  sku: string
}

interface ForecastPrediction {
  date: string
  predictedUnits: number
  predictedRevenue: number
}

interface ForecastResponse {
  productId: number
  generatedAt: string
  forecastingWindow: string
  predictedTotalRevenue: number
  dailyPredictions: ForecastPrediction[]
}

export default function ForecastPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [selectedProduct, setSelectedProduct] = useState<string>("")
  const [forecastMonths, setForecastMonths] = useState("3")
  const [forecast, setForecast] = useState<ForecastResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isBatchRunning, setIsBatchRunning] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchProducts()
  }, [])

  const fetchProducts = async () => {
    try {
      const data = await api.get<any>("/api/admin/products")
      const items = Array.isArray(data) ? data : data?.content || []
      setProducts(items)
      if (items.length > 0) {
        setSelectedProduct(items[0].id.toString())
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to load products",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    }
  }

  const handleGenerateForecast = async () => {
    if (!selectedProduct) return

    setIsLoading(true)
    setForecast(null)
    try {
      const data = await api.get<ForecastResponse>(`/api/forecast/${selectedProduct}?months=${forecastMonths}`)
      if (!data.dailyPredictions?.length) {
        throw new Error("No historical sales data is available for this product yet")
      }
      setForecast(data)
      toast({
        title: "Forecast generated",
        description: "AI sales forecast has been calculated",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to generate forecast",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleBatchForecast = async () => {
    setIsBatchRunning(true)
    try {
      await api.post("/api/forecast/batch", {})
      toast({
        title: "Batch forecast started",
        description: "Forecasts are being generated for all products",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to start batch forecast",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    } finally {
      setIsBatchRunning(false)
    }
  }

  const chartData =
    forecast?.dailyPredictions.map((pred) => ({
      period: pred.date,
      predicted: Math.round(pred.predictedUnits),
      revenue: Number(pred.predictedRevenue) || 0,
    })) || []

  const selectedProductDetails = products.find((product) => product.id.toString() === selectedProduct)
  const totalPredictedUnits =
    forecast?.dailyPredictions.reduce((sum, prediction) => sum + (Number(prediction.predictedUnits) || 0), 0) || 0

  return (
    <ProtectedRoute requiredRole="MANAGER">
      <DashboardLayout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Sales Forecasting</h1>
              <p className="text-muted-foreground mt-1">ML-powered demand prediction for inventory planning</p>
            </div>
            <Button onClick={handleBatchForecast} disabled={isBatchRunning} variant="outline">
              {isBatchRunning ? "Running..." : "Run Batch Forecast"}
            </Button>
          </div>

          {/* Forecast Configuration */}
          <Card>
            <CardHeader>
              <CardTitle>Generate Forecast</CardTitle>
              <CardDescription>Select a product and forecast period</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Product</Label>
                  <Select value={selectedProduct} onValueChange={setSelectedProduct}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {products.map((product) => (
                        <SelectItem key={product.id} value={product.id.toString()}>
                          {product.name} ({product.sku})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Forecast Period</Label>
                  <Select value={forecastMonths} onValueChange={setForecastMonths}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1 month</SelectItem>
                      <SelectItem value="3">3 months</SelectItem>
                      <SelectItem value="6">6 months</SelectItem>
                      <SelectItem value="12">12 months</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-end">
                  <Button onClick={handleGenerateForecast} disabled={isLoading} className="w-full">
                    {isLoading ? "Generating..." : "Generate Forecast"}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Forecast Results */}
          {forecast && (
            <>
              {/* Summary Stats */}
              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Product</CardTitle>
                    <Package className="h-5 w-5 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-lg font-bold">{selectedProductDetails?.name || `Product ${forecast.productId}`}</div>
                    <p className="text-xs text-muted-foreground mt-1">{selectedProductDetails?.sku || ""}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Forecast Horizon</CardTitle>
                    <Calendar className="h-5 w-5 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{forecast.forecastingWindow}</div>
                    <p className="text-xs text-muted-foreground mt-1">Prediction period</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Total Predicted</CardTitle>
                    <TrendingUp className="h-5 w-5 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{Math.round(totalPredictedUnits)} units</div>
                    <p className="text-xs text-muted-foreground mt-1">Expected sales</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Predicted Revenue</CardTitle>
                    <BarChart3 className="h-5 w-5 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">${Number(forecast.predictedTotalRevenue || 0).toFixed(2)}</div>
                    <p className="text-xs text-muted-foreground mt-1">Forecast value</p>
                  </CardContent>
                </Card>
              </div>

              {/* Forecast Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Sales Prediction Chart</CardTitle>
                  <CardDescription>Forecasted demand and revenue over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[400px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                        <XAxis dataKey="period" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--popover))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "var(--radius)",
                          }}
                        />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="predicted"
                          stroke="hsl(var(--primary))"
                          strokeWidth={2}
                          name="Predicted Units"
                          dot={{ fill: "hsl(var(--primary))" }}
                        />
                        <Line
                          type="monotone"
                          dataKey="revenue"
                          stroke="hsl(var(--chart-2))"
                          strokeWidth={2}
                          name="Predicted Revenue"
                          dot={{ fill: "hsl(var(--chart-2))" }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Detailed Predictions Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Detailed Predictions</CardTitle>
                  <CardDescription>Period-by-period forecast breakdown</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {forecast.dailyPredictions.map((pred, index) => (
                      <div key={index} className="p-4 border rounded-lg">
                        <p className="text-sm text-muted-foreground mb-1">{pred.date}</p>
                        <p className="text-2xl font-bold">{Math.round(pred.predictedUnits)}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          ${Number(pred.predictedRevenue || 0).toFixed(2)} predicted revenue
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Getting Started */}
          {!forecast && !isLoading && (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-12">
                  <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold mb-2">AI-Powered Sales Forecasting</h3>
                  <p className="text-muted-foreground max-w-md mx-auto mb-6">
                    Select a product and time period above to generate ML-based demand predictions. Our AI analyzes
                    historical sales patterns to forecast future demand.
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto text-left">
                    <div className="p-4 bg-muted rounded-lg">
                      <h4 className="font-semibold mb-2">Historical Analysis</h4>
                      <p className="text-sm text-muted-foreground">
                        Analyzes past sales data to identify trends and patterns
                      </p>
                    </div>
                    <div className="p-4 bg-muted rounded-lg">
                      <h4 className="font-semibold mb-2">Machine Learning</h4>
                      <p className="text-sm text-muted-foreground">
                        Uses advanced ML algorithms for accurate predictions
                      </p>
                    </div>
                    <div className="p-4 bg-muted rounded-lg">
                      <h4 className="font-semibold mb-2">Inventory Planning</h4>
                      <p className="text-sm text-muted-foreground">Optimize stock levels based on predicted demand</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
