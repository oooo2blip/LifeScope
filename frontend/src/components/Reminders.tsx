import { useState, useEffect } from 'react'
import { useDataStore } from '@/store/dataStore'
import { Bell, BellOff, Clock, Check, X, AlertCircle, Settings, Moon, Sun } from 'lucide-react'
import { format, parseISO } from 'date-fns'

export const Reminders: React.FC = () => {
  const { reminderPreference, fetchReminderPreference, updateReminderPreference, isLoading } = useDataStore()
  const [isEnabled, setIsEnabled] = useState(false)
  const [reminderTime, setReminderTime] = useState('20:00')
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission>('default')
  const [isSaving, setIsSaving] = useState(false)
  const [saveStatus, setSaveStatus] = useState<{ type: 'success' | 'error' | null; message: string }>({ type: null, message: '' })

  useEffect(() => {
    if ('Notification' in window) {
      setNotificationPermission(Notification.permission)
    }
    fetchReminderPreference()
  }, [fetchReminderPreference])

  useEffect(() => {
    if (reminderPreference) {
      setIsEnabled(reminderPreference.is_enabled)
      if (reminderPreference.reminder_time) {
        setReminderTime(reminderPreference.reminder_time)
      }
    }
  }, [reminderPreference])

  const requestNotificationPermission = async () => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission()
      setNotificationPermission(permission)

      if (permission === 'granted') {
        showTestNotification()
      }
    }
  }

  const showTestNotification = () => {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('LifeScope 提醒测试', {
        body: '这是一条测试通知，提醒功能已启用！',
        icon: '/favicon.ico',
      })
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    setSaveStatus({ type: null, message: '' })

    try {
      await updateReminderPreference({
        is_enabled: isEnabled,
        reminder_time: reminderTime,
      })

      setSaveStatus({
        type: 'success',
        message: '提醒设置已保存！'
      })

      if (isEnabled && notificationPermission !== 'granted') {
        setTimeout(() => {
          setSaveStatus({
            type: 'error',
            message: '请先授权浏览器通知权限'
          })
        }, 1500)
      }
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

  const TimeIcon = getTimeIcon(reminderTime)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">提醒设置</h1>
        <p className="mt-1 text-gray-500">设置每日提醒，帮助您养成记录习惯</p>
      </div>

      {saveStatus.type && (
        <div className={`flex items-center p-4 rounded-lg ${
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
                  <Settings className={`h-5 w-5 mr-3 ${
                    notificationPermission === 'granted'
                      ? 'text-green-500'
                      : notificationPermission === 'denied'
                      ? 'text-red-500'
                      : 'text-yellow-500'
                  }`} />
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
              <button
                onClick={showTestNotification}
                className="text-sm text-blue-600 hover:text-blue-700 flex items-center"
              >
                <Bell className="h-4 w-4 mr-1" />
                发送测试通知
              </button>
            )}
          </div>
        )}

        <div className="mt-6 pt-4 border-t flex justify-end">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
          >
            {isSaving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent mr-2" />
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
          注意事项
        </h3>
        <ul className="text-sm text-gray-500 space-y-2">
          <li className="flex items-start">
            <span className="text-blue-500 mr-2">•</span>
            提醒功能需要浏览器通知权限，请确保已授权
          </li>
          <li className="flex items-start">
            <span className="text-blue-500 mr-2">•</span>
            提醒时间基于您的设备本地时间
          </li>
          <li className="flex items-start">
            <span className="text-blue-500 mr-2">•</span>
            如果浏览器已关闭，提醒将不会显示
          </li>
          <li className="flex items-start">
            <span className="text-blue-500 mr-2">•</span>
            建议将 LifeScope 添加到浏览器书签，方便日常记录
          </li>
        </ul>
      </div>

      <div className="card p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">关于提醒系统</h3>
        <div className="prose prose-sm text-gray-600">
          <p>
            每日提醒功能帮助您养成每天记录数据的习惯。设置一个您方便的时间，
            系统将在指定时间通过浏览器通知提醒您记录当天的数据。
          </p>
          <p>
            持续记录数据可以帮助您：
          </p>
          <ul>
            <li>发现生活中的规律和模式</li>
            <li>追踪目标的完成进度</li>
            <li>了解自己的时间分配</li>
            <li>做出更明智的决策</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
