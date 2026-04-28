import { reminderService } from './reminderService'
import { streakService } from './streakService'

const REMINDER_CHECK_INTERVAL = 60000
const STORAGE_KEYS = {
  REMINDER_ENABLED: 'lifescope_reminder_enabled',
  REMINDER_TIME: 'lifescope_reminder_time',
  LAST_REMINDER_DATE: 'lifescope_last_reminder_date',
  IS_CHECKING: 'lifescope_is_checking',
}

interface ReminderState {
  isEnabled: boolean
  reminderTime: string
  lastReminderDate: string | null
}

class ReminderManager {
  private intervalId: number | null = null
  private isInitialized = false
  private onReminderFired: (() => void) | null = null

  getState(): ReminderState {
    return {
      isEnabled: localStorage.getItem(STORAGE_KEYS.REMINDER_ENABLED) === 'true',
      reminderTime: localStorage.getItem(STORAGE_KEYS.REMINDER_TIME) || '20:00',
      lastReminderDate: localStorage.getItem(STORAGE_KEYS.LAST_REMINDER_DATE),
    }
  }

  setState(state: Partial<ReminderState>): void {
    if (state.isEnabled !== undefined) {
      localStorage.setItem(STORAGE_KEYS.REMINDER_ENABLED, state.isEnabled.toString())
    }
    if (state.reminderTime !== undefined) {
      localStorage.setItem(STORAGE_KEYS.REMINDER_TIME, state.reminderTime)
    }
    if (state.lastReminderDate !== undefined) {
      if (state.lastReminderDate === null) {
        localStorage.removeItem(STORAGE_KEYS.LAST_REMINDER_DATE)
      } else {
        localStorage.setItem(STORAGE_KEYS.LAST_REMINDER_DATE, state.lastReminderDate)
      }
    }
  }

  setOnReminderFired(callback: () => void): void {
    this.onReminderFired = callback
  }

  async requestNotificationPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.log('浏览器不支持通知')
      return false
    }

    if (Notification.permission === 'granted') {
      return true
    }

    if (Notification.permission === 'denied') {
      console.log('通知权限已被拒绝')
      return false
    }

    const permission = await Notification.requestPermission()
    return permission === 'granted'
  }

  hasNotificationPermission(): boolean {
    if (!('Notification' in window)) return false
    return Notification.permission === 'granted'
  }

  showNotification(title: string, body: string): void {
    if (!this.hasNotificationPermission()) {
      console.log('没有通知权限')
      return
    }

    try {
      const notification = new Notification(title, {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: 'lifescope-reminder',
      })

      notification.onclick = () => {
        window.focus()
        notification.close()
      }

      setTimeout(() => notification.close(), 10000)
    } catch (error) {
      console.error('发送通知失败:', error)
    }
  }

  private getTodayString(): string {
    const today = new Date()
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  }

  private isTimeToRemind(reminderTime: string): boolean {
    const now = new Date()
    const [hours, minutes] = reminderTime.split(':').map(Number)

    const currentMinutes = now.getHours() * 60 + now.getMinutes()
    const reminderMinutes = hours * 60 + minutes

    const timeDiff = currentMinutes - reminderMinutes
    return timeDiff >= 0 && timeDiff < 5
  }

  private alreadyRemindedToday(): boolean {
    const state = this.getState()
    const today = this.getTodayString()
    return state.lastReminderDate === today
  }

  private async checkTodayHasRecord(): Promise<boolean> {
    try {
      const todayCheckin = await streakService.checkToday()
      return todayCheckin.has_checked_in_today
    } catch (error) {
      console.error('检查今日记录失败:', error)
      return false
    }
  }

  async performCheck(): Promise<void> {
    const state = this.getState()

    if (!state.isEnabled) {
      return
    }

    if (!this.isTimeToRemind(state.reminderTime)) {
      return
    }

    if (this.alreadyRemindedToday()) {
      return
    }

    const hasRecord = await this.checkTodayHasRecord()

    if (!hasRecord) {
      const hasPermission = await this.requestNotificationPermission()

      if (hasPermission) {
        this.showNotification(
          'LifeScope 提醒',
          '今天还没有记录任何数据，快去添加一条记录吧！'
        )
      }

      this.setState({ lastReminderDate: this.getTodayString() })

      if (this.onReminderFired) {
        this.onReminderFired()
      }

      console.log('提醒已发送:', new Date().toLocaleString())
    } else {
      this.setState({ lastReminderDate: this.getTodayString() })
      console.log('今日已有记录，跳过提醒')
    }
  }

  private async syncWithServer(): Promise<void> {
    try {
      const serverPref = await reminderService.getPreferences()
      this.setState({
        isEnabled: serverPref.is_enabled,
        reminderTime: serverPref.reminder_time || '20:00',
      })
    } catch (error) {
      console.log('使用本地存储的提醒设置')
    }
  }

  start(): void {
    if (this.isInitialized) {
      console.log('提醒管理器已在运行')
      return
    }

    this.syncWithServer()

    this.performCheck()

    this.intervalId = window.setInterval(() => {
      this.performCheck()
    }, REMINDER_CHECK_INTERVAL)

    this.isInitialized = true
    console.log('提醒管理器已启动，检查间隔:', REMINDER_CHECK_INTERVAL / 1000, '秒')
  }

  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
    this.isInitialized = false
    console.log('提醒管理器已停止')
  }

  async updateSettings(isEnabled: boolean, reminderTime: string): Promise<void> {
    this.setState({
      isEnabled,
      reminderTime,
    })

    try {
      await reminderService.updatePreferences({
        is_enabled: isEnabled,
        reminder_time: reminderTime,
      })
    } catch (error) {
      console.error('同步服务器设置失败:', error)
    }

    if (isEnabled) {
      this.requestNotificationPermission()
    }

    console.log('提醒设置已更新:', { isEnabled, reminderTime })
  }

  getNextReminderTime(): Date | null {
    const state = this.getState()

    if (!state.isEnabled) {
      return null
    }

    const now = new Date()
    const [hours, minutes] = state.reminderTime.split(':').map(Number)

    const nextReminder = new Date(now)
    nextReminder.setHours(hours, minutes, 0, 0)

    if (nextReminder <= now) {
      nextReminder.setDate(nextReminder.getDate() + 1)
    }

    return nextReminder
  }

  getTimeUntilNextReminder(): { hours: number; minutes: number } | null {
    const nextTime = this.getNextReminderTime()
    if (!nextTime) return null

    const now = new Date()
    const diffMs = nextTime.getTime() - now.getTime()
    const diffMins = Math.ceil(diffMs / 60000)

    const hours = Math.floor(diffMins / 60)
    const minutes = diffMins % 60

    return { hours, minutes }
  }
}

export const reminderManager = new ReminderManager()

if (typeof window !== 'undefined') {
  const existingChecker = localStorage.getItem(STORAGE_KEYS.IS_CHECKING)
  if (!existingChecker) {
    localStorage.setItem(STORAGE_KEYS.IS_CHECKING, 'true')
    window.addEventListener('beforeunload', () => {
      localStorage.removeItem(STORAGE_KEYS.IS_CHECKING)
    })
  }
}
