import { api } from './api'
import {
  Goal,
  GoalCreate,
  GoalUpdate,
  GoalsSummary,
} from '@/types'

export const goalService = {
  async getAll(status?: string): Promise<Goal[]> {
    const response = await api.get<Goal[]>('/goals/', {
      params: status ? { status } : undefined,
    })
    return response.data
  },

  async getById(id: number): Promise<Goal> {
    const response = await api.get<Goal>(`/goals/${id}`)
    return response.data
  },

  async create(data: GoalCreate): Promise<Goal> {
    const response = await api.post<Goal>('/goals/', data)
    return response.data
  },

  async update(id: number, data: GoalUpdate): Promise<Goal> {
    const response = await api.put<Goal>(`/goals/${id}`, data)
    return response.data
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/goals/${id}`)
  },

  async getSummary(): Promise<GoalsSummary> {
    const response = await api.get<GoalsSummary>('/goals/statistics/summary')
    return response.data
  },
}
