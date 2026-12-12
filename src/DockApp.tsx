import {useEffect, useRef, useState} from 'react'
import type {PluginClient, WidgetState} from '@host/plugin-sdk'
import {timeLabel} from '@host/shared/calendar'
import {applyHudTheme} from './theme'
import {useFduNavData, useHudSettings} from './data/useFduNavData'
import {HudIcon} from './components/HudIcon'
import {HudButton} from './components/HudPrimitives'

const weekShort = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']

export function DockApp({client}: { client: PluginClient }) {
    const {settings} = useHudSettings(client)
    const {data, nextOccurrence, unreadCount, pendingTodos} = useFduNavData(client)
    const [now, setNow] = useState(() => new Date())
    const [hudOpen, setHudOpen] = useState(false)
    const [dockState, setDockState] = useState<WidgetState | undefined>(client.state.widget)
    const dragRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        applyHudTheme(settings)
    }, [settings])

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000)
        return () => clearInterval(timer)
    }, [])

    useEffect(() => {
        client.ready()
        void client.widgets.getState('hud').then(state => setHudOpen(state.visible)).catch(() => undefined)
        const stopState = client.onState(next => {
            if (next.widget) setDockState(next.widget)
        })
        let stopWidgets: (() => void) | undefined
        void client.widgets.onChanged(next => {
            if (next.id === 'hud') setHudOpen(next.visible)
            if (next.id === 'dock') setDockState(next)
        }).then(stop => {
            stopWidgets = stop
        }).catch(() => undefined)
        return () => {
            stopState()
            stopWidgets?.()
        }
    }, [client])

    useEffect(() => {
        const updateDrag = () => {
            if (dockState?.locked || dockState?.visible === false) return
            const el = dragRef.current
            if (!el) return
            const rect = el.getBoundingClientRect()
            if (rect.width <= 0 || rect.height <= 0) return
            void client.widgets.setDragRegions([{
                x: Math.max(0, Math.round(rect.left)),
                y: Math.max(0, Math.round(rect.top)),
                width: Math.round(rect.width),
                height: Math.round(rect.height)
            }]).catch(() => undefined)
        }
        updateDrag()
        const observer = new ResizeObserver(updateDrag)
        if (dragRef.current) observer.observe(dragRef.current)
        return () => observer.disconnect()
    }, [client, dockState?.locked, dockState?.visible])

    const hh = String(now.getHours()).padStart(2, '0')
    const mm = String(now.getMinutes()).padStart(2, '0')
    const ss = String(now.getSeconds()).padStart(2, '0')
    const dateLabel = `${weekShort[now.getDay()]} ${now.getMonth() + 1}/${now.getDate()}`

    const toggleHud = () => {
        if (hudOpen) void client.widgets.hide('hud').catch(() => undefined)
        else void client.widgets.open('hud').catch(() => undefined)
    }

    return <div className="ef-dock-root">
        <div className="ef-dock-shell">
            <div className="ef-dock-top">
                <div ref={dragRef} className="ef-dock-drag" title="拖动浮标">
                    <span className="ef-grip-dots" aria-hidden="true">
                        <i/><i/><i/><i/><i/><i/>
                    </span>
                    <span className="ef-dock-time tabular">{hh}:{mm}:{ss}</span>
                    <span className="ef-dock-date tabular">{dateLabel}</span>
                </div>
                <button
                    type="button"
                    className={`ef-icon-bare${dockState?.alwaysOnTop ? ' is-active' : ''}`}
                    title={dockState?.alwaysOnTop ? '取消置顶' : '窗口置顶'}
                    aria-label={dockState?.alwaysOnTop ? '取消置顶' : '窗口置顶'}
                    onClick={() => {
                        void client.widgets.setAlwaysOnTop('dock', !dockState?.alwaysOnTop).catch(() => undefined)
                    }}
                >
                    <HudIcon name="pin" size={14}/>
                </button>
            </div>

            <div className="ef-dock-mid">
                <div className="ef-dock-cell">
                    <span className="ef-dock-cell-label">CARD</span>
                    <span className="ef-dock-cell-val tabular">{data.card ? `¥${data.card.balance}` : '--'}</span>
                </div>
                <div className="ef-dock-cell">
                    <span className="ef-dock-cell-label">NOTICES</span>
                    <span className="ef-dock-cell-val tabular">{unreadCount} 未读</span>
                </div>
                <div className="ef-dock-cell">
                    <span className="ef-dock-cell-label">TODOS</span>
                    <span className="ef-dock-cell-val tabular">{pendingTodos.length} 待办</span>
                </div>
            </div>

            <div className="ef-dock-bottom">
                <span className="ef-dock-next tabular">
                    {nextOccurrence
                        ? `${nextOccurrence.allDay ? 'TODAY' : timeLabel(nextOccurrence.startMinute)} ${nextOccurrence.title}`
                        : '今日日程已清空'}
                </span>
                <div className="ef-dock-actions">
                    <button
                        type="button"
                        className="ef-icon-bare"
                        title="打开 FduNav 主窗口"
                        aria-label="打开 FduNav 主窗口"
                        onClick={() => void client.navigate('page.dashboard').catch(() => undefined)}
                    >
                        <HudIcon name="ext" size={14}/>
                    </button>
                    <HudButton variant="primary" size="sm" onClick={toggleHud}>
                        {hudOpen ? '收起 HUD' : '展开 HUD'}
                    </HudButton>
                </div>
            </div>
        </div>
    </div>
}
