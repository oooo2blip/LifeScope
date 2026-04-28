import { api } from './api'
import { Record, GroupByType, AggregatedDataPoint, SummaryStatistics } from '@/types'

export interface RecordCreate {
  value: number
  timestamp: string
  note?: string
  category_id: number
}

export interface RecordUpdate {
  value?: number
  timestamp?: string
  note?: string
  category_id?: number
}

export interface RecordFilter {
  start_date?: string
  end_date?: string
  category_id?: number
  category_type?: string
}

export const recordService = {
  async getAll(filter?: RecordFilter): Promise<Record[]> {
    const response = await api.get<Record[]>('/records/', {
      params: filter,
    })
    return response.data
  },

  async getById(id: number): Promise<Record> {
    const response = await api.get<Record>(`/records/${id}`)
    return response.data
  },

  async create(data: RecordCreate): Promise<Record> {
    const response = await api.post<Record>('/records/', data)
    return response.data
  },

  async update(id: number, data: RecordUpdate): Promise<Record> {
    const response = await api.put<Record>(`/records/${id}`, data)
    return response.data
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/records/${id}`)
  },

  async getAggregatedStatistics(
    params: {
      start_date?: string
      end_date?: string
      group_by: GroupByType
    }
  ): Promise<AggregatedDataPoint[]> {
    const response = await api.get<AggregatedDataPoint[]>('/records/statistics/aggregated', {
      params,
    })
    return response.data
  },

  async getSummaryStatistics(params?: {
    start_date?: string
    end_date?: string
  }): Promise<SummaryStatistics> {
    const response = await api.get<SummaryStatistics>('/records/statistics/summary', {
      params,
    })
    return response.data
  },
}
