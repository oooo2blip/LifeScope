import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { useDataStore } from '@/store/dataStore'
import { parseISO, format, startOfDay, differenceInDays, eachDayOfInterval } from 'date-fns'
import { zhCN } from 'date-fns/locale'

export const TrendChart: React.FC = () => {
  const { filteredRecords, timeRange, categories } = useDataStore()

  const prepareData = () => {
    const days = differenceInDays(timeRange.endDate, timeRange.startDate) + 1

    if (days <= 31) {
      const allDays = eachDayOfInterval({
        start: timeRange.startDate,
        end: timeRange.endDate,
      })

      const dateMap = new Map<string, { [key: string]: number; date: string }>()

      allDays.forEach((day) => {
        const dateStr = format(day, 'yyyy-MM-dd')
        const entry: { [key: string]: number; date: string } = { date: format(day, 'MM/dd', { locale: zhCN }) }
        categories.forEach((cat) => {
          entry[cat.name] = 0
        })
        dateMap.set(dateStr, entry)
      })

      filteredRecords.forEach((record) => {
        const recordDate = startOfDay(parseISO(record.timestamp))
        const dateStr = format(recordDate, 'yyyy-MM-dd')
        const entry = dateMap.get(dateStr)
        if (entry) {
          entry[record.category.name] = (entry[record.category.name] || 0) + record.value
        }
      })

      return Array.from(dateMap.values())
    } else {
      const weekMap = new Map<string, { [key: string]: number; date: string }>()

      filteredRecords.forEach((record) => {
        const recordDate = parseISO(record.timestamp)
        const weekStr = format(recordDate, 'yyyy年 第w周', { locale: zhCN })
        if (!weekMap.has(weekStr)) {
          const entry: { [key: string]: number; date: string } = { date: weekStr }
          categories.forEach((cat) => {
            entry[cat.name] = 0
          })
          weekMap.set(weekStr, entry)
        }
        const entry = weekMap.get(weekStr)!
        entry[record.category.name] = (entry[record.category.name] || 0) + record.value
      })

      return Array.from(weekMap.values())
    }
  }

  const data = prepareData()
  const colors = categories.map((c) => c.color)
  const hasData = data.some((d) => Object.keys(d).some((k) => k !== 'date' && d[k] > 0))

  if (!hasData) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">每日趋势</h3>
        <div className="h-80 flex items-center justify-center text-gray-500">
          暂无数据，请添加记录后查看趋势图
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">每日趋势</h3>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis
              dataKey="date"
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
            />
            <Legend />
            {categories.map((cat, index) => (
              <Line
                key={cat.id}
                type="monotone"
                dataKey={cat.name}
                stroke={colors[index % colors.length]}
                strokeWidth={2}
                dot={{ r: 4 }}
                activeDot={{ r: 6 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
