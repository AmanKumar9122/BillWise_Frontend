import axios, { type AxiosInstance } from "axios"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080"

// Create axios instance
const axiosClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
})

// Request interceptor to add JWT token
axiosClient.interceptors.request.use(
  (config) => {
    try {
      if (typeof window !== "undefined") {
        const token = localStorage.getItem("token")
        if (token && config.headers) {
          // @ts-ignore - axios types allow headers to be Record<string, any>
          config.headers.Authorization = `Bearer ${token}`
        }
      }
    } catch (e) {
      // ignore - defensive for SSR or unusual environments
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

// Response interceptor for error handling
axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    try {
      if (typeof window !== "undefined" && error.response?.status === 401) {
        // Unauthorized - clear token and redirect to login
        localStorage.removeItem("token")
        localStorage.removeItem("user")
        window.location.href = "/login"
      }
    } catch (e) {
      // ignore
    }
    return Promise.reject(error)
  },
)

export default axiosClient
