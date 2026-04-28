import { useState, useEffect } from 'react'
import { useDataStore } from '@/store/dataStore'
import { Category } from '@/types'
import { X } from 'lucide-react'

interface CategoryModalProps {
  isOpen: boolean
  onClose: () => void
  category?: Category | null
}

const COLOR_OPTIONS = [
  '#3B82F6', '#10B981', '#F59E0B', '#EF4444',
  '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16',
]

export const CategoryModal: React.FC<CategoryModalProps> = ({ isOpen, onClose, category }) => {
  const { addCategory, updateCategory } = useDataStore()

  const [formData, setFormData] = useState({
    name: '',
    color: '#3B82F6',
    type: '自定义' as '学习' | '工作' | '运动' | '心情' | '自定义',
  })
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (category && !category.is_default) {
      setFormData({
        name: category.name,
        color: category.color,
        type: category.type,
      })
    } else {
      setFormData({
        name: '',
        color: '#3B82F6',
        type: '自定义',
      })
    }
    setError('')
  }, [category, isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      if (category) {
        await updateCategory(category.id, formData)
      } else {
        await addCategory(formData)
      }
      onClose()
    } catch (err) {
      setError('操作失败，请重试')
    } finally {
      setIsLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900">
            {category ? '编辑分类' : '新增分类'}
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
              {error}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              分类名称
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input-field"
              placeholder="例如：阅读"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              类型
            </label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
              className="input-field"
              required
            >
              <option value="学习">学习</option>
              <option value="工作">工作</option>
              <option value="运动">运动</option>
              <option value="心情">心情</option>
              <option value="自定义">自定义</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              颜色
            </label>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setFormData({ ...formData, color })}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${
                    formData.color === color
                      ? 'border-gray-900 scale-110'
                      : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-3 pt-2">
            <div
              className="w-8 h-8 rounded-full"
              style={{ backgroundColor: formData.color }}
            />
            <span className="text-sm text-gray-600">
              预览: {formData.name || '分类名称'}
            </span>
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 btn-secondary"
              disabled={isLoading}
            >
              取消
            </button>
            <button
              type="submit"
              className="flex-1 btn-primary"
              disabled={isLoading}
            >
              {isLoading ? '保存中...' : (category ? '保存' : '添加')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
