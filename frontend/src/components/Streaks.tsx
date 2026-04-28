import { useState, useEffect } from 'react'
import { useDataStore } from '@/store/dataStore'
import { StreakInfo } from '@/types'
import { Flame, Trophy, Calendar as CalendarIcon, Check, X, ChevronLeft, ChevronRight, BookOpen, Briefcase, Dumbbell, Sparkles } from 'lucide-react'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'

const categoryIcons: Record<string, React.ComponentType> = {
  '学习': BookOpen,
  '工作': Briefcase,
  '运动': Dumbbell,
}

const categoryColors: Record<string, string> = {
  '学习': 'text-blue-600 bg-blue-100',
  '工作': 'text-purple-600 bg-purple-100',
  '运动': 'text-green-600 bg-green-100',
}

interface StreakCardProps {
  title: string
  streak: StreakInfo
  icon?: React.ComponentType
  colorClass?: string
}

const StreakCard: React.FC<StreakCardProps> = ({ title, streak, icon: Icon, colorClass }) => {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-gray-900">{title}</h4>
        {Icon && colorClass && (
          <div className={`p-2 rounded-lg ${colorClass}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="text-center p-3 bg-gradient-to-br from-orange-50 to-red-50 rounded-lg">
          <div className="flex items-center justify-center mb-1">
            <Flame className="h-5 w-5 text-orange-500 mr-1" />
            <span className="text-2xl font-bold text-orange-600">{streak.current_streak}</span>
          </div>
          <p className="text-xs text-gray-500">当前连续</p>
        </div>
        <div className="text-center p-3 bg-gradient-to-br from-yellow-50 to-amber-50 rounded-lg">
          <div className="flex items-center justify-center mb-1">
            <Trophy className="h-5 w-5 text-yellow-500 mr-1" />
            <span className="text-2xl font-bold text-yellow-600">{streak.longest_streak}</span>
          </div>
          <p className="text-xs text-gray-500">最长连续</p>
        </div>
      </div>

      {streak.is_broken && streak.current_streak === 0 ? (
        <div className="mt-3 flex items-center text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">
          <X className="h-4 w-4 mr-1" />
          连续已中断，请继续加油！
        </div>
      ) : streak.current_streak > 0 ? (
        <div className="mt-3 flex items-center text-sm text-green-600 bg-green-50 px-3 py-2 rounded-lg">
          <Check className="h-4 w-4 mr-1" />
          已连续打卡 {streak.current_streak} 天，继续保持！
        </div>
      ) : (
        <div className="mt-3 flex items-center text-sm text-gray-500 bg-gray-50 px-3 py-2 rounded-lg">
          <Sparkles className="h-4 w-4 mr-1" />
          开始你的连续打卡之旅吧！
        </div>
      )}
    </div>
  )
}

export const Streaks: React.FC = () => {
  const { streaks, todayCheckin, fetchStreaks, fetchTodayCheckin, isLoading } = useDataStore()
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [calendarData, setCalendarData] = useState<Record<string, { has_record: boolean; record_count: number }>>({})

  useEffect(() => {
    fetchStreaks()
    fetchTodayCheckin()
  }, [fetchStreaks, fetchTodayCheckin])

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd })

  const startDayOfWeek = monthStart.getDay()
  const adjustedStartDay = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1
  const emptyDaysBefore = Array.from({ length: adjustedStartDay }, (_, i) => i)

  const weekDays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

  const getDayStatus = (day: Date) => {
    const dateStr = format(day, 'yyyy-MM-dd')
    if (calendarData[dateStr]) {
      return calendarData[dateStr].has_record ? 'active' : 'inactive'
    }
    return 'unknown'
  }

  const goToPrevMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1))
  }

  const goToNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1))
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">连续打卡</h1>
          <p className="mt-1 text-gray-500">追踪您的连续记录习惯</p>
        </div>
      </div>

      {todayCheckin && (
        <div className={`card p-4 ${
          todayCheckin.has_checked_in_today
            ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200'
            : 'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className={`p-3 rounded-full ${
                todayCheckin.has_checked_in_today ? 'bg-green-100' : 'bg-orange-100'
              }`}>
                {todayCheckin.has_checked_in_today ? (
                  <Check className={`h-6 w-6 ${
                    todayCheckin.has_checked_in_today ? 'text-green-600' : 'text-orange-600'
                  }`} />
                ) : (
                  <X className={`h-6 w-6 ${
                    todayCheckin.has_checked_in_today ? 'text-green-600' : 'text-orange-600'
                  }`} />
                )}
              </div>
              <div className="ml-4">
                <h3 className={`font-semibold ${
                  todayCheckin.has_checked_in_today ? 'text-green-800' : 'text-orange-800'
                }`}>
                  {todayCheckin.has_checked_in_today ? '今日已打卡 ✓' : '今日尚未打卡'}
                </h3>
                <p className={`text-sm ${
                  todayCheckin.has_checked_in_today ? 'text-green-600' : 'text-orange-600'
                }`}>
                  {todayCheckin.has_checked_in_today
                    ? `今日已记录 ${todayCheckin.today_record_count} 条数据`
                    : '快去添加一条记录吧！'}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              {Object.entries(todayCheckin.checkin_status).map(([type, status]) => {
                const Icon = categoryIcons[type]
                const colorClass = status ? categoryColors[type] : 'text-gray-400 bg-gray-100'
                return (
                  <div key={type} className="text-center">
                    <div className={`p-2 rounded-lg ${colorClass} mb-1`}>
                      {Icon && <Icon className="h-5 w-5" />}
                    </div>
                    <span className="text-xs text-gray-500">{type}</span>
                    {status && <Check className="h-3 w-3 text-green-500 mx-auto" />}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {streaks && (
        <div className="space-y-4">
          <StreakCard
            title="总连续打卡"
            streak={streaks.overall_streak}
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Object.entries(streaks.streaks).map(([type, streak]) => {
              const Icon = categoryIcons[type]
              const colorClass = categoryColors[type]
              return (
                <StreakCard
                  key={type}
                  title={type}
                  streak={streak}
                  icon={Icon}
                  colorClass={colorClass}
                />
              )
            })}
          </div>
        </div>
      )}

      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center">
            <CalendarIcon className="h-5 w-5 mr-2" />
            打卡日历
          </h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={goToPrevMonth}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="h-5 w-5 text-gray-600" />
            </button>
            <span className="font-medium text-gray-900 min-w-[120px] text-center">
              {format(currentMonth, 'yyyy年MM月', { locale: zhCN })}
            </span>
            <button
              onClick={goToNextMonth}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRight className="h-5 w-5 text-gray-600" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekDays.map((day) => (
            <div
              key={day}
              className="text-center text-sm font-medium text-gray-500 py-2"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {emptyDaysBefore.map((_, index) => (
            <div key={`empty-${index}`} className="aspect-square" />
          ))}
          {days.map((day) => {
            const dayStatus = getDayStatus(day)
            const isToday = isSameDay(day, new Date())
            return (
              <div
                key={format(day, 'yyyy-MM-dd')}
                className={`aspect-square flex items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                  isToday
                    ? 'ring-2 ring-blue-500 ring-offset-2'
                    : ''
                } ${
                  dayStatus === 'active'
                    ? 'bg-green-100 text-green-700'
                    : dayStatus === 'inactive'
                    ? 'bg-gray-50 text-gray-400'
                    : 'bg-white text-gray-700 hover:bg-gray-50'
                }`}
              >
                {format(day, 'd')}
                {dayStatus === 'active' && (
                  <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-1.5 h-1.5 bg-green-500 rounded-full" />
                )}
              </div>
            )
          })}
        </div>

        <div className="flex items-center justify-center space-x-6 mt-4 pt-4 border-t">
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 rounded bg-green-100" />
            <span className="text-sm text-gray-600">已打卡</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 rounded bg-gray-50" />
            <span className="text-sm text-gray-600">未打卡</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-4 h-4 rounded ring-2 ring-blue-500 ring-offset-1" />
            <span className="text-sm text-gray-600">今天</span>
          </div>
        </div>
      </div>
    </div>
  )
}
