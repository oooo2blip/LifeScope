import { useDataStore } from '@/store/dataStore'
import { TimeRangeType } from '@/types'
import { format } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { Calendar, ChevronDown } from 'lucide-react'
import { useState, useRef, useEffect } from 'react'

export const TimeRangeSelector: React.FC = () => {
  const { timeRange, setTimeRange } = useDataStore()
  const [isOpen, setIsOpen] = useState(false)
  const [showCustom, setShowCustom] = useState(false)
  const [customStart, setCustomStart] = useState(
    format(timeRange.startDate, 'yyyy-MM-dd')
  )
  const [customEnd, setCustomEnd] = useState(
    format(timeRange.endDate, 'yyyy-MM-dd')
  )
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const options: { label: string; value: TimeRangeType }[] = [
    { label: '今日', value: 'today' },
    { label: '本周', value: 'week' },
    { label: '本月', value: 'month' },
    { label: '自定义', value: 'custom' },
  ]

  const handleSelect = (value: TimeRangeType) => {
    if (value === 'custom') {
      setShowCustom(true)
    } else {
      setTimeRange(value)
      setShowCustom(false)
      setIsOpen(false)
    }
  }

  const handleCustomApply = () => {
    const start = new Date(customStart)
    const end = new Date(customEnd)
    end.setHours(23, 59, 59, 999)
    setTimeRange('custom', start, end)
    setShowCustom(false)
    setIsOpen(false)
  }

  const getCurrentLabel = () => {
    if (timeRange.type === 'custom') {
      return `${format(timeRange.startDate, 'MM/dd', { locale: zhCN })} - ${format(timeRange.endDate, 'MM/dd', { locale: zhCN })}`
    }
    return options.find((o) => o.value === timeRange.type)?.label || '本周'
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <Calendar className="h-4 w-4 mr-2 text-gray-400" />
        <span>{getCurrentLabel()}</span>
        <ChevronDown className="h-4 w-4 ml-2 text-gray-400" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
          <div className="py-1">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => handleSelect(option.value)}
                className={`w-full text-left px-4 py-2 text-sm transition-colors ${
                  timeRange.type === option.value
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {showCustom && (
            <div className="border-t border-gray-200 p-4">
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    开始日期
                  </label>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    结束日期
                  </label>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="input-field text-sm"
                  />
                </div>
                <button
                  onClick={handleCustomApply}
                  className="w-full btn-primary text-sm"
                >
                  应用
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
