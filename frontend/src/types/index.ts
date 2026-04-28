export interface User {
  id: number
  username: string
  email: string
  is_active: boolean
  created_at: string
}

export interface Category {
  id: number
  name: string
  color: string
  type: '学习' | '运动' | '心情' | '自定义'
  is_default: boolean
  created_at: string
  user_id: number
}

export interface RecordCategory {
  id: number
  name: string
  color: string
  type: '学习' | '运动' | '心情' | '自定义'
}

export interface Record {
  id: number
  value: number
  timestamp: string
  note: string | null
  created_at: string
  updated_at: string
  category_id: number
  category: RecordCategory
}

export interface Token {
  access_token: string
  refresh_token: string
  token_type: string
}

export type TimeRangeType = 'today' | 'week' | 'month' | 'custom'

export interface TimeRange {
  type: TimeRangeType
  startDate: Date
  endDate: Date
}

export interface Insight {
  id: string
  title: string
  description: string
  type: 'positive' | 'neutral' | 'warning'
  icon: string
}
