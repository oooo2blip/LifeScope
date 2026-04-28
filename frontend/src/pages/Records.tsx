import { useState, useEffect } from 'react'
import { useDataStore } from '@/store/dataStore'
import { Record } from '@/types'
import { RecordModal } from '@/components/RecordModal'
import { TimeRangeSelector } from '@/components/TimeRangeSelector'
import { Plus, Edit2, Trash2, Clock, Search, Filter } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'

export const Records: React.FC = () => {
  const { records, filteredRecords, categories, fetchRecords, fetchCategories, deleteRecord, timeRange } = useDataStore()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<Record | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('')
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  useEffect(() => {
    fetchCategories()
    fetchRecords()
  }, [fetchCategories, fetchRecords])

  const handleEdit = (record: Record) => {
    setSelectedRecord(record)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteRecord(id)
      setDeleteConfirm(null)
    } catch (err) {
      console.error('删除失败:', err)
    }
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedRecord(null)
  }

  const filtered = filteredRecords.filter((record) => {
    const matchesSearch =
      !searchTerm ||
      record.category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (record.note && record.note.toLowerCase().includes(searchTerm.toLowerCase()))

    const matchesCategory = !filterCategory || record.category_id.toString() === filterCategory

    return matchesSearch && matchesCategory
  })

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">记录管理</h1>
          <p className="mt-1 text-gray-500">管理您的所有数据记录</p>
        </div>
        <div className="flex items-center gap-3">
          <TimeRangeSelector />
          <button
            onClick={() => {
              setSelectedRecord(null)
              setIsModalOpen(true)
            }}
            className="btn-primary inline-flex items-center"
          >
            <Plus className="h-4 w-4 mr-2" />
            新增记录
          </button>
        </div>
      </div>

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="搜索分类名称或备注..."
              className="input-field pl-10"
            />
          </div>
          <div className="sm:w-48">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="input-field pl-10 appearance-none"
              >
                <option value="">所有分类</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="text-sm text-gray-500 mb-4">
          显示 {filtered.length} 条记录（当前时间范围）
        </div>

        {filtered.length === 0 ? (
          <div className="text-center py-12">
            <Clock className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">暂无记录</p>
            <button
              onClick={() => {
                setSelectedRecord(null)
                setIsModalOpen(true)
              }}
              className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
            >
              添加第一条记录
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    分类
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    数值
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    时间
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    备注
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filtered.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div
                          className="w-3 h-3 rounded-full mr-3"
                          style={{ backgroundColor: record.category.color }}
                        />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {record.category.name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {record.category.type}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="text-sm font-semibold text-gray-900">
                        {record.value.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-500">
                      {format(parseISO(record.timestamp), 'yyyy-MM-dd HH:mm', { locale: zhCN })}
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-gray-600">
                        {record.note || <span className="text-gray-400">-</span>}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                      {deleteConfirm === record.id ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleDelete(record.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            确认
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(null)}
                            className="text-gray-500 hover:text-gray-700"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(record)}
                            className="text-blue-600 hover:text-blue-700 p-1"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirm(record.id)}
                            className="text-red-600 hover:text-red-700 p-1"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RecordModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        record={selectedRecord}
      />
    </div>
  )
}
