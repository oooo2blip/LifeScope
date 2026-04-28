import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useDataStore } from '@/store/dataStore'
import { reminderManager } from '@/utils/reminderManager'
import { Login } from '@/pages/Login'
import { Register } from '@/pages/Register'
import { Dashboard } from '@/pages/Dashboard'
import { Records } from '@/pages/Records'
import { Categories } from '@/pages/Categories'
import { Goals } from '@/components/Goals'
import { Streaks } from '@/components/Streaks'
import { WeekComparisonView } from '@/components/WeekComparison'
import { Export } from '@/components/Export'
import { Reminders } from '@/components/Reminders'
import { Layout } from '@/components/Layout'
import { ProtectedRoute } from '@/components/ProtectedRoute'

function App() {
  const { checkAuth, isLoading: authLoading } = useAuthStore()
  const { fetchCategories } = useDataStore()

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  useEffect(() => {
    const accessToken = localStorage.getItem('accessToken')
    if (accessToken) {
      fetchCategories()
    }
  }, [fetchCategories])

  useEffect(() => {
    const accessToken = localStorage.getItem('accessToken')
    if (accessToken) {
      reminderManager.start()
    }

    return () => {
    }
  }, [])

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="records" element={<Records />} />
        <Route path="categories" element={<Categories />} />
        <Route path="goals" element={<Goals />} />
        <Route path="streaks" element={<Streaks />} />
        <Route path="comparison" element={<WeekComparisonView />} />
        <Route path="export" element={<Export />} />
        <Route path="reminders" element={<Reminders />} />
      </Route>
    </Routes>
  )
}

export default App
