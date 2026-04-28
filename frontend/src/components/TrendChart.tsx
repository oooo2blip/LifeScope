import { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { useDataStore } from '@/store/dataStore'
import { recordService } from '@/services/recordService'
import { GroupByType, AggregatedDataPoint } from '@/types'
import { differenceInDays, formatISO } from 'date-fns'
import { Loader2, Info } from 'lucide-react'

const getGroupByType = (days: number): GroupByType => {
  if (days <= 31) return 'day'
  if (days <= 90) return 'week'
  return 'month'
}

const getGranularityLabel = (groupBy: GroupByType): string => {
  switch (groupBy) {
    case 'day': return '按日'
    case 'week': return '按周'
    case 'month': return '按月'
  }
}

const formatPeriod = (period: string, groupBy: GroupByType): string => {
  if (groupBy === 'day') {
    const [year, month, day] = period.split('-')
    return `${month}/${day}`
  }
  if (groupBy === 'week') {
    const [year, week] = period.split('-')
    return `${year}年 第${week}周`
  }
  if (groupBy === 'month') {
    const [year, month] = period.split('-')
    return `${year}年${month}月`
  }
  return period
}

export const TrendChart: React.FC = () => {
  const { timeRange, categories } = useDataStore()
  const [aggregatedData, setAggregatedData] = useState<AggregatedDataPoint[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const days = differenceInDays(timeRange.endDate, timeRange.startDate) + 1
  const groupBy = getGroupByType(days)

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true)
      setError(null)

      try {
        const data = await recordService.getAggregatedStatistics({
          start_date: formatISO(timeRange.startDate, { representation: 'complete' }),
          end_date: formatISO(timeRange.endDate, { representation: 'complete' }),
          group_by: groupBy,
        })
        setAggregatedData(data)
      } catch (err) {
        setError('获取统计数据失败')
        console.error('获取统计数据失败:', err)
      } finally {
        setIsLoading(false)
      }
    }

    fetchData()
  }, [timeRange, groupBy])

  const allCategoryNames = new Set<string>()
  aggregatedData.forEach((point) => {
    Object.keys(point).forEach((key) => {
      if (key !== 'period' && !key.endsWith('_color')) {
        allCategoryNames.add(key)
      }
    })
  })

  categories.forEach((cat) => allCategoryNames.add(cat.name))

  const categoryNameList = Array.from(allCategoryNames)

  const getCategoryColor = (categoryName: string, dataPoint?: AggregatedDataPoint): string => {
    if (dataPoint) {
      const colorKey = `${categoryName}_color`
      if (dataPoint[colorKey]) {
        return dataPoint[colorKey] as string
      }
    }
    const category = categories.find((c) => c.name === categoryName)
    if (category) return category.color
    
    const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16']
    const index = categoryNameList.indexOf(categoryName)
    return colors[index % colors.length]
  }

  const chartData = aggregatedData.map((point) => ({
    period: formatPeriod(point.period, groupBy),
    ...point,
  }))

  const hasData = chartData.length > 0 && chartData.some((d) => {
    return Object.keys(d).some((k) => {
      if (k === 'period') return false
      if (k.endsWith('_color')) return false
      const value = d[k]
      return typeof value === 'number' && value > 0
    })
  })

  if (isLoading) {
    return (
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">趋势图</h3>
          <span className="inline-flex items-center text-sm text-gray-500">
            <Loader2 className="h-4 w-4 mr-1 animate-spin" />
            加载中...
          </span>
        </div>
        <div className="h-80 flex items-center justify-center text-gray-500">
          <Loader2 className="h-8 w-8 animate-spin mr-2" />
          获取数据中...
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">趋势图</h3>
        <div className="h-80 flex items-center justify-center text-red-500">
          {error}
        </div>
      </div>
    )
  }

  if (!hasData) {
    return (
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">趋势图</h3>
          <span className="inline-flex items-center text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
            <Info className="h-4 w-4 mr-1" />
            {getGranularityLabel(groupBy)}
          </span>
        </div>
        <div className="h-80 flex items-center justify-center text-gray-500">
          暂无数据，请添加记录后查看趋势图
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">趋势图</h3>
        <span className="inline-flex items-center text-sm text-gray-500 bg-gray-100 px-2 py-1 rounded">
          <Info className="h-4 w-4 mr-1" />
          {getGranularityLabel(groupBy)} ({days}天)
        </span>
      </div>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              dataKey="period"
              stroke="#6B7280"
              tick={{ fontSize: 12 }}
            />
            <YAxis
              stroke="#6B7280"
              tick={{ fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
              }}
              formatter={(value: number, name: string) => {
                if (name.endsWith('_color')) return undefined
                return [`${value.toFixed(1)}`, name]
              }}
            />
            <Legend />
            {categoryNameList.map((catName, index) => (
              <Line
                key={catName}
                type="monotone"
                dataKey={catName}
                stroke={getCategoryColor(catName, chartData[0])}
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 text-xs text-gray-400">
        时间范围 {days} 天，自动选择 {getGranularityLabel(groupBy)} 聚合。
        {days > 90 && ' 超过90天自动切换为按月统计。'}
      </div>
    </div>
  )
}
