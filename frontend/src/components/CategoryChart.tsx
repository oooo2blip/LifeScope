import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts'
import { useDataStore } from '@/store/dataStore'

export const CategoryPieChart: React.FC = () => {
  const { filteredRecords, categories } = useDataStore()

  const categoryStats = new Map<number, { name: string; value: number; color: string }>()

  filteredRecords.forEach((record) => {
    const cat = categoryStats.get(record.category.id)
    if (cat) {
      cat.value += record.value
    } else {
      categoryStats.set(record.category.id, {
        name: record.category.name,
        value: record.value,
        color: record.category.color,
      })
    }
  })

  const data = Array.from(categoryStats.values()).filter((d) => d.value > 0)

  if (data.length === 0) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">分类占比</h3>
        <div className="h-80 flex items-center justify-center text-gray-500">
          暂无数据
        </div>
      </div>
    )
  }

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: { name: string; value: number; color: string }[] }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="text-sm font-medium" style={{ color: payload[0].color }}>
            {payload[0].name}
          </p>
          <p className="text-sm text-gray-600">
            {payload[0].value.toFixed(1)} 小时/次
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">分类占比</h3>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={2}
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export const CategoryBarChart: React.FC = () => {
  const { filteredRecords } = useDataStore()

  const categoryStats = new Map<number, { name: string; value: number; color: string; count: number }>()

  filteredRecords.forEach((record) => {
    const cat = categoryStats.get(record.category.id)
    if (cat) {
      cat.value += record.value
      cat.count += 1
    } else {
      categoryStats.set(record.category.id, {
        name: record.category.name,
        value: record.value,
        color: record.category.color,
        count: 1,
      })
    }
  })

  const data = Array.from(categoryStats.values())
    .filter((d) => d.value > 0)
    .sort((a, b) => b.value - a.value)

  if (data.length === 0) {
    return (
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">分类统计</h3>
        <div className="h-80 flex items-center justify-center text-gray-500">
          暂无数据
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">分类统计</h3>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
            <XAxis type="number" stroke="#6B7280" />
            <YAxis dataKey="name" type="category" stroke="#6B7280" width={80} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#fff',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
              }}
              formatter={(value: number, name: string) => {
                if (name === 'value') return [`${value.toFixed(1)} 小时/次`, '总计']
                if (name === 'count') return [`${value} 条`, '记录数']
                return [value, name]
              }}
            />
            <Bar dataKey="value" radius={[0, 4, 4, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
