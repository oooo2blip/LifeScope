import { Clock, TrendingUp, Calendar, Award } from 'lucide-react'
import { useDataStore } from '@/store/dataStore'
import { parseISO } from 'date-fns'

const icons = {
  total: Clock,
  avg: TrendingUp,
  count: Calendar,
  top: Award,
}

interface StatsCardProps {
  title: string
  value: string | number
  type: 'total' | 'avg' | 'count' | 'top'
  color: string
}

export const StatsCard: React.FC<StatsCardProps> = ({ title, value, type, color }) => {
  const Icon = icons[type]

  return (
    <div className="stat-card">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-1 text-2xl font-semibold text-gray-900">{value}</p>
        </div>
        <div
          className="p-3 rounded-lg"
          style={{ backgroundColor: `${color}15` }}
        >
          <Icon className="h-6 w-6" style={{ color }} />
        </div>
      </div>
    </div>
  )
}

export const StatsContainer: React.FC = () => {
  const { filteredRecords, categories } = useDataStore()

  const totalValue = filteredRecords.reduce((sum, r) => sum + r.value, 0)
  const recordCount = filteredRecords.length
  const avgValue = recordCount > 0 ? totalValue / recordCount : 0

  const categoryStats = new Map<number, { name: string; color: string; value: number }>()
  filteredRecords.forEach((r) => {
    const cat = categoryStats.get(r.category.id)
    if (cat) {
      cat.value += r.value
    } else {
      categoryStats.set(r.category.id, {
        name: r.category.name,
        color: r.category.color,
        value: r.value,
      })
    }
  })

  let topCategory = { name: '-', color: '#3B82F6' }
  let maxValue = 0
  categoryStats.forEach((stat) => {
    if (stat.value > maxValue) {
      maxValue = stat.value
      topCategory = { name: stat.name, color: stat.color }
    }
  })

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <StatsCard
        title="总时长/次数"
        value={`${totalValue.toFixed(1)}`}
        type="total"
        color="#3B82F6"
      />
      <StatsCard
        title="平均值"
        value={`${avgValue.toFixed(1)}`}
        type="avg"
        color="#10B981"
      />
      <StatsCard
        title="记录条数"
        value={recordCount}
        type="count"
        color="#F59E0B"
      />
      <StatsCard
        title="最活跃分类"
        value={topCategory.name}
        type="top"
        color={topCategory.color}
      />
    </div>
  )
}
