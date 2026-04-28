import { create } from 'zustand'
import { Record, Category, TimeRange, TimeRangeType, Insight, Goal, StreakResponse, TodayCheckin, ReminderPreference, WeekComparisonResponse } from '@/types'
import { recordService, RecordFilter } from '@/services/recordService'
import { categoryService } from '@/services/categoryService'
import { insightService } from '@/services/insightService'
import { goalService } from '@/services/goalService'
import { streakService } from '@/services/streakService'
import { reminderService } from '@/services/reminderService'
import {
  startOfToday,
  endOfToday,
  startOfWeek,
  endOfWeek,
  startOfMonth,
  endOfMonth,
  isWithinInterval,
  parseISO,
  formatISO,
} from 'date-fns'
import { zhCN } from 'date-fns/locale'

interface DataState {
  records: Record[]
  filteredRecords: Record[]
  categories: Category[]
  timeRange: TimeRange
  isLoading: boolean
  error: string | null
  insights: Insight[]
  goals: Goal[]
  streaks: StreakResponse | null
  todayCheckin: TodayCheckin | null
  reminderPreference: ReminderPreference | null
  weekComparison: WeekComparisonResponse | null

  setTimeRange: (type: TimeRangeType, startDate?: Date, endDate?: Date) => void
  fetchRecords: (filter?: RecordFilter) => Promise<void>
  fetchCategories: () => Promise<void>
  addRecord: (data: Parameters<typeof recordService.create>[0]) => Promise<void>
  updateRecord: (id: number, data: Parameters<typeof recordService.update>[1]) => Promise<void>
  deleteRecord: (id: number) => Promise<void>
  addCategory: (data: Parameters<typeof categoryService.create>[0]) => Promise<void>
  updateCategory: (id: number, data: Parameters<typeof categoryService.update>[1]) => Promise<void>
  deleteCategory: (id: number) => Promise<void>
  generateInsights: () => Promise<void>
  filterRecordsByTimeRange: () => void
  clearError: () => void

  fetchGoals: (status?: string) => Promise<void>
  addGoal: (data: Parameters<typeof goalService.create>[0]) => Promise<void>
  updateGoal: (id: number, data: Parameters<typeof goalService.update>[1]) => Promise<void>
  deleteGoal: (id: number) => Promise<void>

  fetchStreaks: () => Promise<void>
  fetchTodayCheckin: () => Promise<void>

  fetchReminderPreference: () => Promise<void>
  updateReminderPreference: (data: Parameters<typeof reminderService.updatePreferences>[0]) => Promise<void>

  fetchWeekComparison: () => Promise<void>
}

const getDefaultTimeRange = (): TimeRange => {
  const now = new Date()
  return {
    type: 'week',
    startDate: startOfWeek(now, { weekStartsOn: 1 }),
    endDate: endOfWeek(now, { weekStartsOn: 1 }),
  }
}

export const useDataStore = create<DataState>((set, get) => ({
  records: [],
  filteredRecords: [],
  categories: [],
  timeRange: getDefaultTimeRange(),
  isLoading: false,
  error: null,
  insights: [],
  goals: [],
  streaks: null,
  todayCheckin: null,
  reminderPreference: null,
  weekComparison: null,

  setTimeRange: (type: TimeRangeType, startDate?: Date, endDate?: Date) => {
    const now = new Date()
    let start: Date
    let end: Date

    switch (type) {
      case 'today':
        start = startOfToday()
        end = endOfToday()
        break
      case 'week':
        start = startOfWeek(now, { weekStartsOn: 1 })
        end = endOfWeek(now, { weekStartsOn: 1 })
        break
      case 'month':
        start = startOfMonth(now)
        end = endOfMonth(now)
        break
      case 'custom':
        start = startDate || startOfWeek(now, { weekStartsOn: 1 })
        end = endDate || endOfWeek(now, { weekStartsOn: 1 })
        break
      default:
        start = startOfWeek(now, { weekStartsOn: 1 })
        end = endOfWeek(now, { weekStartsOn: 1 })
    }

    set({
      timeRange: {
        type,
        startDate: start,
        endDate: end,
      },
    })

    get().filterRecordsByTimeRange()
  },

  fetchRecords: async (filter?: RecordFilter) => {
    set({ isLoading: true, error: null })
    try {
      const records = await recordService.getAll(filter)
      set({ records, isLoading: false })
      get().filterRecordsByTimeRange()
      await get().generateInsights()
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '获取记录失败'
      set({ isLoading: false, error: errorMessage })
    }
  },

  fetchCategories: async () => {
    set({ isLoading: true, error: null })
    try {
      const categories = await categoryService.getAll()
      set({ categories, isLoading: false })
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '获取分类失败'
      set({ isLoading: false, error: errorMessage })
    }
  },

  addRecord: async (data) => {
    set({ isLoading: true, error: null })
    try {
      const newRecord = await recordService.create(data)
      set((state) => ({
        records: [newRecord, ...state.records],
        isLoading: false,
      }))
      get().filterRecordsByTimeRange()
      await get().generateInsights()
      await get().fetchTodayCheckin()
      await get().fetchStreaks()
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '添加记录失败'
      set({ isLoading: false, error: errorMessage })
      throw error
    }
  },

  updateRecord: async (id, data) => {
    set({ isLoading: true, error: null })
    try {
      const updatedRecord = await recordService.update(id, data)
      set((state) => ({
        records: state.records.map((r) => (r.id === id ? updatedRecord : r)),
        isLoading: false,
      }))
      get().filterRecordsByTimeRange()
      await get().generateInsights()
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '更新记录失败'
      set({ isLoading: false, error: errorMessage })
      throw error
    }
  },

  deleteRecord: async (id) => {
    set({ isLoading: true, error: null })
    try {
      await recordService.delete(id)
      set((state) => ({
        records: state.records.filter((r) => r.id !== id),
        isLoading: false,
      }))
      get().filterRecordsByTimeRange()
      await get().generateInsights()
      await get().fetchTodayCheckin()
      await get().fetchStreaks()
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '删除记录失败'
      set({ isLoading: false, error: errorMessage })
      throw error
    }
  },

  addCategory: async (data) => {
    set({ isLoading: true, error: null })
    try {
      const newCategory = await categoryService.create(data)
      set((state) => ({
        categories: [...state.categories, newCategory],
        isLoading: false,
      }))
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '添加分类失败'
      set({ isLoading: false, error: errorMessage })
      throw error
    }
  },

  updateCategory: async (id, data) => {
    set({ isLoading: true, error: null })
    try {
      const updatedCategory = await categoryService.update(id, data)
      set((state) => ({
        categories: state.categories.map((c) => (c.id === id ? updatedCategory : c)),
        isLoading: false,
      }))
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '更新分类失败'
      set({ isLoading: false, error: errorMessage })
      throw error
    }
  },

  deleteCategory: async (id) => {
    set({ isLoading: true, error: null })
    try {
      await categoryService.delete(id)
      set((state) => ({
        categories: state.categories.filter((c) => c.id !== id),
        isLoading: false,
      }))
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '删除分类失败'
      set({ isLoading: false, error: errorMessage })
      throw error
    }
  },

  filterRecordsByTimeRange: () => {
    const { records, timeRange } = get()
    const filtered = records.filter((record) => {
      const recordDate = parseISO(record.timestamp)
      return isWithinInterval(recordDate, {
        start: timeRange.startDate,
        end: timeRange.endDate,
      })
    })
    set({ filteredRecords: filtered })
  },

  generateInsights: async () => {
    try {
      const response = await insightService.analyze()
      set({ insights: response.insights })
    } catch (error) {
      const { filteredRecords, categories } = get()
      const insights: Insight[] = []

      if (filteredRecords.length === 0) {
        set({
          insights: [
            {
              id: 'empty',
              title: '开始记录',
              description: '添加你的第一条记录，开始追踪你的生活数据吧！',
              type: 'neutral',
              icon: 'sparkles',
            },
          ],
        })
        return
      }

      const totalValue = filteredRecords.reduce((sum, r) => sum + r.value, 0)
      const avgValue = totalValue / filteredRecords.length

      const categoryStats = new Map<number, { name: string; color: string; value: number; count: number }>()
      filteredRecords.forEach((r) => {
        const cat = categoryStats.get(r.category.id)
        if (cat) {
          cat.value += r.value
          cat.count += 1
        } else {
          categoryStats.set(r.category.id, {
            name: r.category.name,
            color: r.category.color,
            value: r.value,
            count: 1,
          })
        }
      })

      let topCategory: { name: string; value: number } | null = null
      categoryStats.forEach((stat) => {
        if (!topCategory || stat.value > topCategory.value) {
          topCategory = { name: stat.name, value: stat.value }
        }
      })

      if (topCategory) {
        insights.push({
          id: 'top-category',
          title: '最活跃的领域',
          description: `你在"${topCategory.name}"上投入最多，共 ${topCategory.value.toFixed(1)} 小时/次。`,
          type: 'positive',
          icon: 'trending-up',
        })
      }

      if (avgValue > 2) {
        insights.push({
          id: 'high-avg',
          title: '高效的记录',
          description: `你平均每次记录 ${avgValue.toFixed(1)} 单位，保持这个势头！`,
          type: 'positive',
          icon: 'trophy',
        })
      }

      const studyRecords = filteredRecords.filter((r) => r.category.type === '学习')
      const studyValue = studyRecords.reduce((sum, r) => sum + r.value, 0)
      if (studyValue >= 10) {
        insights.push({
          id: 'study-progress',
          title: '学习进度良好',
          description: `你已经学习了 ${studyValue.toFixed(1)} 小时，继续保持！`,
          type: 'positive',
          icon: 'book-open',
        })
      }

      const moodRecords = filteredRecords.filter((r) => r.category.type === '心情')
      if (moodRecords.length > 0) {
        const goodMoods = moodRecords.filter((r) => r.category.name.includes('好'))
        if (goodMoods.length > moodRecords.length / 2) {
          insights.push({
            id: 'good-mood',
            title: '心情愉悦',
            description: '大部分时间你都保持着好心情，这很棒！',
            type: 'positive',
            icon: 'smile',
          })
        }
      }

      const todayRecords = filteredRecords.filter((r) => {
        const recordDate = parseISO(r.timestamp)
        const today = startOfToday()
        const endToday = endOfToday()
        return isWithinInterval(recordDate, { start: today, end: endToday })
      })

      if (todayRecords.length === 0) {
        insights.push({
          id: 'no-today',
          title: '今日提醒',
          description: '今天还没有记录任何数据，去添加一条吧！',
          type: 'warning',
          icon: 'alert-circle',
        })
      }

      set({ insights })
    }
  },

  clearError: () => {
    set({ error: null })
  },

  fetchGoals: async (status?: string) => {
    set({ isLoading: true, error: null })
    try {
      const goals = await goalService.getAll(status)
      set({ goals, isLoading: false })
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '获取目标失败'
      set({ isLoading: false, error: errorMessage })
    }
  },

  addGoal: async (data) => {
    set({ isLoading: true, error: null })
    try {
      const newGoal = await goalService.create(data)
      set((state) => ({
        goals: [newGoal, ...state.goals],
        isLoading: false,
      }))
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '创建目标失败'
      set({ isLoading: false, error: errorMessage })
      throw error
    }
  },

  updateGoal: async (id, data) => {
    set({ isLoading: true, error: null })
    try {
      const updatedGoal = await goalService.update(id, data)
      set((state) => ({
        goals: state.goals.map((g) => (g.id === id ? updatedGoal : g)),
        isLoading: false,
      }))
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '更新目标失败'
      set({ isLoading: false, error: errorMessage })
      throw error
    }
  },

  deleteGoal: async (id) => {
    set({ isLoading: true, error: null })
    try {
      await goalService.delete(id)
      set((state) => ({
        goals: state.goals.filter((g) => g.id !== id),
        isLoading: false,
      }))
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '删除目标失败'
      set({ isLoading: false, error: errorMessage })
      throw error
    }
  },

  fetchStreaks: async () => {
    set({ isLoading: true, error: null })
    try {
      const streaks = await streakService.getStreaks()
      set({ streaks, isLoading: false })
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '获取连续打卡数据失败'
      set({ isLoading: false, error: errorMessage })
    }
  },

  fetchTodayCheckin: async () => {
    set({ isLoading: true, error: null })
    try {
      const todayCheckin = await streakService.checkToday()
      set({ todayCheckin, isLoading: false })
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '获取今日打卡状态失败'
      set({ isLoading: false, error: errorMessage })
    }
  },

  fetchReminderPreference: async () => {
    set({ isLoading: true, error: null })
    try {
      const preference = await reminderService.getPreferences()
      set({ reminderPreference: preference, isLoading: false })
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '获取提醒偏好失败'
      set({ isLoading: false, error: errorMessage })
    }
  },

  updateReminderPreference: async (data) => {
    set({ isLoading: true, error: null })
    try {
      const updatedPreference = await reminderService.updatePreferences(data)
      set({ reminderPreference: updatedPreference, isLoading: false })
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '更新提醒偏好失败'
      set({ isLoading: false, error: errorMessage })
      throw error
    }
  },

  fetchWeekComparison: async () => {
    set({ isLoading: true, error: null })
    try {
      const comparison = await insightService.getWeeklyComparison()
      set({ weekComparison: comparison, isLoading: false })
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : '获取周对比数据失败'
      set({ isLoading: false, error: errorMessage })
    }
  },
}))
