import { api } from './api'
import {
  InsightResponse,
  WeekComparisonResponse,
} from '@/types'

export const insightService = {
  async analyze(): Promise<InsightResponse> {
    const response = await api.get<InsightResponse>('/insights/analyze')
    return response.data
  },

  async getWeeklyComparison(): Promise<WeekComparisonResponse> {
    const response = await api.get<WeekComparisonResponse>('/insights/weekly-comparison')
    return response.data
  },
}
