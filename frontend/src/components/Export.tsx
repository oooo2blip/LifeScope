import { useState } from 'react'
import { exportService } from '@/services/exportService'
import { Download, FileText, FileJson, Calendar, Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { format, startOfMonth, endOfMonth, subMonths } from 'date-fns'
import { zhCN } from 'date-fns/locale'

export const Export: React.FC = () => {
  const [exportType, setExportType] = useState<'csv' | 'json'>('csv')
  const [dateRange, setDateRange] = useState<'all' | 'month' | 'custom'>('all')
  const [startDate, setStartDate] = useState(format(subMonths(new Date(), 1), 'yyyy-MM-dd'))
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'))
  const [isExporting, setIsExporting] = useState(false)
  const [exportStatus, setExportStatus] = useState<{
    type: 'success' | 'error' | null
    message: string
  }>({ type: null, message: '' })

  const handleExport = async () => {
    setIsExporting(true)
    setExportStatus({ type: null, message: '' })

    try {
      let start: string | undefined
      let end: string | undefined

      if (dateRange === 'month') {
        start = format(startOfMonth(new Date()), 'yyyy-MM-dd')
        end = format(endOfMonth(new Date()), 'yyyy-MM-dd')
      } else if (dateRange === 'custom') {
        start = startDate
        end = endDate
      }

      let blob: Blob
      let filename: string
      let mimeType: string

      if (exportType === 'csv') {
        blob = await exportService.exportCSV(start, end)
        filename = `lifescope_records_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`
        mimeType = 'text/csv;charset=utf-8;'
      } else {
        const jsonData = await exportService.exportJSON(start, end)
        blob = new Blob([JSON.stringify(jsonData, null, 2)], { type: 'application/json' })
        filename = `lifescope_records_${format(new Date(), 'yyyyMMdd_HHmmss')}.json`
        mimeType = 'application/json;charset=utf-8;'
      }

      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', filename)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      setExportStatus({
        type: 'success',
        message: `数据导出成功！文件已下载：${filename}`
      })
    } catch (error) {
      setExportStatus({
        type: 'error',
        message: '导出失败，请稍后重试'
      })
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportCategories = async () => {
    setIsExporting(true)
    setExportStatus({ type: null, message: '' })

    try {
      const blob = await exportService.exportCategoriesCSV()
      const filename = `lifescope_categories_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`

      const link = document.createElement('a')
      const url = URL.createObjectURL(blob)
      link.setAttribute('href', url)
      link.setAttribute('download', filename)
      link.style.visibility = 'hidden'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      setExportStatus({
        type: 'success',
        message: `分类数据导出成功！文件已下载：${filename}`
      })
    } catch (error) {
      setExportStatus({
        type: 'error',
        message: '导出失败，请稍后重试'
      })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">数据导出</h1>
        <p className="mt-1 text-gray-500">导出您的记录数据，用于备份或外部分析</p>
      </div>

      {exportStatus.type && (
        <div className={`flex items-center p-4 rounded-lg ${
          exportStatus.type === 'success'
            ? 'bg-green-50 border border-green-200'
            : 'bg-red-50 border border-red-200'
        }`}>
          {exportStatus.type === 'success' ? (
            <CheckCircle className="h-5 w-5 text-green-500 mr-3" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-500 mr-3" />
          )}
          <span className={exportStatus.type === 'success' ? 'text-green-700' : 'text-red-700'}>
            {exportStatus.message}
          </span>
        </div>
      )}

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
          <Download className="h-5 w-5 mr-2" />
          导出记录数据
        </h2>

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              导出格式
            </label>
            <div className="flex space-x-4">
              <button
                onClick={() => setExportType('csv')}
                className={`flex items-center px-4 py-3 rounded-lg border-2 transition-all ${
                  exportType === 'csv'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <FileText className={`h-6 w-6 mr-2 ${
                  exportType === 'csv' ? 'text-blue-600' : 'text-gray-400'
                }`} />
                <div className="text-left">
                  <p className={`font-medium ${
                    exportType === 'csv' ? 'text-blue-700' : 'text-gray-700'
                  }`}>CSV 格式</p>
                  <p className="text-xs text-gray-500">适合 Excel 打开和分析</p>
                </div>
              </button>

              <button
                onClick={() => setExportType('json')}
                className={`flex items-center px-4 py-3 rounded-lg border-2 transition-all ${
                  exportType === 'json'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <FileJson className={`h-6 w-6 mr-2 ${
                  exportType === 'json' ? 'text-blue-600' : 'text-gray-400'
                }`} />
                <div className="text-left">
                  <p className={`font-medium ${
                    exportType === 'json' ? 'text-blue-700' : 'text-gray-700'
                  }`}>JSON 格式</p>
                  <p className="text-xs text-gray-500">适合程序处理和导入</p>
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3 flex items-center">
              <Calendar className="h-4 w-4 mr-2" />
              时间范围
            </label>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="all"
                  name="dateRange"
                  checked={dateRange === 'all'}
                  onChange={() => setDateRange('all')}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="all" className="text-gray-700">
                  全部数据
                </label>
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="month"
                  name="dateRange"
                  checked={dateRange === 'month'}
                  onChange={() => setDateRange('month')}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="month" className="text-gray-700">
                  本月
                </label>
              </div>

              <div className="flex items-center space-x-3">
                <input
                  type="radio"
                  id="custom"
                  name="dateRange"
                  checked={dateRange === 'custom'}
                  onChange={() => setDateRange('custom')}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="custom" className="text-gray-700">
                  自定义范围
                </label>
              </div>

              {dateRange === 'custom' && (
                <div className="flex items-center space-x-4 ml-7">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">开始日期</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <span className="text-gray-400">至</span>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">结束日期</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <button
            onClick={handleExport}
            disabled={isExporting}
            className="w-full flex items-center justify-center px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                导出中...
              </>
            ) : (
              <>
                <Download className="h-5 w-5 mr-2" />
                导出数据
              </>
            )}
          </button>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">导出分类数据</h2>
        <p className="text-gray-500 mb-4 text-sm">
          导出您的所有分类信息，包括分类名称、类型和颜色设置。
        </p>
        <button
          onClick={handleExportCategories}
          disabled={isExporting}
          className="flex items-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <FileText className="h-4 w-4 mr-2" />
          导出分类 (CSV)
        </button>
      </div>

      <div className="card p-6 bg-gray-50">
        <h3 className="text-sm font-medium text-gray-700 mb-2">关于数据导出</h3>
        <ul className="text-sm text-gray-500 space-y-1">
          <li>• 导出的数据包含所有记录的详细信息</li>
          <li>• CSV 格式可以直接在 Excel 中打开和编辑</li>
          <li>• JSON 格式适合程序处理和数据迁移</li>
          <li>• 建议定期导出数据进行备份</li>
        </ul>
      </div>
    </div>
  )
}
