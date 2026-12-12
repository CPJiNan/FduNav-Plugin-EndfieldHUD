import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import type {PluginClient, WidgetState} from '@host/plugin-sdk'
import {timeLabel} from '@host/shared/calendar'
import {applyHudTheme} from './theme'
import type {HudModuleId} from './types'
import {useFduNavData, useHudSettings} from './data/useFduNavData'
import {GameMaskIcon, HudIcon} from './components/HudIcon'
import {MechanicalWatch} from './components/MechanicalWatch'
import {NavigationPlates, type NavItem} from './components/NavigationPlates'
import {ClockPanel} from './components/ClockPanel'
import {IdentityCard} from './components/IdentityCard'
import {HudConfirmBar, HudToast} from './components/HudPrimitives'
import {OverviewModule} from './modules/OverviewModule'
import {CalendarModule, TimetableModule, TodosModule} from './modules/ScheduleModules'
import {DailyModule, MailModule, NoticesModule, WeatherModule} from './modules/CampusModules'
import {
    ActionsModule,
    CardModule,
    DisplayModule,
    LibraryModule,
    MonitorModule,
    ProfileModule
} from './modules/TelemetryModules'

export function HudApp({client}: { client: PluginClient }) {
    const {settings, updateSettings} = useHudSettings(client)
    const {
        data,
        refresh,
        todayAgenda,
        nextOccurrence,
        weekNumber,
        unreadCount,
        pendingTodos,
        alerts
    } = useFduNavData(client)

    const [activeModule, setActiveModule] = useState<HudModuleId>('overview')
    const [widgetState, setWidgetState] = useState<WidgetState | undefined>(client.state.widget)
    const [dismissedAlerts, setDismissedAlerts] = useState<string[]>([])
    const [confirmHide, setConfirmHide] = useState(false)
    const [toast, setToast] = useState<{ title: string; detail: string } | null>(null)
    const [scale, setScale] = useState(1)
    const [tilt, setTilt] = useState({rx: 3.5, ry: -2})
    const [dragging, setDragging] = useState(false)

    const rootRef = useRef<HTMLDivElement>(null)
    const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
    const ignoringRef = useRef(false)
    const dragSession = useRef<{
        id: number
        startX: number
        startY: number
        bounds: { x: number; y: number; width: number; height: number }
        sentX: number
        sentY: number
        lastAt: number
    } | null>(null)
    const dragPending = useRef<{ x: number; y: number } | null>(null)
    const dragFrame = useRef(0)

    const showToast = useCallback((title: string, detail: string) => {
        clearTimeout(toastTimer.current)
        setToast({title, detail})
        toastTimer.current = setTimeout(() => setToast(null), 1800)
    }, [])

    useEffect(() => {
        applyHudTheme(settings)
    }, [settings])

    useEffect(() => {
        client.ready()
        const stopState = client.onState(next => {
            if (next.widget) setWidgetState(next.widget)
        })
        let stopWidget: (() => void) | undefined
        void client.widgets.onChanged(next => {
            if (next.id === 'hud') setWidgetState(next)
        }).then(stop => {
            stopWidget = stop
        }).catch(() => undefined)
        return () => {
            stopState()
            stopWidget?.()
            clearTimeout(toastTimer.current)
        }
    }, [client])

    useEffect(() => {
        const updateScale = () => {
            const width = window.innerWidth
            const height = window.innerHeight
            const next = Math.min(width / 1000, height / 640)
            setScale(Number.isFinite(next) && next > 0 ? next : 1)
        }
        updateScale()
        window.addEventListener('resize', updateScale)
        return () => window.removeEventListener('resize', updateScale)
    }, [])

    useEffect(() => {
        void client.widgets.setDragRegions([]).catch(() => undefined)
    }, [client])

    useEffect(() => {
        if (!settings.passthrough && ignoringRef.current) {
            ignoringRef.current = false
            void client.widgets.setIgnoreMouseEvents(false).catch(() => undefined)
        }
    }, [client, settings.passthrough])

    const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
        if (settings.parallax) {
            const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1
            const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1
            setTilt({
                rx: 3.5 - ny * 3.5,
                ry: -2 + nx * 3
            })
        }
        if (settings.passthrough && !widgetState?.locked) {
            const target = event.target as HTMLElement | null
            const onEmpty = !target || target === rootRef.current || target.classList.contains('ef-stage-scaler') || target.classList.contains('ef-stage-3d')
            if (onEmpty !== ignoringRef.current) {
                ignoringRef.current = onEmpty
                void client.widgets.setIgnoreMouseEvents(onEmpty).catch(() => undefined)
            }
        }
    }

    const flushDrag = () => {
        dragFrame.current = 0
        const session = dragSession.current
        const pending = dragPending.current
        if (!session || !pending) return
        if (pending.x === session.sentX && pending.y === session.sentY) return
        session.sentX = pending.x
        session.sentY = pending.y
        session.lastAt = performance.now()
        void client.widgets.setBounds('hud', {...session.bounds, x: pending.x, y: pending.y}).catch(() => undefined)
    }

    const handleDragStart = (event: React.PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0 || widgetState?.locked || settings.lockPosition) return
        const bounds = widgetState?.bounds
        if (!bounds) return
        event.currentTarget.setPointerCapture(event.pointerId)
        dragSession.current = {
            id: event.pointerId,
            startX: event.screenX,
            startY: event.screenY,
            bounds: {x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height},
            sentX: bounds.x,
            sentY: bounds.y,
            lastAt: 0
        }
        dragPending.current = {x: bounds.x, y: bounds.y}
        setDragging(true)
    }

    const handleDragMove = (event: React.PointerEvent<HTMLDivElement>) => {
        const session = dragSession.current
        if (!session || session.id !== event.pointerId) return
        const x = session.bounds.x + Math.round(event.screenX - session.startX)
        const y = session.bounds.y + Math.round(event.screenY - session.startY)
        dragPending.current = {x, y}
        if (dragFrame.current) return
        if (performance.now() - session.lastAt >= 32) flushDrag()
        else dragFrame.current = requestAnimationFrame(flushDrag)
    }

    const handleDragEnd = (event: React.PointerEvent<HTMLDivElement>) => {
        const session = dragSession.current
        if (!session || session.id !== event.pointerId) return
        dragSession.current = null
        dragPending.current = null
        setDragging(false)
        cancelAnimationFrame(dragFrame.current)
        dragFrame.current = 0
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId)
        }
    }

    const handlePointerLeave = () => {
        setTilt({rx: 3.5, ry: -2})
    }

    const visibleAlerts = useMemo(
        () => alerts.filter(item => !dismissedAlerts.includes(item.id)),
        [alerts, dismissedAlerts]
    )

    const leftItems = useMemo<NavItem[]>(() => [
        {id: 'overview', label: '总览', iconSrc: './assets/icons/AIC_Icon.png'},
        {id: 'display', label: '外观', iconSrc: './assets/icons/Gear_icon.png'},
        {id: 'actions', label: '快捷', iconSrc: './assets/icons/Power_icon.png'},
        {id: 'profile', label: '档案', iconSrc: './assets/icons/Operator_icon.png'}
    ], [])

    const rightItems = useMemo<NavItem[]>(() => [
        {
            id: 'timetable',
            label: '课表',
            iconSrc: './assets/icons/Calendar_Icon.png',
            badge: todayAgenda.length ? String(todayAgenda.length) : undefined
        },
        {id: 'calendar', label: '日历', iconSrc: './assets/icons/World_Map_Icon.png'},
        {
            id: 'todos',
            label: '待办',
            iconSrc: './assets/icons/Mission_Icon.png',
            badge: pendingTodos.length ? String(pendingTodos.length) : undefined
        },
        {
            id: 'notices',
            label: '通知',
            iconSrc: './assets/icons/Database_Icon.png',
            badge: unreadCount ? String(unreadCount) : undefined
        },
        {id: 'daily', label: '日报', iconSrc: './assets/icons/Archive_Icon.png'},
        {id: 'mail', label: '邮箱', iconSrc: './assets/icons/Questionnaire_Icon.png'},
        {id: 'weather', label: '天气', iconSrc: './assets/icons/Region_icon.png'},
        {id: 'monitor', label: '日志', iconSrc: './assets/icons/Projection_Icon.png'}
    ], [todayAgenda.length, pendingTodos.length, unreadCount])

    const bottomLeft: NavItem = {id: 'card', label: '校园卡', iconSrc: './assets/icons/Factory_icon.png'}
    const bottomRight: NavItem = {id: 'library', label: '图书馆', iconSrc: './assets/icons/Depot_icon.png'}

    const gaugeInfo = useMemo(() => {
        if (settings.gaugeMode === 'todos') {
            const done = data.todos.filter(t => t.completed).length
            return {label: 'TASKS', value: `${done} / ${data.todos.length}`, next: 'unread' as const}
        }
        if (settings.gaugeMode === 'unread') {
            return {label: 'UNREAD', value: `${unreadCount} MSG`, next: 'card' as const}
        }
        return {label: 'BALANCE', value: data.card ? `¥${data.card.balance}` : '--', next: 'todos' as const}
    }, [settings.gaugeMode, data.todos, data.card, unreadCount])

    const leftClockStatus = nextOccurrence
        ? `${nextOccurrence.allDay ? 'TODAY' : timeLabel(nextOccurrence.startMinute)} ${nextOccurrence.title}`
        : `WEEK ${String(Math.max(1, weekNumber)).padStart(2, '0')} · CLEAR`

    const rightClockStatus = widgetState?.alwaysOnTop ? 'PINNED' : (unreadCount > 0 ? `${unreadCount} ALERT` : 'ONLINE')

    const totalTodos = data.todos.length
    const doneTodos = data.todos.filter(t => t.completed).length
    const idProgress = totalTodos > 0 ? doneTodos / totalTodos : Math.min(1, weekNumber / 18)

    return <div
        ref={rootRef}
        className={`ef-root${dragging ? ' is-dragging' : ''}${settings.lockPosition ? ' is-locked' : ''}`}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
    >
        <div className="ef-stage-scaler" style={{transform: `scale(${scale * (settings.parallax ? 0.95 : 1)})`}}>
            <div
                className="ef-stage-3d"
                style={{
                    transform: settings.parallax
                        ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) rotateZ(-0.6deg)`
                        : 'none'
                }}
            >
                <MechanicalWatch ambientMotion={settings.ambientMotion}/>

                <div className="ef-top-bar">
                    <div className="ef-top-left-stack">
                        <div className="ef-brand-strip">
                            <div
                                className="ef-drag-handle"
                                title="拖动组件"
                                onPointerDown={handleDragStart}
                                onPointerMove={handleDragMove}
                                onPointerUp={handleDragEnd}
                                onPointerCancel={handleDragEnd}
                            >
                                <span className="ef-grip-dots" aria-hidden="true">
                                    <i/><i/><i/><i/><i/><i/>
                                </span>
                                <span className="ef-brand-title">ENDFIELD // FDUNAV</span>
                            </div>
                            <span className="ef-brand-divider"/>
                            <div className="ef-top-tools">
                                <button
                                    type="button"
                                    className={`ef-icon-bare${widgetState?.alwaysOnTop ? ' is-active' : ''}`}
                                    title={widgetState?.alwaysOnTop ? '取消置顶' : '窗口置顶'}
                                    aria-label={widgetState?.alwaysOnTop ? '取消置顶' : '窗口置顶'}
                                    onClick={() => {
                                        const next = !widgetState?.alwaysOnTop
                                        void client.widgets.setAlwaysOnTop('hud', next).then(() => {
                                            showToast('PIN', next ? '桌面组件已置顶' : '已取消置顶')
                                        }).catch(() => undefined)
                                    }}
                                >
                                    <HudIcon name="pin" size={14}/>
                                </button>
                                <button
                                    type="button"
                                    className={`ef-icon-bare${settings.lockPosition ? ' is-active' : ''}`}
                                    title={settings.lockPosition ? '解除位置锁定' : '锁定位置'}
                                    aria-label={settings.lockPosition ? '解除位置锁定' : '锁定位置'}
                                    onClick={() => updateSettings({lockPosition: !settings.lockPosition})}
                                >
                                    <HudIcon name={settings.lockPosition ? 'unlock' : 'lock'} size={14}/>
                                </button>
                                <button
                                    type="button"
                                    className="ef-icon-bare"
                                    title="打开 FduNav 主窗口"
                                    aria-label="打开 FduNav 主窗口"
                                    onClick={() => {
                                        void client.navigate('page.dashboard').catch(() => undefined)
                                    }}
                                >
                                    <HudIcon name="ext" size={14}/>
                                </button>
                                <button
                                    type="button"
                                    className="ef-icon-bare"
                                    title="刷新全部数据"
                                    aria-label="刷新全部数据"
                                    disabled={data.loading}
                                    onClick={() => void refresh(true)}
                                >
                                    <HudIcon name="refresh" size={14}/>
                                </button>
                            </div>
                        </div>

                        {visibleAlerts.length > 0 && <div className="ef-alerts-stack">
                            {visibleAlerts.map(alert => <div key={alert.id}
                                                             className={`ef-alert-tag${alert.severity === 'red' ? ' is-red' : ''}`}>
                                <span className="ef-alert-hazard" aria-hidden="true"/>
                                <button type="button" className="ef-alert-body"
                                        onClick={() => setActiveModule(alert.target)}>
                                    <HudIcon name="warn" size={13} className="ef-alert-warn-icon"/>
                                    <span className="ef-alert-text">{alert.label}</span>
                                    <span className="ef-alert-val tabular">{alert.value}</span>
                                </button>
                                <button
                                    type="button"
                                    className="ef-alert-dismiss"
                                    aria-label="忽略提示"
                                    onClick={() => setDismissedAlerts(prev => [...prev, alert.id])}
                                >
                                    <HudIcon name="x" size={11}/>
                                </button>
                            </div>)}
                        </div>}
                    </div>

                    <button
                        type="button"
                        className="ef-gauge-btn"
                        onClick={() => updateSettings({gaugeMode: gaugeInfo.next})}
                        title="切换顶部状态指示"
                    >
                        <GameMaskIcon src="./assets/icons/Sanity_icon.png" size={24} className="ef-gauge-icon"/>
                        <span className="ef-gauge-meta">
                            <span className="ef-gauge-label">{gaugeInfo.label}</span>
                            <span className="ef-gauge-val tabular">{gaugeInfo.value}</span>
                        </span>
                    </button>
                </div>

                <ClockPanel
                    styleMode={settings.clockStyle}
                    onStyleChange={clockStyle => updateSettings({clockStyle})}
                    leftStatus={leftClockStatus}
                    leftActive={Boolean(nextOccurrence)}
                    rightStatus={rightClockStatus}
                    rightAlert={unreadCount > 0}
                />

                <NavigationPlates
                    leftItems={leftItems}
                    rightItems={rightItems}
                    bottomLeft={bottomLeft}
                    bottomRight={bottomRight}
                    active={activeModule}
                    onSelect={setActiveModule}
                />

                <main key={activeModule} className="ef-center-box">
                    {activeModule === 'overview' && <OverviewModule
                        data={data}
                        todayAgenda={todayAgenda}
                        nextOccurrence={nextOccurrence}
                        unreadCount={unreadCount}
                        pendingTodosCount={pendingTodos.length}
                        onSelect={setActiveModule}
                        onRefresh={() => void refresh(true)}
                    />}
                    {activeModule === 'timetable' && <TimetableModule
                        client={client}
                        data={data}
                        weekNumber={weekNumber}
                        onRefresh={() => void refresh(true)}
                        onToast={showToast}
                    />}
                    {activeModule === 'calendar' && <CalendarModule
                        client={client}
                        data={data}
                        onRefresh={() => void refresh(false)}
                        onToast={showToast}
                    />}
                    {activeModule === 'todos' && <TodosModule
                        client={client}
                        data={data}
                        onRefresh={() => void refresh(false)}
                        onToast={showToast}
                    />}
                    {activeModule === 'notices' && <NoticesModule
                        client={client}
                        data={data}
                        onRefresh={() => void refresh(true)}
                        onToast={showToast}
                    />}
                    {activeModule === 'daily' && <DailyModule
                        client={client}
                        data={data}
                        onRefresh={() => void refresh(false)}
                        onToast={showToast}
                    />}
                    {activeModule === 'mail' && <MailModule
                        client={client}
                        data={data}
                        onRefresh={() => void refresh(true)}
                    />}
                    {activeModule === 'weather' && <WeatherModule
                        data={data}
                        onRefresh={() => void refresh(true)}
                    />}
                    {activeModule === 'card' && <CardModule
                        client={client}
                        data={data}
                        onRefresh={() => void refresh(true)}
                        onToast={showToast}
                    />}
                    {activeModule === 'library' && <LibraryModule
                        data={data}
                        onRefresh={() => void refresh(true)}
                    />}
                    {activeModule === 'monitor' && <MonitorModule
                        data={data}
                        onRefresh={() => void refresh(true)}
                    />}
                    {activeModule === 'display' && <DisplayModule
                        client={client}
                        widgetState={widgetState}
                        settings={settings}
                        onUpdateSettings={updateSettings}
                        onToast={showToast}
                    />}
                    {activeModule === 'actions' && <ActionsModule
                        client={client}
                        onToast={showToast}
                    />}
                    {activeModule === 'profile' && <ProfileModule
                        client={client}
                        data={data}
                        weekNumber={weekNumber}
                        onRefresh={() => void refresh(false)}
                        onToast={showToast}
                    />}
                </main>

                <IdentityCard
                    name={data.account?.username ?? 'ENDMINISTRATOR'}
                    uid={data.account?.username ?? 'FDU-OFFLINE'}
                    weekLabel={`W${String(Math.max(1, weekNumber)).padStart(2, '0')}`}
                    statusBadge={data.account?.status === 'signed-in' ? 'AUTH' : 'GUEST'}
                    progress={idProgress}
                    onOpenProfile={() => setActiveModule('profile')}
                    onPowerClick={() => setConfirmHide(true)}
                />

                <div className="ef-wordmark" aria-hidden="true">
                    <div className="ef-wordmark-crop"/>
                </div>
            </div>
        </div>

        {confirmHide && <HudConfirmBar
            title="隐藏终末地 HUD 桌面组件"
            detail="隐藏后可随时从系统托盘或战术浮标重新唤出。"
            confirmLabel="隐藏组件"
            danger
            onCancel={() => setConfirmHide(false)}
            onConfirm={() => {
                setConfirmHide(false)
                void client.widgets.hide('hud').catch(() => undefined)
            }}
        />}

        {toast && <HudToast title={toast.title} detail={toast.detail}/>}
    </div>
}
