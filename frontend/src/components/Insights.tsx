import { useDataStore } from '@/store/dataStore'
import { Insight } from '@/types'
import { TrendingUp, Trophy, BookOpen, Smile, AlertCircle, Sparkles, X } from 'lucide-react'

const icons = {
  'trending-up': TrendingUp,
  'trophy': Trophy,
  'book-open': BookOpen,
  'smile': Smile,
  'alert-circle': AlertCircle,
  'sparkles': Sparkles,
}

interface InsightCardProps {
  insight: Insight
  onDismiss: (id: string) => void
}

const InsightCard: React.FC<InsightCardProps> = ({ insight, onDismiss }) => {
  const Icon = icons[insight.icon as keyof typeof icons] || Sparkles

  const colorClasses = {
    positive: 'bg-green-50 border-green-200',
    neutral: 'bg-blue-50 border-blue-200',
    warning: 'bg-yellow-50 border-yellow-200',
  }

  const textColors = {
    positive: 'text-green-700',
    neutral: 'text-blue-700',
    warning: 'text-yellow-700',
  }

  return (
    <div className={`p-4 rounded-lg border ${colorClasses[insight.type]} relative`}>
      <button
        onClick={() => onDismiss(insight.id)}
        className="absolute top-2 right-2 p-1 rounded hover:bg-white/50 transition-colors"
      >
        <X className="h-4 w-4 text-gray-400" />
      </button>
      <div className="flex items-start space-x-3">
        <div className={`p-2 rounded-lg ${insight.type === 'positive' ? 'bg-green-100' : insight.type === 'warning' ? 'bg-yellow-100' : 'bg-blue-100'}`}>
          <Icon className={`h-5 w-5 ${textColors[insight.type]}`} />
        </div>
        <div>
          <h4 className={`font-medium ${textColors[insight.type]}`}>
            {insight.title}
          </h4>
          <p className={`mt-1 text-sm ${insight.type === 'positive' ? 'text-green-600' : insight.type === 'warning' ? 'text-yellow-600' : 'text-blue-600'}`}>
            {insight.description}
          </p>
        </div>
      </div>
    </div>
  )
}

export const Insights: React.FC = () => {
  const { insights, generateInsights } = useDataStore()
  const [dismissed, setDismissed] = React.useState<Set<string>>(new Set())

  const handleDismiss = (id: string) => {
    setDismissed((prev) => new Set(prev).add(id))
  }

  const visibleInsights = insights.filter((i) => !dismissed.has(i.id))

  if (visibleInsights.length === 0) {
    return null
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900">数据洞察</h3>
        <button
          onClick={() => {
            setDismissed(new Set())
            generateInsights()
          }}
          className="text-sm text-blue-600 hover:text-blue-700"
        >
          刷新
        </button>
      </div>
      <div className="grid gap-3">
        {visibleInsights.map((insight) => (
          <InsightCard
            key={insight.id}
            insight={insight}
            onDismiss={handleDismiss}
          />
        ))}
      </div>
    </div>
  )
}
