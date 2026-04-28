import { useState, useEffect } from 'react'
import { useDataStore } from '@/store/dataStore'
import { Record } from '@/types'
import { X } from 'lucide-react'
import { format } from 'date-fns'

interface RecordModalProps {
  isOpen: boolean
  onClose: () => void
  record?: Record | null
}

export const RecordModal: React.FC<RecordModalProps> = ({ isOpen, onClose, record }) => {
  const { categories, addRecord, updateRecord } = useDataStore()

  const [formData, setFormData] = useState({
    value: '',
    timestamp: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
    note: '',
    category_id: '',
  })
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (record) {
      setFormData({
        value: record.value.toString(),
        timestamp: format(new Date(record.timestamp), "yyyy-MM-dd'T'HH:mm"),
        note: record.note || '',
        category_id: record.category_id.toString(),
      })
    } else {
      setFormData({
        value: '',
        timestamp: format(new Date(), "yyyy-MM-dd'T'HH:mm"),
        note: '',
        category_id: '',
      })
    }
    setError('')
  }, [record, isOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const data = {
        value: parseFloat(formData.value),
        timestamp: new Date(formData.timestamp).toISOString(),
        note: formData.note || undefined,
        category_id: parseInt(formData.category_id),
      }

      if (record) {
        await updateRecord(record.id, data)
      } else {
        await addRecord(data)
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
            {record ? '编辑记录' : '新增记录'}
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
              分类
            </label>
            <select
              value={formData.category_id}
              onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
              className="input-field"
              required
            >
              <option value="">请选择分类</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name} ({cat.type})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              数值（小时/次数/分数）
            </label>
            <input
              type="number"
              step="0.5"
              min="0.1"
              value={formData.value}
              onChange={(e) => setFormData({ ...formData, value: e.target.value })}
              className="input-field"
              placeholder="例如：2.5"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              时间
            </label>
            <input
              type="datetime-local"
              value={formData.timestamp}
              onChange={(e) => setFormData({ ...formData, timestamp: e.target.value })}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              备注（可选）
            </label>
            <textarea
              value={formData.note}
              onChange={(e) => setFormData({ ...formData, note: e.target.value })}
              className="input-field resize-none"
              rows={3}
              placeholder="添加一些备注..."
            />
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
              {isLoading ? '保存中...' : (record ? '保存' : '添加')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
