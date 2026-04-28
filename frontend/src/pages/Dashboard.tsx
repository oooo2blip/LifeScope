import { useEffect } from 'react'
import { useDataStore } from '@/store/dataStore'
import { TimeRangeSelector } from '@/components/TimeRangeSelector'
import { StatsContainer } from '@/components/StatsCard'
import { TrendChart } from '@/components/TrendChart'
import { CategoryPieChart, CategoryBarChart } from '@/components/CategoryChart'
import { Insights } from '@/components/Insights'

export const Dashboard: React.FC = () => {
  const { fetchRecords, fetchCategories, filterRecordsByTimeRange, generateInsights, timeRange } = useDataStore()

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  useEffect(() => {
    fetchRecords()
  }, [fetchRecords])

  useEffect(() => {
    filterRecordsByTimeRange()
    generateInsights()
  }, [timeRange, filterRecordsByTimeRange, generateInsights])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">仪表盘</h1>
          <p className="mt-1 text-gray-500">查看您的数据统计和趋势分析</p>
        </div>
        <TimeRangeSelector />
      </div>

      <StatsContainer />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <TrendChart />
        </div>
        <div>
          <CategoryPieChart />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <CategoryBarChart />
        </div>
        <div>
          <Insights />
        </div>
      </div>
    </div>
  )
}
