import { api } from './api'
import { Category } from '@/types'

export interface CategoryCreate {
  name: string
  color: string
  type: '学习' | '运动' | '心情' | '自定义'
}

export interface CategoryUpdate {
  name?: string
  color?: string
  type?: '学习' | '运动' | '心情' | '自定义'
}

export const categoryService = {
  async getAll(): Promise<Category[]> {
    const response = await api.get<Category[]>('/categories/')
    return response.data
  },

  async create(data: CategoryCreate): Promise<Category> {
    const response = await api.post<Category>('/categories/', data)
    return response.data
  },

  async update(id: number, data: CategoryUpdate): Promise<Category> {
    const response = await api.put<Category>(`/categories/${id}`, data)
    return response.data
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/categories/${id}`)
  },
}
