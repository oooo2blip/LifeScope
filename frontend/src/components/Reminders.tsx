import { useState, useEffect, useCallback } from 'react'
import { useDataStore } from '@/store/dataStore'
import { reminderManager } from '@/utils/reminderManager'
import { Bell, BellOff, Check, AlertCircle, Moon, Sun, Play, Pause, RefreshCw, Clock } from 'lucide-react'

export const Reminders: React.FC = () => {
  const { reminderPreference, fetchReminderPreference } = useDataStore()
  const [isEnabled, setIsEnabled] = useState(false)
  const [reminderTime, setReminderTime] = useState('20:00')
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')
  const [isSaving, setIsSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' })
  const [nextReminderInfo, setNextReminderInfo] = useState<{ hours: number; minutes: number } | null>(null)
  const [isManagerRunning, setIsManagerRunning] = useState(false)

  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission)
    }

    const state = reminderManager.getState()
    setIsEnabled(state.isEnabled)
    setReminderTime(state.reminderTime)

    fetchReminderPreference()

    const interval = setInterval(() => {
      const info = reminderManager.getTimeUntilNextReminder()
      setNextReminderInfo(info)
    }, 1000)

    return () => clearInterval(interval)
  }, [fetchReminderPreference])

  useEffect(() => {
    if (reminderPreference) {
      if (reminderPreference.is_enabled !== isEnabled) {
        setIsEnabled(reminderPreference.is_enabled)
      }
      if (reminderPreference.reminder_time && reminderPreference.reminder_time !== reminderTime) {
        setReminderTime(reminderPreference.reminder_time)
      }
    }
  }, [reminderPreference, isEnabled, reminderTime])

  const requestNotificationPermission = async () => {
    const granted = await reminderManager.requestNotificationPermission()
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission)
    }
    return granted
  }

  const showTestNotification = useCallback(() => {
    reminderManager.showNotification(
      'LifeScope 提醒测试',
      '这是一条测试通知，提醒功能已正常工作！'
    )
  }, [])

  const handleSave = async () => {
    setIsSaving(true)
    setSaveStatus({ type: null, message: '' })

    try {
      await reminderManager.updateSettings(isEnabled, reminderTime)

      if (isEnabled && !reminderManager.hasNotificationPermission()) {
        const granted = await requestNotificationPermission()
        if (!granted) {
          setSaveStatus({
            type: 'error',
            message: '设置已保存，但通知权限未授权'
          })
          return
        }
      }

      setSaveStatus({
        type: 'success',
        message: '提醒设置已保存！'
      })

      setTimeout(() => {
        setSaveStatus({ type: null, message: '' })
      }, 3000)
    } catch (error) {
      setSaveStatus({
        type: 'error',
        message: '保存失败，请稍后重试'
      })
    } finally {
      setIsSaving(false)
    }
  }

  const getTimeDisplay = (time: string) => {
    const [hours, minutes] = time.split(':')
    const hour = parseInt(hours)
    const period = hour >= 12 ? '下午' : '上午'
    const displayHour = hour > 12 ? hour - 12 : hour
    return `${period} ${displayHour}:${minutes}`
  }

  const getTimeIcon = (time: string) => {
    const [hours] = time.split(':')
    const hour = parseInt(hours)
    if (hour >= 6 && hour < 18) {
      return Sun
    }
    return Moon
  }

  const formatTimeUntil = (info: { hours: number; minutes: number } | null) => {
    if (!info) return null
    if (info.hours === 0) {
      return `${info.minutes} 分钟后`
    }
    return `${info.hours} 小时 ${info.minutes} 分钟后`
  }

  const TimeIcon = getTimeIcon(reminderTime)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">提醒设置</h1>
        <p className="mt-1 text-gray-500">设置每日提醒，帮助您养成记录习惯</p>
      </div>

      {saveStatus.type && (
        <div className={`flex items-center p-4 rounded-lg animate-pulse ${
          saveStatus.type === 'success'
            ? 'bg-green-50 border border-green-200'
            : 'bg-red-50 border border-red-200'
        }`}>
          {saveStatus.type === 'success' ? (
            <Check className="h-5 w-5 text-green-500 mr-3" />
          ) : (
            <AlertCircle className="h-5 w-5 text-red-500 mr-3" />
          )}
          <span className={saveStatus.type === 'success' ? 'text-green-700' : 'text-red-700'}>
            {saveStatus.message}
          </span>
        </div>
      )}

      <div className="card p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <div className={`p-3 rounded-full ${isEnabled ? 'bg-blue-100' : 'bg-gray-100'}`}>
              {isEnabled ? (
                <Bell className="h-6 w-6 text-blue-600" />
              ) : (
                <BellOff className="h-6 w-6 text-gray-400" />
              )}
            </div>
            <div className="ml-4">
              <h3 className="text-lg font-semibold text-gray-900">每日提醒</h3>
              <p className="text-sm text-gray-500">
                {isEnabled
                  ? `已启用，将在 ${getTimeDisplay(reminderTime)} 提醒您`
                  : '提醒功能已关闭'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setIsEnabled(!isEnabled)}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors ${
              isEnabled ? 'bg-blue-600' : 'bg-gray-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                isEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {isEnabled && nextReminderInfo && (
          <div className="mb-4 p-3 bg-blue-50 rounded-lg">
            <div className="flex items-center text-sm text-blue-700">
              <Clock className="h-4 w-4 mr-2" />
              <span>下次提醒: {formatTimeUntil(nextReminderInfo)}</span>
            </div>
          </div>
        )}

        {isEnabled && (
          <div className="space-y-6 pt-4 border-t">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                提醒时间
              </label>
              <div className="flex items-center space-x-4">
                <div className={`flex items-center px-4 py-3 rounded-lg border ${
                  isEnabled ? 'border-blue-300 bg-blue-50' : 'border-gray-200 bg-gray-50'
                }`}>
                  <TimeIcon className={`h-5 w-5 mr-3 ${
                    isEnabled ? 'text-blue-600' : 'text-gray-400'
                  }`} />
                  <input
                    type="time"
                    value={reminderTime}
                    onChange={(e) => setReminderTime(e.target.value)}
                    disabled={!isEnabled}
                    className="bg-transparent text-xl font-semibold text-gray-900 focus:outline-none disabled:opacity-50"
                  />
                </div>
                <span className="text-sm text-gray-500">
                  {getTimeDisplay(reminderTime)}
                </span>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                选择您希望收到提醒的时间，建议选择您方便记录的时间段
              </p>
            </div>

            <div className={`p-4 rounded-lg ${
              notificationPermission === 'granted'
                ? 'bg-green-50 border border-green-200'
                : notificationPermission === 'denied'
                ? 'bg-red-50 border border-red-200'
                : 'bg-yellow-50 border border-yellow-200'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  {notificationPermission === 'granted' ? (
                    <Check className="h-5 w-5 text-green-500 mr-3" />
                  ) : notificationPermission === 'denied' ? (
                    <AlertCircle className="h-5 w-5 text-red-500 mr-3" />
                  ) : (
                    <Bell className="h-5 w-5 text-yellow-500 mr-3" />
                  )}
                  <div>
                    <p className={`font-medium ${
                      notificationPermission === 'granted'
                        ? 'text-green-700'
                        : notificationPermission === 'denied'
                        ? 'text-red-700'
                        : 'text-yellow-700'
                    }`}>
                      浏览器通知权限
                    </p>
                    <p className={`text-sm ${
                      notificationPermission === 'granted'
                        ? 'text-green-600'
                        : notificationPermission === 'denied'
                        ? 'text-red-600'
                        : 'text-yellow-600'
                    }`}>
                      {notificationPermission === 'granted'
                        ? '已授权，提醒功能正常工作'
                        : notificationPermission === 'denied'
                        ? '已拒绝，需要在浏览器设置中重新授权'
                        : '未授权，点击下方按钮授权'}
                    </p>
                  </div>
                </div>

                {notificationPermission !== 'granted' && notificationPermission !== 'denied' && (
                  <button
                    onClick={requestNotificationPermission}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm"
                  >
                    授权通知
                  </button>
                )}
              </div>
            </div>

            {notificationPermission === 'granted' && (
              <div className="flex items-center space-x-4">
                <button
                  onClick={showTestNotification}
                  className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
                >
                  <Bell className="h-4 w-4 mr-1" />
                  发送测试通知
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 pt-4 border-t flex justify-end space-x-3">
          <button
            onClick={() => {
              reminderManager.stop()
              setIsManagerRunning(false)
            }}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm flex items-center"
          >
            <Pause className="h-4 w-4 mr-2" />
            暂停检查
          </button>
          <button
            onClick={() => {
              reminderManager.start()
              setIsManagerRunning(true)
            }}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm flex items-center"
          >
            <Play className="h-4 w-4 mr-2" />
            立即检查
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
          >
            {isSaving ? (
              <>
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                保存中...
              </>
            ) : (
              <>
                <Check className="h-4 w-4 mr-2" />
                保存设置
              </>
            )}
          </button>
        </div>
      </div>

      <div className="card p-6 bg-gray-50">
        <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center">
          <AlertCircle className="h-4 w-4 mr-2" />
          提醒系统说明
        </h3>
        <ul className="text-sm text-gray-500 space-y-2">
          <li className="flex items-start">
            <span className="text-blue-500 mr-2">•</span>
            <span><strong>自动检查：</strong>系统每分钟自动检查一次是否到了提醒时间</span>
          </li>
          <li className="flex items-start">
            <span className="text-blue-500 mr-2">•</span>
            <span><strong>持久化设置：</strong>提醒设置保存在本地存储中，页面刷新后自动恢复</span>
          </li>
          <li className="flex items-start">
            <span className="text-blue-500 mr-2">•</span>
            <span><strong>智能提醒：</strong>只有在当天没有记录数据时才会发送通知</span>
          </li>
          <li className="flex items-start">
            <span className="text-blue-500 mr-2">•</span>
            <span><strong>防重复：</strong>每天只发送一次提醒，避免打扰</span>
          </li>
          <li className="flex items-start">
            <span className="text-blue-500 mr-2">•</span>
            <span><strong>后台运行：</strong>只要浏览器标签页打开，提醒系统就会持续运行</span>
          </li>
        </ul>
      </div>

      <div className="card p-6 bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
        <div className="flex items-start">
          <div className="p-2 bg-blue-100 rounded-lg mr-4">
            <Bell className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              让提醒系统帮助您养成习惯
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              研究表明，持续记录数据可以帮助您更好地了解自己的生活规律。
              设置一个方便的提醒时间，让系统帮助您保持记录习惯！
            </p>
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                ⏰ 每日提醒
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                📊 数据追踪
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                🎯 目标达成
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
