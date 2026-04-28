import { api } from './api'
import {
  ReminderPreference,
  ReminderPreferenceCreate,
  ReminderPreferenceUpdate,
  ReminderCheck,
} from '@/types'

export const reminderService = {
  async getPreferences(): Promise<ReminderPreference> {
    const response = await api.get<ReminderPreference>('/reminders/preferences')
    return response.data
  },

  async createPreferences(data: ReminderPreferenceCreate): Promise<ReminderPreference> {
    const response = await api.post<ReminderPreference>('/reminders/preferences', data)
    return response.data
  },

  async updatePreferences(data: ReminderPreferenceUpdate): Promise<ReminderPreference> {
    const response = await api.put<ReminderPreference>('/reminders/preferences', data)
    return response.data
  },

  async deletePreferences(): Promise<void> {
    await api.delete('/reminders/preferences')
  },

  async checkReminder(): Promise<ReminderCheck> {
    const response = await api.get<ReminderCheck>('/reminders/check')
    return response.data
  },
}
