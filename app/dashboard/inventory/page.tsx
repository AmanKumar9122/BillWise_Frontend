"use client"

import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Package, TrendingUp, AlertTriangle } from "lucide-react"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface Product {
  id: number
  name: string
  sku: string
  quantity: number
  reorderLevel: number
  price: number
  category: string
}

interface ReplenishmentSuggestion {
  productId: number
  currentStock: number
  forecastedDemand: number
  reorderLevel: number
  suggestedOrderQty: number
  justification: string
  confidence: number
}

interface ReorderRequest {
  productId: number
  months: number
  onHand: number
  pendingInbound: number
  packSize: number
  leadTimeDays: number
  serviceLevel: number
}

interface ReorderOverride {
  id?: number
  productId: number
  userId: number
  suggestedQty: number
  finalQty: number
  reason: string
}

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isReorderDialogOpen, setIsReorderDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [replenishmentSuggestion, setReplenishmentSuggestion] = useState<ReplenishmentSuggestion | null>(null)
  const [isCalculating, setIsCalculating] = useState(false)
  const [isSavingOverride, setIsSavingOverride] = useState(false)
  const [finalQty, setFinalQty] = useState(0)
  const [overrideReason, setOverrideReason] = useState("")
  const { toast } = useToast()

  const fetchData = async () => {
    try {
      setIsLoading(true)
      const [productsDataRaw, lowStockDataRaw] = await Promise.all([
        api.get<any>("/api/admin/products"),
        api.get<any>("/api/analytics/low-stock"),
      ])

      const productsData = Array.isArray(productsDataRaw) ? productsDataRaw : productsDataRaw?.content || []
      const lowStockData = Array.isArray(lowStockDataRaw) ? lowStockDataRaw : lowStockDataRaw?.content || []

      // Ensure numeric fields exist
      const mappedProducts = productsData.map((p: any) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        quantity: p.currentStock ?? p.quantity ?? 0,
        reorderLevel: p.reorderLevel ?? 0,
        price: p.sellingPricePerBaseUnit ?? p.price ?? 0,
        category: p.category ?? "",
      }))

      setProducts(mappedProducts)
      setLowStockProducts(lowStockData)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to load inventory data",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleCalculateReorder = async (product: Product) => {
    setSelectedProduct(product)
    setIsReorderDialogOpen(true)
    setIsCalculating(true)
    setReplenishmentSuggestion(null)

    try {
      const suggestion = await api.get<ReplenishmentSuggestion>(`/api/replenishment/${product.id}`)
      setReplenishmentSuggestion(suggestion)
      setFinalQty(suggestion.suggestedOrderQty)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to calculate reorder",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    } finally {
      setIsCalculating(false)
    }
  }

  const handleSaveOverride = async () => {
    if (!selectedProduct || !replenishmentSuggestion) return

    setIsSavingOverride(true)
    try {
      const override: ReorderOverride = {
        productId: selectedProduct.id,
        userId: 1, // Should be from auth context
        suggestedQty: replenishmentSuggestion.suggestedOrderQty,
        finalQty: finalQty,
        reason: overrideReason || "Manual override",
      }

      await api.post("/api/inventory/override", override)
      toast({
        title: "Reorder decision saved",
        description: "Reorder override has been recorded",
      })
      setIsReorderDialogOpen(false)
      setOverrideReason("")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to save override",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    } finally {
      setIsSavingOverride(false)
    }
  }

  const getStockStatus = (product: Product) => {
    if (product.quantity <= product.reorderLevel) {
      return { label: "Critical", variant: "destructive" as const, color: "text-red-600" }
    } else if (product.quantity <= product.reorderLevel * 2) {
      return { label: "Low", variant: "secondary" as const, color: "text-yellow-600" }
    }
    return { label: "Good", variant: "default" as const, color: "text-green-600" }
  }

  const inventoryValue = products.reduce((sum, product) => sum + product.quantity * product.price, 0)
  const criticalItems = products.filter((p) => p.quantity <= p.reorderLevel).length

  return (
    <ProtectedRoute requiredRole="MANAGER">
      <DashboardLayout>
        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Inventory Management</h1>
            <p className="text-muted-foreground mt-1">Monitor stock levels and AI-powered reorder suggestions</p>
          </div>

          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Products</CardTitle>
                <Package className="h-5 w-5 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{products.length}</div>
                <p className="text-xs text-muted-foreground mt-1">In inventory</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Inventory Value</CardTitle>
                <TrendingUp className="h-5 w-5 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${inventoryValue.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground mt-1">Total stock value</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Critical Items</CardTitle>
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{criticalItems}</div>
                <p className="text-xs text-muted-foreground mt-1">Needs immediate attention</p>
              </CardContent>
            </Card>
          </div>

          {/* Low Stock Alerts */}
          {lowStockProducts.length > 0 && (
            <Card className="border-destructive">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-5 w-5" />
                  Low Stock Alert
                </CardTitle>
                <CardDescription>These products need reordering</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead>SKU</TableHead>
                      <TableHead className="text-right">Current Stock</TableHead>
                      <TableHead className="text-right">Reorder Level</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lowStockProducts.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell className="font-mono text-sm">{product.sku}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="destructive">{product.quantity}</Badge>
                        </TableCell>
                        <TableCell className="text-right">{product.reorderLevel}</TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" onClick={() => handleCalculateReorder(product)}>
                            Calculate Reorder
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {/* All Inventory */}
          <Card>
            <CardHeader>
              <CardTitle>Complete Inventory</CardTitle>
              <CardDescription>All products with stock levels</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="flex items-center justify-center h-64">
                  <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>SKU</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead className="text-right">Stock</TableHead>
                        <TableHead className="text-right">Reorder Level</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Value</TableHead>
                        <TableHead className="text-right">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {products.map((product) => {
                        const status = getStockStatus(product)
                        return (
                          <TableRow key={product.id}>
                            <TableCell className="font-mono text-sm">{product.sku}</TableCell>
                            <TableCell className="font-medium">{product.name}</TableCell>
                            <TableCell>{product.category}</TableCell>
                            <TableCell className="text-right font-medium">{product.quantity}</TableCell>
                            <TableCell className="text-right text-muted-foreground">{product.reorderLevel}</TableCell>
                            <TableCell>
                              <Badge variant={status.variant}>{status.label}</Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              ${(product.quantity * product.price).toFixed(2)}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleCalculateReorder(product)}
                                disabled={product.quantity > product.reorderLevel * 2}
                              >
                                AI Reorder
                              </Button>
                            </TableCell>
                          </TableRow>
                        )
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Reorder Dialog */}
        <Dialog open={isReorderDialogOpen} onOpenChange={setIsReorderDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>AI-Powered Reorder Suggestion</DialogTitle>
              <DialogDescription>
                Intelligent recommendation based on sales forecast and lead time analysis
              </DialogDescription>
            </DialogHeader>

            {selectedProduct && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                  <div>
                    <p className="text-sm text-muted-foreground">Product</p>
                    <p className="font-medium">{selectedProduct.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">SKU</p>
                    <p className="font-mono">{selectedProduct.sku}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Current Stock</p>
                    <p className="font-medium">{selectedProduct.quantity}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Reorder Level</p>
                    <p className="font-medium">{selectedProduct.reorderLevel}</p>
                  </div>
                </div>

                {isCalculating ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="animate-spin h-12 w-12 border-4 border-primary border-t-transparent rounded-full mb-4" />
                    <p className="text-sm text-muted-foreground">Analyzing sales patterns and forecasting demand...</p>
                  </div>
                ) : replenishmentSuggestion ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-primary/10 border-l-4 border-primary rounded">
                      <h4 className="font-semibold mb-2">AI Recommendation</h4>
                      <div className="space-y-2 text-sm">
                        <p>
                          <span className="text-muted-foreground">Suggested Quantity:</span>{" "}
                          <span className="font-bold text-lg">{replenishmentSuggestion.suggestedOrderQty} units</span>
                        </p>
                        <p>
                          <span className="text-muted-foreground">Forecasted Demand:</span>{" "}
                          {replenishmentSuggestion.forecastedDemand} units
                        </p>
                        <p>
                          <span className="text-muted-foreground">Confidence Level:</span>{" "}
                          {(replenishmentSuggestion.confidence * 100).toFixed(1)}%
                        </p>
                        <p className="text-muted-foreground mt-2">{replenishmentSuggestion.justification}</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="finalQty">Final Order Quantity (Adjust if needed)</Label>
                        <Input
                          id="finalQty"
                          type="number"
                          value={finalQty}
                          onChange={(e) => setFinalQty(Number(e.target.value))}
                        />
                      </div>

                      {finalQty !== replenishmentSuggestion.suggestedOrderQty && (
                        <div className="space-y-2">
                          <Label htmlFor="reason">Reason for Override</Label>
                          <Input
                            id="reason"
                            placeholder="Why are you changing the suggested quantity?"
                            value={overrideReason}
                            onChange={(e) => setOverrideReason(e.target.value)}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <p>Failed to calculate reorder suggestion</p>
                  </div>
                )}
              </div>
            )}

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsReorderDialogOpen(false)}>
                Cancel
              </Button>
              {replenishmentSuggestion && (
                <Button onClick={handleSaveOverride} disabled={isSavingOverride}>
                  {isSavingOverride ? "Saving..." : "Save Decision"}
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
