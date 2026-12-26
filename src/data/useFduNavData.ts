import {useCallback, useEffect, useMemo, useState} from 'react'
import type {PageContext, Result} from '@host/plugin-sdk'
import {type CalendarOccurrence, calendarOccurrences, localToday, timeLabel} from '@host/shared/calendar'
import {currentWeek} from '@host/shared/timetable'
import {applyHudTheme} from '../theme'
import type {FduNavData, HudAlertTag, HudSettings} from '../types'
import {defaultHudSettings} from '../types'

const settingsKey = 'endfield.hud.settings'

const emptyData: FduNavData = {
    account: null,
    appInfo: null,
    timetable: null,
    events: [],
    todos: [],
    notices: null,
    unreadNotices: false,
    summaryQueue: [],
    daily: null,
    mail: null,
    weather: null,
    card: null,
    library: null,
    sources: [],
    loading: true,
    lastSync: null,
    errors: {}
}

export function useHudSettings(client: PageContext) {
    const [settings, setSettings] = useState<HudSettings>(defaultHudSettings)
    const [loaded, setLoaded] = useState(false)

    useEffect(() => {
        let active = true
        void client.storage.get<Partial<HudSettings>>(settingsKey).then(res => {
            if (!active) return
            if (res.ok && res.data && typeof res.data === 'object') {
                const merged = {...defaultHudSettings, ...res.data}
                delete (merged as Record<string, unknown>).portrait
                setSettings(merged)
            }
            setLoaded(true)
        })
        return () => {
            active = false
        }
    }, [client])

    useEffect(() => {
        const applyTheme = () => applyHudTheme(settings)
        applyTheme()
        return client.host.accounts.onThemeChanged(applyTheme)
    }, [client, settings])

    const updateSettings = useCallback((patch: Partial<HudSettings>) => {
        setSettings(current => {
            const next = {...current, ...patch}
            void client.storage.set(settingsKey, next)
            return next
        })
    }, [client])

    return {settings, updateSettings, loaded}
}

export function useFduNavData(client: PageContext) {
    const [data, setData] = useState<FduNavData>(emptyData)

    const refresh = useCallback(async (force = false) => {
        setData(current => ({...current, loading: true}))
        const errors: Partial<Record<string, string>> = {}
        const safe = async <T, >(name: string, task: Promise<Result<T>>): Promise<T | null> => {
            const res = await task
            if (res.ok) return res.data
            errors[name] = res.error
            return null
        }

        const [
            account,
            appInfo,
            timetable,
            events,
            todos,
            notices,
            unread,
            summaryQueue,
            daily,
            mail,
            weather,
            card,
            library,
            sources
        ] = await Promise.all([
            safe('account', client.host.accounts.getState()),
            safe('appInfo', client.host.app.get()),
            safe('timetable', force ? client.host.timetable.get({refresh: true}) : client.host.timetable.cached()),
            safe('calendar', client.host.calendar.list()),
            safe('todos', client.host.todos.list()),
            safe('notices', client.host.notices.list(force)),
            safe('unread', client.host.notices.unreadState()),
            safe('summaryQueue', client.host.notices.summaryQueue()),
            safe('daily', client.host.dailyReport.view()),
            safe('mail', client.host.mail.overview(force)),
            safe('weather', client.host.weather.forecast(force)),
            safe('card', client.host.campusCard.balance(force)),
            safe('library', client.host.library.crowding(force)),
            safe('sources', client.host.sources.list())
        ])

        const now = new Date()
        const stamp = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`
        setData({
            account,
            appInfo,
            timetable,
            events: events ?? [],
            todos: todos ?? [],
            notices,
            unreadNotices: Boolean(unread?.unread),
            summaryQueue: summaryQueue ?? [],
            daily,
            mail,
            weather,
            card,
            library,
            sources: sources ?? [],
            loading: false,
            lastSync: stamp,
            errors
        })
    }, [client])

    useEffect(() => {
        const reload = () => void refresh(false)
        reload()
        const stops = [
            client.events.on('host:agenda.changed', reload),
            client.host.notices.onChanged(reload),
            client.host.notices.onUnreadChanged(reload),
            client.host.notices.onSummaryQueueChanged(reload),
            client.host.dailyReport.onChanged(reload)
        ]
        const timer = setInterval(reload, 5 * 60_000)
        return () => {
            clearInterval(timer)
            for (const stop of stops) stop()
        }
    }, [client, refresh])

    const today = localToday()

    const todayAgenda = useMemo<CalendarOccurrence[]>(
        () => calendarOccurrences(data.timetable, data.events, today, today),
        [data.timetable, data.events, today]
    )

    const nextOccurrence = useMemo<CalendarOccurrence | null>(() => {
        const now = new Date()
        const minute = now.getHours() * 60 + now.getMinutes()
        return todayAgenda.find(item => !item.allDay && item.endMinute > minute) ?? todayAgenda[0] ?? null
    }, [todayAgenda])

    const weekNumber = useMemo(
        () => currentWeek(data.timetable?.startDate ?? null),
        [data.timetable?.startDate]
    )

    const unreadCount = useMemo(
        () => data.notices?.items.filter(item => !item.read).length ?? 0,
        [data.notices]
    )

    const pendingTodos = useMemo(
        () => data.todos.filter(item => !item.completed),
        [data.todos]
    )

    const alerts = useMemo<HudAlertTag[]>(() => {
        const list: HudAlertTag[] = []
        const firstWarn = data.weather?.campuses[0]?.days[0]?.warnings[0]
        if (firstWarn) {
            list.push({
                id: `weather:${firstWarn}`,
                label: '气象预警',
                value: firstWarn.slice(0, 12),
                target: 'weather',
                severity: 'red'
            })
        }
        if (nextOccurrence && !nextOccurrence.allDay) {
            list.push({
                id: `next:${nextOccurrence.key}`,
                label: nextOccurrence.title,
                value: timeLabel(nextOccurrence.startMinute),
                target: 'timetable',
                severity: 'orange'
            })
        }
        if (unreadCount > 0) {
            list.push({
                id: `unread:${unreadCount}`,
                label: '未读通知',
                value: `${unreadCount} 条`,
                target: 'notices',
                severity: 'orange'
            })
        }
        const overdue = pendingTodos.filter(item => item.dueDate && item.dueDate < today).length
        if (overdue > 0) {
            list.push({
                id: `overdue:${overdue}`,
                label: '逾期未完成待办',
                value: `${overdue} 项`,
                target: 'todos',
                severity: 'red'
            })
        }
        return list.slice(0, 2)
    }, [data.weather, nextOccurrence, unreadCount, pendingTodos, today])

    return {
        data,
        refresh,
        today,
        todayAgenda,
        nextOccurrence,
        weekNumber,
        unreadCount,
        pendingTodos,
        alerts
    }
}
