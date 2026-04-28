import { useState, useEffect } from 'react'
import { useDataStore } from '@/store/dataStore'
import { Goal, GoalType, GoalPeriod, GoalStatus, GoalCreate } from '@/types'
import { Plus, Trash2, Edit2, Check, X, Calendar, Target, Award, AlertTriangle } from 'lucide-react'
import { format, parseISO, startOfDay, endOfDay, addDays } from 'date-fns'
import { zhCN } from 'date-fns/locale'

const statusColors: Record<GoalStatus, string> = {
  '进行中': 'bg-blue-100 text-blue-700 border-blue-200',
  '已完成': 'bg-green-100 text-green-700 border-green-200',
  '未完成': 'bg-red-100 text-red-700 border-red-200',
}

const statusIcons: Record<GoalStatus, React.ComponentType> = {
  '进行中': Target,
  '已完成': Award,
  '未完成': AlertTriangle,
}

interface GoalCardProps {
  goal: Goal
  onEdit: (goal: Goal) => void
  onDelete: (id: number) => void
}

const GoalCard: React.FC<GoalCardProps> = ({ goal, onEdit, onDelete }) => {
  const StatusIcon = statusIcons[goal.status]
  const progressColor = goal.progress_percentage >= 100 ? 'bg-green-500' : 'bg-blue-500'
  const isExceeded = goal.progress_percentage > 100

  return (
    <div className="card p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-2">
          <div className={`p-2 rounded-lg ${statusColors[goal.status]}`}>
            <StatusIcon className="h-5 w-5" />
          </div>
          <div>
            <h4 className="font-medium text-gray-900">{goal.type}</h4>
            <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColors[goal.status]}`}>
              {goal.status}
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => onEdit(goal)}
            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          >
            <Edit2 className="h-4 w-4" />
          </button>
          <button
            onClick={() => onDelete(goal.id)}
            className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">目标值</span>
          <span className="font-medium text-gray-900">{goal.target_value}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">当前值</span>
          <span className="font-medium text-gray-900">{goal.current_value.toFixed(1)}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">周期</span>
          <span className="font-medium text-gray-900">{goal.period}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-500">时间范围</span>
          <span className="font-medium text-gray-900">
            {goal.start_date} ~ {goal.end_date}
          </span>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-sm mb-2">
          <span className="text-gray-500">进度</span>
          <span className={`font-medium ${isExceeded ? 'text-green-600' : 'text-blue-600'}`}>
            {isExceeded ? '超额完成' : `${goal.progress_percentage.toFixed(1)}%`}
          </span>
        </div>
        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
          <div
            className={`h-full ${progressColor} transition-all duration-500`}
            style={{ width: `${Math.min(goal.progress_percentage, 100)}%` }}
          />
        </div>
        {isExceeded && (
          <p className="mt-2 text-xs text-green-600 flex items-center">
            <Check className="h-3 w-3 mr-1" />
            超出目标 {goal.progress_percentage.toFixed(0) - 100}%
          </p>
        )}
      </div>
    </div>
  )
}

interface GoalModalProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (data: GoalCreate) => void
  editingGoal?: Goal | null
}

const GoalModal: React.FC<GoalModalProps> = ({ isOpen, onClose, onSubmit, editingGoal }) => {
  const [formData, setFormData] = useState<GoalCreate>({
    type: '学习',
    target_value: 10,
    period: '每周',
    start_date: format(new Date(), 'yyyy-MM-dd'),
    end_date: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
  })

  useEffect(() => {
    if (editingGoal) {
      setFormData({
        type: editingGoal.type,
        target_value: editingGoal.target_value,
        period: editingGoal.period,
        start_date: editingGoal.start_date,
        end_date: editingGoal.end_date,
      })
    } else {
      setFormData({
        type: '学习',
        target_value: 10,
        period: '每周',
        start_date: format(new Date(), 'yyyy-MM-dd'),
        end_date: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
      })
    }
  }, [editingGoal, isOpen])

  if (!isOpen) return null

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-screen overflow-y-auto">
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">
              {editingGoal ? '编辑目标' : '创建目标'}
            </h3>
            <button
              onClick={onClose}
              className="p-1 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="h-5 w-5 text-gray-500" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              目标类型
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as GoalType })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="学习">学习</option>
              <option value="工作">工作</option>
              <option value="运动">运动</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              目标值
            </label>
            <input
              type="number"
              min="0.1"
              step="0.1"
              value={formData.target_value}
              onChange={(e) => setFormData({ ...formData, target_value: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="输入目标值"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              周期
            </label>
            <select
              value={formData.period}
              onChange={(e) => setFormData({ ...formData, period: e.target.value as GoalPeriod })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="每日">每日</option>
              <option value="每周">每周</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                开始日期
              </label>
              <input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                结束日期
              </label>
              <input
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end space-x-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
            >
              <Check className="h-4 w-4 mr-2" />
              {editingGoal ? '保存' : '创建'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export const Goals: React.FC = () => {
  const { goals, fetchGoals, addGoal, updateGoal, deleteGoal, isLoading } = useDataStore()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [filter, setFilter] = useState<string>('all')

  useEffect(() => {
    fetchGoals()
  }, [fetchGoals])

  const filteredGoals = filter === 'all'
    ? goals
    : goals.filter(g => g.status === filter)

  const handleSubmit = (data: GoalCreate) => {
    if (editingGoal) {
      updateGoal(editingGoal.id, data)
    } else {
      addGoal(data)
    }
    setEditingGoal(null)
  }

  const handleEdit = (goal: Goal) => {
    setEditingGoal(goal)
    setIsModalOpen(true)
  }

  const handleDelete = (id: number) => {
    if (confirm('确定要删除这个目标吗？')) {
      deleteGoal(id)
    }
  }

  const activeCount = goals.filter(g => g.status === '进行中').length
  const completedCount = goals.filter(g => g.status === '已完成').length
  const failedCount = goals.filter(g => g.status === '未完成').length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">目标管理</h1>
          <p className="mt-1 text-gray-500">设置和追踪您的个人目标</p>
        </div>
        <button
          onClick={() => {
            setEditingGoal(null)
            setIsModalOpen(true)
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
        >
          <Plus className="h-5 w-5 mr-2" />
          新建目标
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card p-4">
          <p className="text-sm text-gray-500">总目标数</p>
          <p className="text-2xl font-bold text-gray-900">{goals.length}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">进行中</p>
          <p className="text-2xl font-bold text-blue-600">{activeCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">已完成</p>
          <p className="text-2xl font-bold text-green-600">{completedCount}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">未完成</p>
          <p className="text-2xl font-bold text-red-600">{failedCount}</p>
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <button
          onClick={() => setFilter('all')}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            filter === 'all'
              ? 'bg-gray-900 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          全部
        </button>
        <button
          onClick={() => setFilter('进行中')}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            filter === '进行中'
              ? 'bg-blue-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          进行中
        </button>
        <button
          onClick={() => setFilter('已完成')}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            filter === '已完成'
              ? 'bg-green-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          已完成
        </button>
        <button
          onClick={() => setFilter('未完成')}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            filter === '未完成'
              ? 'bg-red-600 text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          未完成
        </button>
      </div>

      {filteredGoals.length === 0 ? (
        <div className="card p-12 text-center">
          <Target className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">暂无目标</h3>
          <p className="text-gray-500 mb-4">点击上方按钮创建您的第一个目标</p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            创建目标
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGoals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <GoalModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingGoal(null)
        }}
        onSubmit={handleSubmit}
        editingGoal={editingGoal}
      />
    </div>
  )
}
