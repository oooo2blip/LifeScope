import { useState, useEffect } from 'react'
import { useDataStore } from '@/store/dataStore'
import { WeekComparison } from '@/types'
import { TrendingUp, TrendingDown, Minus, BarChart3, ArrowUp, ArrowDown, ArrowRight } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts'

interface WeekComparisonCardProps {
  comparison: WeekComparison
}

const WeekComparisonCard: React.FC<WeekComparisonCardProps> = ({ comparison }) => {
  const isUp = comparison.change_direction === '上升'
  const isDown = comparison.change_direction === '下降'
  const isSame = comparison.change_direction === '持平'

  const getTrendIcon = () => {
    if (isUp) return TrendingUp
    if (isDown) return TrendingDown
    return Minus
  }

  const getTrendColor = () => {
    if (isUp) return 'text-green-600 bg-green-100'
    if (isDown) return 'text-red-600 bg-red-100'
    return 'text-gray-600 bg-gray-100'
  }

  const getChangeText = () => {
    if (isSame) return '持平'
    const percent = Math.abs(comparison.change_percentage).toFixed(0)
    if (isUp) return `+${percent}%`
    return `-${percent}%`
  }

  const TrendIcon = getTrendIcon()

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between mb-4">
        <h4 className="font-medium text-gray-900">{comparison.category_type}</h4>
        <div className={`flex items-center px-2 py-1 rounded-full text-sm font-medium ${getTrendColor()}`}>
          <TrendIcon className="h-4 w-4 mr-1" />
          {getChangeText()}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">上周</span>
          <span className="font-medium text-gray-700">{comparison.last_week_value.toFixed(1)}</span>
        </div>
        <div className="flex items-center justify-center">
          {isUp ? (
            <ArrowUp className="h-5 w-5 text-green-500" />
          ) : isDown ? (
            <ArrowDown className="h-5 w-5 text-red-500" />
          ) : (
            <ArrowRight className="h-5 w-5 text-gray-400" />
          )}
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-500">本周</span>
          <span className={`font-semibold ${
            isUp ? 'text-green-600' : isDown ? 'text-red-600' : 'text-gray-900'
          }`}>
            {comparison.this_week_value.toFixed(1)}
          </span>
        </div>
      </div>

      <div className="mt-4 h-2 bg-gray-100 rounded-full overflow-hidden flex">
        <div
          className="bg-gray-400"
          style={{
            width: `${Math.min((comparison.last_week_value / Math.max(comparison.last_week_value, comparison.this_week_value, 1)) * 100, 50)}%`
          }}
        />
        <div
          className={`${isUp ? 'bg-green-500' : isDown ? 'bg-red-500' : 'bg-blue-500'}`}
          style={{
            width: `${Math.min((comparison.this_week_value / Math.max(comparison.last_week_value, comparison.this_week_value, 1)) * 100, 50)}%`
          }}
        />
      </div>
    </div>
  )
}

export const WeekComparisonView: React.FC = () => {
  const { weekComparison, fetchWeekComparison, isLoading } = useDataStore()

  useEffect(() => {
    fetchWeekComparison()
  }, [fetchWeekComparison])

  const chartData = weekComparison?.comparisons.map((c) => ({
    name: c.category_type,
    上周: c.last_week_value,
    本周: c.this_week_value,
  })) || []

  const getBarColor = (dataKey: string) => {
    if (dataKey === '上周') return '#9CA3AF'
    return '#3B82F6'
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">周对比分析</h1>
          <p className="mt-1 text-gray-500">比较本周与上周的数据变化</p>
        </div>
        <button
          onClick={fetchWeekComparison}
          className="px-4 py-2 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors flex items-center"
        >
          <BarChart3 className="h-4 w-4 mr-2" />
          刷新数据
        </button>
      </div>

      {weekComparison && (
        <div className={`card p-4 ${
          weekComparison.overall_summary.includes('优于')
            ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200'
            : weekComparison.overall_summary.includes('不如')
            ? 'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200'
            : 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200'
        }`}>
          <div className="flex items-center">
            <div className={`p-2 rounded-full mr-3 ${
              weekComparison.overall_summary.includes('优于')
                ? 'bg-green-100'
                : weekComparison.overall_summary.includes('不如')
                ? 'bg-orange-100'
                : 'bg-blue-100'
            }`}>
              <BarChart3 className={`h-5 w-5 ${
                weekComparison.overall_summary.includes('优于')
                  ? 'text-green-600'
                  : weekComparison.overall_summary.includes('不如')
                  ? 'text-orange-600'
                  : 'text-blue-600'
              }`} />
            </div>
            <div>
              <h3 className={`font-semibold ${
                weekComparison.overall_summary.includes('优于')
                  ? 'text-green-800'
                  : weekComparison.overall_summary.includes('不如')
                  ? 'text-orange-800'
                  : 'text-blue-800'
              }`}>
                {weekComparison.overall_summary}
              </h3>
              <p className="text-sm text-gray-600">
                基于学习、工作、运动三个维度的综合分析
              </p>
            </div>
          </div>
        </div>
      )}

      {weekComparison && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {weekComparison.comparisons.map((comparison, index) => (
            <WeekComparisonCard key={index} comparison={comparison} />
          ))}
        </div>
      )}

      {chartData.length > 0 && (
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">数据对比图表</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" stroke="#6B7280" tick={{ fontSize: 14 }} />
                <YAxis stroke="#6B7280" tick={{ fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#fff',
                    border: '1px solid #E5E7EB',
                    borderRadius: '8px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                  }}
                  formatter={(value: number, name: string) => [`${value.toFixed(1)}`, name]}
                />
                <Legend />
                <Bar dataKey="上周" fill="#9CA3AF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="本周" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="card p-6 bg-gray-50">
        <h3 className="text-sm font-medium text-gray-700 mb-3">如何解读周对比</h3>
        <ul className="text-sm text-gray-500 space-y-2">
          <li className="flex items-start">
            <span className="text-green-500 mr-2">•</span>
            <span><strong className="text-green-600">上升趋势</strong>：表示本周投入比上周更多，继续保持！</span>
          </li>
          <li className="flex items-start">
            <span className="text-red-500 mr-2">•</span>
            <span><strong className="text-red-600">下降趋势</strong>：表示本周投入比上周减少，需要关注。</span>
          </li>
          <li className="flex items-start">
            <span className="text-gray-500 mr-2">•</span>
            <span><strong className="text-gray-600">持平</strong>：表示本周与上周表现相当，保持稳定。</span>
          </li>
        </ul>
      </div>
    </div>
  )
}
