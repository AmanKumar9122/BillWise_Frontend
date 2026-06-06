"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { api } from "@/lib/api"

interface Product {
  id?: number
  name: string
  sku: string
  sellingPricePerBaseUnit: number
  unitType: "WEIGHT" | "LIQUID" | "COUNT"
  baseUnit: string
  currentStock: number
  minStockLevel: number
  leadTimeDays: number
}

interface ProductFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  product?: Partial<Product>
  onSuccess: () => void
}

export function ProductFormDialog({ open, onOpenChange, product, onSuccess }: ProductFormDialogProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState<Product>({
    name: "",
    sku: "",
    sellingPricePerBaseUnit: 0,
    unitType: "COUNT",
    baseUnit: "pc",
    currentStock: 0,
    minStockLevel: 10,
    leadTimeDays: 7,
  })

  useEffect(() => {
    if (product) {
      // merge provided product fields with defaults
      setFormData({
        name: product.name || "",
        sku: product.sku || "",
        sellingPricePerBaseUnit: product.sellingPricePerBaseUnit || 0,
        unitType: product.unitType || "COUNT",
        baseUnit: product.baseUnit || "pc",
        currentStock: product.currentStock || 0,
        minStockLevel: product.minStockLevel || 10,
        leadTimeDays: product.leadTimeDays || 7,
      })
    } else {
      setFormData({
        name: "",
        sku: "",
        sellingPricePerBaseUnit: 0,
        unitType: "COUNT",
        baseUnit: "pc",
        currentStock: 0,
        minStockLevel: 10,
        leadTimeDays: 7,
      })
    }
  }, [product, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      if (product?.id) {
        await api.put(`/api/admin/products/${product.id}`, formData)
        toast({
          title: "Product updated",
          description: "Product has been updated successfully",
        })
      } else {
        await api.post("/api/admin/products", formData)
        toast({
          title: "Product created",
          description: "New product has been added to inventory",
        })
      }
      onSuccess()
      onOpenChange(false)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Operation failed",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? "Edit Product" : "Add New Product"}</DialogTitle>
          <DialogDescription>
            {product ? "Update product information" : "Add a new product to your inventory"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sku">SKU</Label>
                <Input
                  id="sku"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="unitType">Unit Type</Label>
                <Select
                  value={formData.unitType}
                  onValueChange={(value: Product["unitType"]) => {
                    const defaultBaseUnit = value === "WEIGHT" ? "kg" : value === "LIQUID" ? "L" : "pc"
                    setFormData({ ...formData, unitType: value, baseUnit: defaultBaseUnit })
                  }}
                >
                  <SelectTrigger id="unitType">
                    <SelectValue placeholder="Select unit type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="COUNT">Count</SelectItem>
                    <SelectItem value="WEIGHT">Weight</SelectItem>
                    <SelectItem value="LIQUID">Liquid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="baseUnit">Base Unit</Label>
                <Input
                  id="baseUnit"
                  value={formData.baseUnit}
                  onChange={(e) => setFormData({ ...formData, baseUnit: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="sellingPricePerBaseUnit">Selling Price</Label>
                <Input
                  id="sellingPricePerBaseUnit"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={formData.sellingPricePerBaseUnit}
                  onChange={(e) => setFormData({ ...formData, sellingPricePerBaseUnit: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="currentStock">Current Stock</Label>
                <Input
                  id="currentStock"
                  type="number"
                  min="0"
                  value={formData.currentStock}
                  onChange={(e) => setFormData({ ...formData, currentStock: Number(e.target.value) })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="minStockLevel">Minimum Stock</Label>
                <Input
                  id="minStockLevel"
                  type="number"
                  min="0"
                  value={formData.minStockLevel}
                  onChange={(e) => setFormData({ ...formData, minStockLevel: Number(e.target.value) })}
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="leadTimeDays">Lead Time Days</Label>
              <Input
                id="leadTimeDays"
                type="number"
                min="0"
                value={formData.leadTimeDays}
                onChange={(e) => setFormData({ ...formData, leadTimeDays: Number(e.target.value) })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Saving..." : product ? "Update Product" : "Add Product"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
