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
import { useToast } from "@/hooks/use-toast"
import { api } from "@/lib/api"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Plus, Trash2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

interface Product {
  id: number
  name: string
  sku: string
  price: number
}

interface Customer {
  id: number
  name: string
  contactNumber: string
  email?: string
  gstNumber?: string
}

interface InvoiceItem {
  productId: number
  productName?: string
  quantity: number
  unitPrice: number
  discount: number
}

interface InvoiceFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function InvoiceFormDialog({ open, onOpenChange, onSuccess }: InvoiceFormDialogProps) {
  const { toast } = useToast()
  const [isLoading, setIsLoading] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [customerId, setCustomerId] = useState<string>("")
  const [invoiceItems, setInvoiceItems] = useState<InvoiceItem[]>([
    { productId: 0, quantity: 1, unitPrice: 0, discount: 0 },
  ])
  const [paymentMethod, setPaymentMethod] = useState("CASH")

  useEffect(() => {
    if (open) {
      fetchProducts()
      fetchCustomers()
    }
  }, [open])

  const fetchProducts = async () => {
    try {
      // handle API returning either an array or a paged { content: [] } response
      const data = await api.get<any>("/api/products?size=100")
      const items = Array.isArray(data) ? data : data?.content || []
      // map backend product shape to local Product with `price` field
      const mapped: Product[] = items.map((p: any) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        price: p.sellingPricePerBaseUnit ?? p.price ?? 0,
      }))
      setProducts(mapped)
    } catch (error) {
      console.error("Failed to fetch products:", error)
    }
  }

  const fetchCustomers = async () => {
    try {
      const data = await api.get<any>("/api/customers")
      const items = Array.isArray(data) ? data : data?.content || []
      const mapped = items.map((c: any) => ({
        id: c.id,
        name: c.name,
        contactNumber: c.contactNumber,
        email: c.email,
        gstNumber: c.gstNumber,
      }))
      setCustomers(mapped)
    } catch (error) {
      console.error("Failed to fetch customers:", error)
    }
  }

  const handleProductChange = (index: number, productId: string) => {
    const product = products.find((p) => p.id === Number(productId))
    if (product) {
      const newItems = [...invoiceItems]
      newItems[index] = {
        ...newItems[index],
        productId: product.id,
        productName: product.name,
        unitPrice: product.price,
      }
      setInvoiceItems(newItems)
    }
  }

  const handleQuantityChange = (index: number, quantity: number) => {
    const newItems = [...invoiceItems]
    newItems[index].quantity = quantity
    setInvoiceItems(newItems)
  }

  const handleDiscountChange = (index: number, discount: number) => {
    const newItems = [...invoiceItems]
    newItems[index].discount = discount
    setInvoiceItems(newItems)
  }

  const addItem = () => {
    setInvoiceItems([...invoiceItems, { productId: 0, quantity: 1, unitPrice: 0, discount: 0 }])
  }

  const removeItem = (index: number) => {
    if (invoiceItems.length > 1) {
      setInvoiceItems(invoiceItems.filter((_, i) => i !== index))
    }
  }

  const calculateSubtotal = () => {
    return invoiceItems.reduce((sum, item) => {
      const itemTotal = item.quantity * item.unitPrice
      const discountAmount = (itemTotal * item.discount) / 100
      return sum + (itemTotal - discountAmount)
    }, 0)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!customerId) {
      toast({
        variant: "destructive",
        title: "Customer required",
        description: "Please select a customer",
      })
      return
    }

    const invalidItems = invoiceItems.filter((item) => !item.productId || item.quantity <= 0)
    if (invalidItems.length > 0) {
      toast({
        variant: "destructive",
        title: "Invalid items",
        description: "Please fill in all item details",
      })
      return
    }

    setIsLoading(true)

    try {
      const selectedCustomer = customers.find((customer) => customer.id === Number(customerId))
      if (!selectedCustomer) {
        throw new Error("Selected customer was not found")
      }

      const invoiceData = {
        customerName: selectedCustomer.name,
        contactNumber: selectedCustomer.contactNumber,
        email: selectedCustomer.email || "",
        gstNumber: selectedCustomer.gstNumber || "",
        taxRate: 0,
        items: invoiceItems.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      }

      await api.post("/api/invoices", invoiceData)
      toast({
        title: "Invoice created",
        description: "Invoice has been created successfully",
      })
      onSuccess()
      onOpenChange(false)
      // Reset form
      setCustomerId("")
      setInvoiceItems([{ productId: 0, quantity: 1, unitPrice: 0, discount: 0 }])
      setPaymentMethod("CASH")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to create invoice",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Invoice</DialogTitle>
          <DialogDescription>Generate a new invoice for a customer</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-6 py-4">
            {/* Customer Selection */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="customer">Customer</Label>
                <Select value={customerId} onValueChange={setCustomerId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {customers.map((customer) => (
                      <SelectItem key={customer.id} value={customer.id.toString()}>
                        {customer.name} ({customer.contactNumber})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentMethod">Payment Method</Label>
                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CASH">Cash</SelectItem>
                    <SelectItem value="CARD">Card</SelectItem>
                    <SelectItem value="UPI">UPI</SelectItem>
                    <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Invoice Items */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Invoice Items</Label>
                <Button type="button" variant="outline" size="sm" onClick={addItem}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Item
                </Button>
              </div>

              {invoiceItems.map((item, index) => (
                <Card key={index}>
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-12 gap-4 items-end">
                      <div className="col-span-4 space-y-2">
                        <Label>Product</Label>
                        <Select
                          value={item.productId.toString()}
                          onValueChange={(value) => handleProductChange(index, value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select product" />
                          </SelectTrigger>
                          <SelectContent>
                            {products.map((product) => (
                              <SelectItem key={product.id} value={product.id.toString()}>
                                {product.name} - ${product.price}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="col-span-2 space-y-2">
                        <Label>Quantity</Label>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleQuantityChange(index, Number(e.target.value))}
                        />
                      </div>

                      <div className="col-span-2 space-y-2">
                        <Label>Unit Price</Label>
                        <Input type="number" step="0.01" value={item.unitPrice} disabled />
                      </div>

                      <div className="col-span-2 space-y-2">
                        <Label>Discount (%)</Label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="0.1"
                          value={item.discount}
                          onChange={(e) => handleDiscountChange(index, Number(e.target.value))}
                        />
                      </div>

                      <div className="col-span-1 space-y-2">
                        <Label>Total</Label>
                        <div className="font-bold text-sm">
                          ${((item.quantity * item.unitPrice * (100 - item.discount)) / 100).toFixed(2)}
                        </div>
                      </div>

                      <div className="col-span-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-destructive"
                          onClick={() => removeItem(index)}
                          disabled={invoiceItems.length === 1}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Summary */}
            <div className="flex justify-end">
              <div className="space-y-2 min-w-[200px]">
                <div className="flex justify-between text-sm">
                  <span>Subtotal:</span>
                  <span className="font-medium">${calculateSubtotal().toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t">
                  <span>Total:</span>
                  <span>${calculateSubtotal().toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Creating..." : "Create Invoice"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
