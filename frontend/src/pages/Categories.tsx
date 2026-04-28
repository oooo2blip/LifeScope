import { useState, useEffect } from 'react'
import { useDataStore } from '@/store/dataStore'
import { Category } from '@/types'
import { CategoryModal } from '@/components/CategoryModal'
import { Plus, Edit2, Trash2, Tag, Lock } from 'lucide-react'

export const Categories: React.FC = () => {
  const { categories, fetchCategories, deleteCategory } = useDataStore()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null)

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  const handleEdit = (category: Category) => {
    if (category.is_default) return
    setSelectedCategory(category)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await deleteCategory(id)
      setDeleteConfirm(null)
    } catch (err) {
      console.error('删除失败:', err)
    }
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedCategory(null)
  }

  const typeLabels: Record<string, string> = {
    '学习': '学习',
    '工作': '工作',
    '运动': '运动',
    '心情': '心情',
    '自定义': '自定义',
  }

  const typeColors: Record<string, string> = {
    '学习': 'bg-blue-100 text-blue-700',
    '工作': 'bg-emerald-100 text-emerald-700',
    '运动': 'bg-orange-100 text-orange-700',
    '心情': 'bg-purple-100 text-purple-700',
    '自定义': 'bg-gray-100 text-gray-700',
  }

  const groupedCategories = categories.reduce((acc, cat) => {
    const type = cat.type
    if (!acc[type]) {
      acc[type] = []
    }
    acc[type].push(cat)
    return acc
  }, {} as Record<string, Category[]>)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">分类管理</h1>
          <p className="mt-1 text-gray-500">管理您的数据分类</p>
        </div>
        <button
          onClick={() => {
            setSelectedCategory(null)
            setIsModalOpen(true)
          }}
          className="btn-primary inline-flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          新增分类
        </button>
      </div>

      <div className="card">
        <p className="text-sm text-gray-500 mb-6">
          共 {categories.length} 个分类（默认分类不可修改和删除）
        </p>

        {Object.keys(groupedCategories).length === 0 ? (
          <div className="text-center py-12">
            <Tag className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">暂无分类</p>
            <button
              onClick={() => {
                setSelectedCategory(null)
                setIsModalOpen(true)
              }}
              className="mt-4 text-blue-600 hover:text-blue-700 font-medium"
            >
              添加第一个分类
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {Object.entries(groupedCategories).map(([type, cats]) => (
              <div key={type}>
                <h3 className="text-sm font-medium text-gray-700 mb-3">
                  {typeLabels[type] || type}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {cats.map((category) => (
                    <div
                      key={category.id}
                      className={`p-4 rounded-lg border transition-all ${
                        category.is_default
                          ? 'bg-gray-50 border-gray-200'
                          : 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-center">
                          <div
                            className="w-10 h-10 rounded-lg flex items-center justify-center mr-3"
                            style={{ backgroundColor: `${category.color}20` }}
                          >
                            <div
                              className="w-5 h-5 rounded-full"
                              style={{ backgroundColor: category.color }}
                            />
                          </div>
                          <div>
                            <div className="flex items-center">
                              <h4 className="font-medium text-gray-900">
                                {category.name}
                              </h4>
                              {category.is_default && (
                                <Lock className="h-3 w-3 text-gray-400 ml-2" />
                              )}
                            </div>
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium mt-1 ${typeColors[category.type]}`}>
                              {typeLabels[category.type] || category.type}
                            </span>
                          </div>
                        </div>

                        {!category.is_default && (
                          <div className="flex items-center gap-1">
                            {deleteConfirm === category.id ? (
                              <div className="flex items-center gap-2 text-sm">
                                <button
                                  onClick={() => handleDelete(category.id)}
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
                              <>
                                <button
                                  onClick={() => handleEdit(category)}
                                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-blue-600 transition-colors"
                                >
                                  <Edit2 className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => setDeleteConfirm(category.id)}
                                  className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 hover:text-red-600 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <CategoryModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        category={selectedCategory}
      />
    </div>
  )
}
