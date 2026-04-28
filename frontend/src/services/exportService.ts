import { api } from './api'

export const exportService = {
  async exportCSV(start_date?: string, end_date?: string): Promise<Blob> {
    const response = await api.get('/export/csv', {
      params: { start_date, end_date },
      responseType: 'blob',
    })
    return response.data
  },

  async exportJSON(start_date?: string, end_date?: string): Promise<any> {
    const response = await api.get('/export/json', {
      params: { start_date, end_date },
    })
    return response.data
  },

  async exportCategoriesCSV(): Promise<Blob> {
    const response = await api.get('/export/categories/csv', {
      responseType: 'blob',
    })
    return response.data
  },
}
