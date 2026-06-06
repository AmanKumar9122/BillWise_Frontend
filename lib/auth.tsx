"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import axiosClient from "./axios-client"

interface JwtResponse {
  token: string
  type: string // "Bearer"
  id: number
  username: string
  email: string
  roles: string[] // ["ROLE_ADMIN", "ROLE_MANAGER", "ROLE_USER"]
}

interface User {
  id: number
  username: string
  email: string
  roles: string[]
}

interface AuthContextType {
  user: User | null
  login: (username: string, password: string) => Promise<void>
  logout: () => void
  isLoading: boolean
  hasRole: (role: string) => boolean
  isAdmin: boolean
  isManager: boolean
  isUser: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check for existing token on mount
    const token = localStorage.getItem("token")
    const storedUser = localStorage.getItem("user")

    if (token && storedUser) {
      try {
        setUser(JSON.parse(storedUser))
      } catch (error) {
        localStorage.removeItem("token")
        localStorage.removeItem("user")
      }
    }

    setIsLoading(false)
  }, [])

  const login = async (username: string, password: string) => {
    try {
      const response = await axiosClient.post<JwtResponse>('/api/auth/login', {
        username,
        password,
      })

      // axios returns { data: ... }
      const payload = (response as any).data || response

      const { token, id, username: userName, email, roles } = payload

      const userData: User = {
        id,
        username: userName,
        email,
        roles,
      }

      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(userData))
      setUser(userData)
    } catch (error: any) {
      throw new Error(error.response?.data?.message || 'Login failed')
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
  }

  const hasRole = (role: string) => {
    if (!user) return false
    const normalize = (r: string) => (r.startsWith('ROLE_') ? r.substring(5) : r).toUpperCase()
    const desired = normalize(role)
    const roleRank: Record<string, number> = {
      USER: 1,
      MANAGER: 2,
      ADMIN: 3,
    }
    const desiredRank = roleRank[desired]

    return user.roles.some((currentRole) => {
      const current = normalize(currentRole)
      return desiredRank ? (roleRank[current] || 0) >= desiredRank : current === desired
    })
  }

  const isAdmin = hasRole("ADMIN")
  const isManager = hasRole("MANAGER")
  const isUser = hasRole("USER")

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading, hasRole, isAdmin, isManager, isUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
