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

export type InsightType = 'positive' | 'neutral' | 'warning'

export type TrendDirection = '上升' | '下降' | '稳定'

export interface TrendInsight {
  category_type: string
  direction: TrendDirection
  change_percentage: number
  current_value: number
  previous_value: number
}

export interface PeriodicityInsight {
  category_type: string
  has_pattern: boolean
  pattern_description?: string
  active_days: string[]
}

export interface AnomalyInsight {
  category_type: string
  anomaly_type: string
  value: number
  expected_value: number
  deviation_percentage: number
  timestamp: string
}

export interface Insight {
  id: string
  title: string
  description: string
  type: InsightType
  icon: string
  trend_data?: TrendInsight
  periodicity_data?: PeriodicityInsight
  anomaly_data?: AnomalyInsight
}

export interface InsightResponse {
  insights: Insight[]
  summary: string
  generated_at: string
}

export type GoalType = '学习' | '工作' | '运动'

export type GoalPeriod = '每日' | '每周'

export type GoalStatus = '进行中' | '已完成' | '未完成'

export interface Goal {
  id: number
  type: GoalType
  target_value: number
  current_value: number
  period: GoalPeriod
  start_date: string
  end_date: string
  status: GoalStatus
  created_at: string
  updated_at: string
  progress_percentage: number
}

export interface GoalCreate {
  type: GoalType
  target_value: number
  period: GoalPeriod
  start_date: string
  end_date: string
}

export interface GoalUpdate {
  type?: GoalType
  target_value?: number
  period?: GoalPeriod
  start_date?: string
  end_date?: string
  status?: GoalStatus
}

export interface GoalsSummary {
  total_goals: number
  active_goals: number
  completed_goals: number
  failed_goals: number
  completion_rate: number
}

export interface StreakInfo {
  current_streak: number
  longest_streak: number
  last_record_date?: string
  is_broken: boolean
}

export interface StreakResponse {
  streaks: {
    [key: string]: StreakInfo
  }
  overall_streak: StreakInfo
}

export interface TodayCheckin {
  today: string
  checkin_status: {
    [key: string]: boolean
  }
  has_checked_in_today: boolean
  today_record_count: number
}

export interface CalendarDay {
  date: string
  has_record: boolean
  record_count: number
  day_of_week: number
}

export interface CalendarData {
  year: number
  month: number
  calendar: {
    [key: string]: CalendarDay
  }
}

export interface ReminderPreference {
  id: number
  reminder_time?: string
  is_enabled: boolean
  created_at: string
  updated_at: string
  user_id: number
}

export interface ReminderPreferenceCreate {
  reminder_time?: string
  is_enabled: boolean
}

export interface ReminderPreferenceUpdate {
  reminder_time?: string
  is_enabled?: boolean
}

export interface ReminderCheck {
  should_remind: boolean
  reason: string
  reminder_time?: string
  current_time?: string
}

export interface WeekComparison {
  category_type: string
  this_week_value: number
  last_week_value: number
  change_percentage: number
  change_direction: string
}

export interface WeekComparisonResponse {
  comparisons: WeekComparison[]
  overall_summary: string
}

export interface ExportFilter {
  start_date?: string
  end_date?: string
}
