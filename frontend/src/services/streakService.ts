import { api } from './api'
import {
  StreakResponse,
  TodayCheckin,
  CalendarData,
} from '@/types'

export const streakService = {
  async getStreaks(): Promise<StreakResponse> {
    const response = await api.get<StreakResponse>('/streaks/')
    return response.data
  },

  async checkToday(): Promise<TodayCheckin> {
    const response = await api.get<TodayCheckin>('/streaks/check-today')
    return response.data
  },

  async getCalendar(year: number, month: number): Promise<CalendarData> {
    const response = await api.get<CalendarData>('/streaks/calendar', {
      params: { year, month },
    })
    return response.data
  },
}
