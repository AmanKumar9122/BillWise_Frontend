"use client"

import { useEffect, useState } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Plus, Search, Eye, Download, FileText } from "lucide-react"
import { api } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { InvoiceFormDialog } from "@/components/invoice-form-dialog"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"

interface Invoice {
  id: number
  invoiceNumber: string
  invoiceDate: string
  customerName: string
  totalAmount: number
  items?: { productName: string }[]
}

interface InvoiceDetail {
  id: number
  invoiceNumber: string
  invoiceDate: string
  customerName: string
  contactNumber: string
  email?: string
  gstNumber?: string
  subTotal: number
  taxAmount: number
  discount: number
  totalAmount: number
  items: {
    id: number
    productName: string
    quantity: number
    unitPrice: number
    totalPrice: number
  }[]
  paymentMethod?: string
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceDetail | null>(null)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const { toast } = useToast()

  const fetchInvoices = async () => {
    try {
      setIsLoading(true)
      setFetchError(null)
      // try primary endpoint first
      let data: any = null
      try {
        data = await api.get<{ content: Invoice[] }>("/api/invoices", { size: "100" })
      } catch (e1) {
        console.warn("Primary /api/invoices failed, trying fallback without params...", e1)
        try {
          data = await api.get<{ content: Invoice[] }>("/api/invoices")
        } catch (e2) {
          console.warn("Fallback /api/invoices (no params) failed, trying admin endpoint...", e2)
          try {
            data = await api.get<{ content: Invoice[] }>("/api/admin/invoices", { size: "100" })
          } catch (e3) {
            // all attempts failed
            const err = e3 || e2 || e1
            const msg = err instanceof Error ? err.message : String(err)
            throw new Error(msg || "Failed to fetch invoices from backend")
          }
        }
      }

      setInvoices(data.content || [])
      setFilteredInvoices(data.content || [])
    } catch (error) {
      console.error("Error fetching invoices:", error)
      const msg = error instanceof Error ? error.message : "An error occurred"
      setFetchError(msg)
      toast({
        variant: "destructive",
        title: "Failed to load invoices",
        description: msg,
      })
      // fallback to empty list so UI remains usable
      setInvoices([])
      setFilteredInvoices([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchInvoices()
  }, [])

  useEffect(() => {
    if (searchQuery) {
      const filtered = invoices.filter(
        (invoice) =>
          invoice.invoiceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
          invoice.customerName.toLowerCase().includes(searchQuery.toLowerCase()),
      )
      setFilteredInvoices(filtered)
    } else {
      setFilteredInvoices(invoices)
    }
  }, [searchQuery, invoices])

  const handleViewDetails = async (invoiceId: number) => {
    try {
      const data = await api.get<InvoiceDetail>(`/api/invoices/${invoiceId}/print`)
      setSelectedInvoice(data)
      setIsDetailOpen(true)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to load invoice details",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    }
  }

  const handleDownloadPDF = async (invoiceId: number) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"}/api/invoices/${invoiceId}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        },
      )

      if (!response.ok) {
        throw new Error("Failed to download PDF")
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `invoice-${invoiceId}.pdf`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)

      toast({
        title: "PDF downloaded",
        description: "Invoice PDF has been downloaded",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Failed to download PDF",
        description: error instanceof Error ? error.message : "An error occurred",
      })
    }
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6 animate-slide-up">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Invoice Management</h1>
              <p className="text-muted-foreground mt-1">Create and manage invoices</p>
            </div>
            <Button onClick={() => setIsFormOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              New Invoice
            </Button>
          </div>

          <Card className="border-border/50 shadow-sm">
            <CardHeader className="border-b border-border/50 bg-muted/20">
              <CardTitle>Invoices</CardTitle>
              <CardDescription>View all generated invoices</CardDescription>
              <div className="flex items-center gap-2 pt-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search invoices..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {isLoading ? (
                <div className="flex items-center justify-center h-80">
                  <div className="animate-spin h-12 w-12 border-4 border-primary/30 border-t-primary rounded-full" />
                </div>
              ) : fetchError ? (
                <div className="p-8 text-center">
                  <p className="text-destructive font-medium mb-4">Failed to load invoices: {fetchError}</p>
                  <div className="flex items-center justify-center gap-2">
                    <Button variant="outline" onClick={fetchInvoices}>Retry</Button>
                  </div>
                </div>
              ) : filteredInvoices.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/30 hover:bg-muted/30">
                        <TableHead className="font-semibold">Invoice #</TableHead>
                        <TableHead className="font-semibold">Date</TableHead>
                        <TableHead className="font-semibold">Customer</TableHead>
                        <TableHead className="text-right font-semibold">Amount</TableHead>
                        <TableHead className="text-right font-semibold">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredInvoices.map((invoice) => (
                        <TableRow key={invoice.id} className="hover:bg-muted/20 transition-colors">
                          <TableCell>
                            <p className="font-mono font-medium text-sm">{invoice.invoiceNumber}</p>
                          </TableCell>
                          <TableCell>
                            <p className="text-sm">{new Date(invoice.invoiceDate).toLocaleDateString()}</p>
                          </TableCell>
                          <TableCell>
                            <p className="font-semibold">{invoice.customerName}</p>
                          </TableCell>
                          <TableCell className="text-right">
                            <p className="font-bold">${invoice.totalAmount.toFixed(2)}</p>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-muted"
                                onClick={() => handleViewDetails(invoice.id)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 hover:bg-muted"
                                onClick={() => handleDownloadPDF(invoice.id)}
                              >
                                <Download className="h-3.5 w-3.5" />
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
                    <FileText className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground text-sm">
                    {searchQuery
                      ? "No invoices found matching your search"
                      : "No invoices yet. Create your first invoice!"}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <InvoiceFormDialog open={isFormOpen} onOpenChange={setIsFormOpen} onSuccess={fetchInvoices} />

        {/* Invoice Detail Dialog */}
        <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Invoice Details</DialogTitle>
              <DialogDescription>Complete invoice information</DialogDescription>
            </DialogHeader>
            {selectedInvoice && (
              <div className="space-y-6">
                {/* Header */}
                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Invoice Information</h3>
                    <div className="space-y-1 text-sm">
                      <p>
                        <span className="text-muted-foreground">Invoice #:</span>{" "}
                        <span className="font-mono">{selectedInvoice.invoiceNumber}</span>
                      </p>
                      <p>
                        <span className="text-muted-foreground">Date:</span>{" "}
                        {new Date(selectedInvoice.invoiceDate).toLocaleDateString()}
                      </p>
                      <p>
                        <span className="text-muted-foreground">Payment:</span> {selectedInvoice.paymentMethod}
                      </p>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg mb-2">Customer Information</h3>
                    <div className="space-y-1 text-sm">
                      <p className="font-medium">{selectedInvoice.customerName}</p>
                      <p className="text-muted-foreground">{selectedInvoice.contactNumber}</p>
                      {selectedInvoice.email && <p className="text-muted-foreground">{selectedInvoice.email}</p>}
                      {selectedInvoice.gstNumber && (
                        <p>
                          <span className="text-muted-foreground">GST:</span> {selectedInvoice.gstNumber}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Items */}
                <div>
                  <h3 className="font-semibold text-lg mb-3">Items</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead className="text-right">Qty</TableHead>
                        <TableHead className="text-right">Price</TableHead>
                        <TableHead className="text-right">Discount</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedInvoice.items.map((item, index) => (
                        <TableRow key={index}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{item.productName}</p>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">{item.quantity}</TableCell>
                          <TableCell className="text-right">${item.unitPrice.toFixed(2)}</TableCell>
                          <TableCell className="text-right">{selectedInvoice.discount}%</TableCell>
                          <TableCell className="text-right font-medium">${item.totalPrice.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Totals */}
                <div className="flex justify-end">
                  <div className="space-y-2 min-w-[250px]">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Subtotal:</span>
                      <span>${selectedInvoice.subTotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Tax:</span>
                      <span>${selectedInvoice.taxAmount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold pt-2 border-t">
                      <span>Grand Total:</span>
                      <span>${selectedInvoice.totalAmount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <Button variant="outline" onClick={() => setIsDetailOpen(false)}>
                    Close
                  </Button>
                  <Button onClick={() => handleDownloadPDF(selectedInvoice.id)}>
                    <Download className="mr-2 h-4 w-4" />
                    Download PDF
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
