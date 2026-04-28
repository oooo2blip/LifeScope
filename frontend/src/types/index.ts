export interface User {
  id: number
  username: string
  email: string
  is_active: boolean
  created_at: string
}

export type CategoryType = '学习' | '工作' | '运动' | '心情' | '自定义'

export interface Category {
  id: number
  name: string
  color: string
  type: CategoryType
  is_default: boolean
  created_at: string
  user_id: number
}

export interface RecordCategory {
  id: number
  name: string
  color: string
  type: CategoryType
}

export type GroupByType = 'day' | 'week' | 'month'

export interface AggregatedDataPoint {
  period: string
  [key: string]: number | string | undefined
}

export interface SummaryStatistics {
  total_value: number
  total_count: number
  average_value: number
  categories: Array<{
    name: string
    color: string
    total_value: number
    record_count: number
  }>
  top_category: {
    name: string
    color: string
    total_value: number
    record_count: number
  } | null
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
