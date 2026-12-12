import {useCallback, useEffect, useMemo, useState} from 'react'
import type {PluginClient} from '@host/plugin-sdk'
import {type CalendarOccurrence, calendarOccurrences, localToday, timeLabel} from '@host/shared/calendar'
import {currentWeek} from '@host/shared/timetable'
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

export function useHudSettings(client: PluginClient) {
    const [settings, setSettings] = useState<HudSettings>(defaultHudSettings)
    const [loaded, setLoaded] = useState(false)

    useEffect(() => {
        let active = true
        void client.storage.get<Partial<HudSettings>>(settingsKey).then(saved => {
            if (!active) return
            if (saved && typeof saved === 'object') {
                const merged = {...defaultHudSettings, ...saved}
                delete (merged as Record<string, unknown>).portrait
                setSettings(merged)
            }
            setLoaded(true)
        }).catch(() => {
            if (active) setLoaded(true)
        })
        return () => {
            active = false
        }
    }, [client])

    const updateSettings = useCallback((patch: Partial<HudSettings>) => {
        setSettings(current => {
            const next = {...current, ...patch}
            void client.storage.set(settingsKey, next).catch(() => undefined)
            return next
        })
    }, [client])

    return {settings, updateSettings, loaded}
}

export function useFduNavData(client: PluginClient) {
    const [data, setData] = useState<FduNavData>(emptyData)

    const refresh = useCallback(async (force = false) => {
        setData(current => ({...current, loading: true}))
        const errors: Partial<Record<string, string>> = {}
        const safe = async <T, >(name: string, task: Promise<{
            ok: boolean;
            data?: T;
            error?: string
        }>): Promise<T | null> => {
            try {
                const res = await task
                if (res.ok) return res.data ?? null
                errors[name] = res.error ?? '读取失败'
                return null
            } catch (error) {
                errors[name] = error instanceof Error ? error.message : '读取失败'
                return null
            }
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
            safe('account', client.call('accounts.getState')),
            safe('appInfo', client.call('appInfo.get')),
            safe('timetable', force ? client.call('timetable.get', {refresh: true}) : client.call('timetable.cached')),
            safe('calendar', client.call('calendar.list')),
            safe('todos', client.call('todos.list')),
            safe('notices', client.call('notices.list', force)),
            safe('unread', client.call('notices.unreadState')),
            safe('summaryQueue', client.call('notices.summaryQueue')),
            safe('daily', client.call('dailyReport.view')),
            safe('mail', client.call('mail.overview', force)),
            safe('weather', client.call('weather.forecast', force)),
            safe('card', client.call('campusCard.balance', force)),
            safe('library', client.call('library.crowding', force)),
            safe('sources', client.call('sources.list'))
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
        void refresh(false)
        const stops: (() => void)[] = []
        let alive = true
        const listen = (event: 'calendar.onChanged' | 'todos.onChanged' | 'notices.onChanged' | 'notices.onUnreadChanged' | 'notices.onSummaryQueueChanged' | 'dailyReport.onChanged') => {
            void client.on(event, () => {
                if (alive) void refresh(false)
            }).then(stop => {
                if (alive) stops.push(stop)
                else stop()
            }).catch(() => undefined)
        }
        listen('calendar.onChanged')
        listen('todos.onChanged')
        listen('notices.onChanged')
        listen('notices.onUnreadChanged')
        listen('notices.onSummaryQueueChanged')
        listen('dailyReport.onChanged')
        const timer = setInterval(() => {
            if (alive) void refresh(false)
        }, 5 * 60_000)
        return () => {
            alive = false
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
                label: '未读校园通知',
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
