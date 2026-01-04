const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"

// Response Types matching backend DTOs
export interface ProductResponse {
  id: number
  name: string
  sku: string
  sellingPricePerBaseUnit: number
  unitType: string
  baseUnit: string
  currentStock: number
  leadTimeDays: number
  category?: string
  description?: string
  costPrice?: number
  reorderLevel?: number
}

export interface CustomerResponse {
  id: number
  name: string
  contactNumber: string
  email?: string
  gstNumber?: string
}

export interface InvoiceResponse {
  id: number
  invoiceNumber: string
  customerName: string
  contactNumber: string
  email?: string
  gstNumber?: string
  invoiceDate: string
  taxRate: number
  subTotal: number
  taxAmount: number
  discount: number
  totalAmount: number
  items: InvoiceItemResponse[]
}

export interface InvoiceItemResponse {
  id: number
  productId: number
  productName: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  size: number
  number: number
}

export interface JwtResponse {
  token: string
  id: number
  username: string
  email: string
  roles: string[]
}

export interface ReplenishmentSuggestion {
  productId: number
  currentStock: number
  predictedDemandNextMonth: number
  suggestedReorderQuantity: number
  suggestedReorderDate: string
  daysUntilStockout: number
  stockoutRiskScore: number
}

export interface ForecastResponse {
  productId: number
  generatedAt: string
  forecastingWindow: string
  predictedTotalRevenue: number
  dailyPredictions: DailyPrediction[]
}

export interface DailyPrediction {
  date: string
  predictedUnits: number
  predictedRevenue: number
}

export interface PredictionResponse {
  productId: number
  predictionDate: string
  timeHorizon: string
  predictedTotalSales: number
  dailyForecast: DailyPrediction[]
}

export interface TopProductResponse {
  id: number
  name: string
  sku: string
  unitType: string
  currentStock: number
  performanceMetric: number
}

class ApiClient {
  private baseURL: string

  constructor(baseURL: string) {
    this.baseURL = baseURL
  }

  private getAuthHeader(): HeadersInit {
    if (typeof window === "undefined") return {}
    const token = localStorage.getItem("token")
    return token ? { Authorization: `Bearer ${token}` } : {}
  }

  async get<T>(endpoint: string, params?: Record<string, string | number>): Promise<T> {
    const url = new URL(`${this.baseURL}${endpoint}`)
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        url.searchParams.append(key, String(value))
      })
    }

    console.log("[v0] GET request:", url.toString())

    try {
      const response = await fetch(url.toString(), {
        headers: this.getAuthHeader(),
        mode: "cors",
      })

      if (!response.ok) {
        // try to parse JSON error body for a friendly message
        let errorText = await response.text()
        let parsedObj: any = null
        try {
          parsedObj = JSON.parse(errorText)
          const msg = parsedObj?.message || JSON.stringify(parsedObj)
          const statusInfo = parsedObj?.status || response.status
          const pathInfo = parsedObj?.path || parsedObj?.path?.replace?.('uri=', '') || ''
          errorText = `${msg} (status: ${statusInfo}${pathInfo ? `, path: ${pathInfo}` : ""})`
        } catch (e) {
          // keep original text if not JSON
        }
        console.error("[v0] GET error:", errorText)
        const err = new Error(errorText || `Request failed: ${response.statusText}`)
        if (parsedObj) (err as any).serverError = parsedObj
        throw err
      }

      const data = await response.json()
      console.log("[v0] GET response:", data)
      return data
    } catch (error) {
      console.error("[v0] GET fetch error:", error)
      throw error
    }
  }

  async post<T>(endpoint: string, data: unknown): Promise<T> {
    console.log("[v0] POST request:", `${this.baseURL}${endpoint}`, data)

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...this.getAuthHeader(),
        },
        body: JSON.stringify(data),
        mode: "cors",
      })

      if (!response.ok) {
        let error = await response.text()
        let parsedObj: any = null
        try {
          parsedObj = JSON.parse(error)
          const msg = parsedObj?.message || JSON.stringify(parsedObj)
          const statusInfo = parsedObj?.status || response.status
          const pathInfo = parsedObj?.path || parsedObj?.path?.replace?.('uri=', '') || ''
          error = `${msg} (status: ${statusInfo}${pathInfo ? `, path: ${pathInfo}` : ""})`
        } catch (e) {
          // keep text
        }
        console.error("[v0] POST error:", error)
        const err = new Error(error || `Request failed: ${response.statusText}`)
        if (parsedObj) (err as any).serverError = parsedObj
        throw err
      }

      const contentType = response.headers.get("content-type")
      if (contentType && contentType.includes("application/json")) {
        const responseData = await response.json()
        console.log("[v0] POST response:", responseData)
        return responseData
      } else {
        const textData = await response.text()
        console.log("[v0] POST text response:", textData)
        return textData as T
      }
    } catch (error) {
      console.error("[v0] POST fetch error:", error)
      throw error
    }
  }

  async put<T>(endpoint: string, data: unknown): Promise<T> {
    console.log("[v0] PUT request:", `${this.baseURL}${endpoint}`, data)

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...this.getAuthHeader(),
        },
        body: JSON.stringify(data),
        mode: "cors",
      })

      if (!response.ok) {
        let errorText = await response.text()
        let parsedObj: any = null
        try {
          parsedObj = JSON.parse(errorText)
          const msg = parsedObj?.message || JSON.stringify(parsedObj)
          const statusInfo = parsedObj?.status || response.status
          const pathInfo = parsedObj?.path || parsedObj?.path?.replace?.('uri=', '') || ''
          errorText = `${msg} (status: ${statusInfo}${pathInfo ? `, path: ${pathInfo}` : ""})`
        } catch (e) {
          // keep original
        }
        console.error("[v0] PUT error:", errorText)
        const err = new Error(errorText || `Request failed: ${response.statusText}`)
        if (parsedObj) (err as any).serverError = parsedObj
        throw err
      }

      const responseData = await response.json()
      console.log("[v0] PUT response:", responseData)
      return responseData
    } catch (error) {
      console.error("[v0] PUT fetch error:", error)
      throw error
    }
  }

  async delete(endpoint: string): Promise<void> {
    console.log("[v0] DELETE request:", `${this.baseURL}${endpoint}`)

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: "DELETE",
        headers: this.getAuthHeader(),
        mode: "cors",
      })

      if (!response.ok) {
        let errorText = await response.text()
        let parsedObj: any = null
        try {
          parsedObj = JSON.parse(errorText)
          const msg = parsedObj?.message || JSON.stringify(parsedObj)
          const statusInfo = parsedObj?.status || response.status
          const pathInfo = parsedObj?.path || parsedObj?.path?.replace?.('uri=', '') || ''
          errorText = `${msg} (status: ${statusInfo}${pathInfo ? `, path: ${pathInfo}` : ""})`
        } catch (e) {
          // keep original
        }
        console.error("[v0] DELETE error:", errorText)
        const err = new Error(errorText || `Request failed: ${response.statusText}`)
        if (parsedObj) (err as any).serverError = parsedObj
        throw err
      }
      console.log("[v0] DELETE success")
    } catch (error) {
      console.error("[v0] DELETE fetch error:", error)
      throw error
    }
  }

  async downloadPdf(endpoint: string): Promise<Blob> {
    console.log("[v0] Download PDF:", `${this.baseURL}${endpoint}`)
    const response = await fetch(`${this.baseURL}${endpoint}`, {
      headers: this.getAuthHeader(),
      mode: "cors",
    })

    if (!response.ok) {
      // try to extract message
      let errorText = await response.text()
      let parsedObj: any = null
      try {
        parsedObj = JSON.parse(errorText)
        const msg = parsedObj?.message || JSON.stringify(parsedObj)
        const statusInfo = parsedObj?.status || response.status
        const pathInfo = parsedObj?.path || parsedObj?.path?.replace?.('uri=', '') || ''
        errorText = `${msg} (status: ${statusInfo}${pathInfo ? `, path: ${pathInfo}` : ""})`
      } catch (e) {
        // keep
      }
      const err = new Error(errorText || `Request failed: ${response.statusText}`)
      if (parsedObj) (err as any).serverError = parsedObj
      throw err
    }

    return response.blob()
  }
}

export const api = new ApiClient(API_BASE_URL)
