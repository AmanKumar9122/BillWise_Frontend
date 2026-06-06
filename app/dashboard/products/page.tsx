"use client"

import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Plus, Search, Edit, Trash2, History, Package } from "lucide-react"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { ProductFormDialog } from "@/components/product-form-dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"

interface Product {
  id: number
  name: string
  sku: string
  sellingPricePerBaseUnit: number
  unitType: "WEIGHT" | "LIQUID" | "COUNT"
  baseUnit: string
  currentStock: number
  minStockLevel: number
  leadTimeDays: number
  category?: string
  description?: string
  costPrice?: number
  reorderLevel?: number
}

interface AuditLog {
  id: number
  action: string
  changedBy: string
  timestamp: string
  oldValue: string
  newValue: string
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [isAuditDialogOpen, setIsAuditDialogOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | undefined>()
  const [productToDelete, setProductToDelete] = useState<number | null>(null)
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([])
  const { toast } = useToast()

  const normalizeArrayResponse = <T,>(data: any): T[] => {
    if (!data) return []
    if (Array.isArray(data)) return data as T[]
    if (data.content && Array.isArray(data.content)) return data.content as T[]
    return []
  }

  const fetchProducts = async () => {
    try {
      setIsLoading(true)
      const data = await api.get<any>("/api/products", { page: "0", size: "100" })
      const items = normalizeArrayResponse<Product>(data)
      setProducts(items)
      setFilteredProducts(items)
    } catch (error) {
      console.error("Error fetching products:", error)
      toast({
        variant: "destructive",
        title: "Failed to load products",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  useEffect(() => {
    if (searchQuery) {
      const filtered = products.filter(
        (product) =>
          product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.category?.toLowerCase().includes(searchQuery.toLowerCase()),
      )
      setFilteredProducts(filtered)
    } else {
      setFilteredProducts(products)
    }
  }, [searchQuery, products])

  const handleEdit = (product: Product) => {
    setSelectedProduct(product)
    setIsFormOpen(true)
  }

  const handleDelete = async () => {
    if (!productToDelete) return

    try {
      await api.delete(`/api/admin/products/${productToDelete}`)
      toast({
        title: "Product deleted",
        description: "Product has been removed from inventory",
      })
      fetchProducts()
      setIsDeleteDialogOpen(false)
      setProductToDelete(null)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to delete product",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    }
  }

  const handleViewAudit = async (productId: number) => {
    try {
      const logs = await api.get<any>(`/api/admin/products/audit/${productId}`)
      const normalizedLogs = Array.isArray(logs) ? logs : logs.content || []
      setAuditLogs(normalizedLogs)
      setIsAuditDialogOpen(true)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to load audit history",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    }
  }

  const confirmDelete = (productId: number) => {
    setProductToDelete(productId)
    setIsDeleteDialogOpen(true)
  }

  return (
    <ProtectedRoute requiredRole="MANAGER">
      <DashboardLayout>
        <div className="space-y-6 animate-slide-up">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground">Product Management</h1>
              <p className="text-muted-foreground mt-1 text-sm">Manage your product inventory and stock levels</p>
            </div>
            <Button
              onClick={() => {
                setSelectedProduct(undefined)
                setIsFormOpen(true)
              }}
              className="shadow-md hover:shadow-lg transition-all"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Product
            </Button>
          </div>

          <Card className="border-border/50 shadow-sm">
            <CardHeader className="border-b border-border/50 bg-muted/20">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-xl">Products Catalog</CardTitle>
                  <CardDescription className="text-sm mt-1">
                    View and manage all products in your inventory
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="text-xs px-3 py-1">
                  {filteredProducts.length} Products
                </Badge>
              </div>
              <div className="flex items-center gap-3 pt-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, SKU, or category..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 h-10"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex items-center justify-center h-80">
                  <div className="relative">
                    <div className="animate-spin h-12 w-12 border-4 border-primary/30 border-t-primary rounded-full" />
                  </div>
                </div>
              ) : filteredProducts.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">SKU</TableHead>
                        <TableHead className="font-semibold">Name</TableHead>
                        <TableHead className="font-semibold">Category</TableHead>
                        <TableHead className="text-right font-semibold">Price</TableHead>
                        <TableHead className="text-right font-semibold">Stock</TableHead>
                        <TableHead className="font-semibold">Status</TableHead>
                        <TableHead className="text-right font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredProducts.map((product) => (
                        <TableRow key={product.id} className="hover:bg-muted/20 transition-colors">
                          <TableCell className="font-mono text-xs font-medium">{product.sku}</TableCell>
                          <TableCell>
                            <div>
                              <p className="font-semibold text-sm">{product.name}</p>
                              <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{product.description}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="text-xs">
                              {product.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right font-semibold">
                            ${product.sellingPricePerBaseUnit.toFixed(2)}/{product.baseUnit}
                          </TableCell>
                          <TableCell className="text-right font-medium">{product.currentStock}</TableCell>
                          <TableCell>
                            {product.currentStock <= (product.reorderLevel || 10) ? (
                              <Badge variant="destructive" className="text-xs shadow-sm">
                                Low Stock
                              </Badge>
                            ) : product.currentStock <= (product.reorderLevel || 10) * 2 ? (
                              <Badge variant="secondary" className="text-xs shadow-sm">
                                Medium
                              </Badge>
                            ) : (
                              <Badge className="bg-success hover:bg-success/90 text-success-foreground text-xs shadow-sm">
                                In Stock
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-muted"
                                onClick={() => handleViewAudit(product.id)}
                              >
                                <History className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-muted"
                                onClick={() => handleEdit(product)}
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-destructive hover:bg-destructive/10"
                                onClick={() => confirmDelete(product.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-16">
                  <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mx-auto mb-4">
                    <Package className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground text-sm">
                    {searchQuery
                      ? "No products found matching your search"
                      : "No products yet. Add your first product to get started!"}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <ProductFormDialog
          open={isFormOpen}
          onOpenChange={setIsFormOpen}
          product={selectedProduct}
          onSuccess={fetchProducts}
        />

        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the product from your inventory.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Dialog open={isAuditDialogOpen} onOpenChange={setIsAuditDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Product Audit History</DialogTitle>
              <DialogDescription>Complete history of changes made to this product</DialogDescription>
            </DialogHeader>
            {auditLogs.length > 0 ? (
              <div className="space-y-4">
                {auditLogs.map((log) => (
                  <div key={log.id} className="border-l-2 border-primary pl-4 py-2">
                    <div className="flex items-center justify-between mb-1">
                      <Badge variant="outline">{log.action}</Badge>
                      <span className="text-xs text-muted-foreground">{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                    <p className="text-sm font-medium">{log.changedBy}</p>
                    <div className="text-xs text-muted-foreground mt-2 space-y-1">
                      {log.oldValue && <p>Old: {log.oldValue}</p>}
                      {log.newValue && <p>New: {log.newValue}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">No audit history available</p>
            )}
          </DialogContent>
        </Dialog>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
