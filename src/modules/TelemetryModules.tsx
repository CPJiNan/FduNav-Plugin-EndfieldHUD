import type {PluginClient, WidgetState} from '@host/plugin-sdk'
import type {PluginRoute} from '@host/shared/plugins'
import {type FduNavData, type HudSettings, presetAccentHexes} from '../types'
import {
    HudButton,
    HudCard,
    HudCells,
    HudChip,
    HudEmptyState,
    HudModuleHeader,
    HudRowPlate,
    HudStatPlate,
    HudToggle
} from '../components/HudPrimitives'

export function CardModule({
                               client,
                               data,
                               onRefresh,
                               onToast
                           }: {
    client: PluginClient
    data: FduNavData
    onRefresh: () => void
    onToast: (title: string, detail: string) => void
}) {
    const raw = Number.parseFloat(data.card?.balance ?? '0')
    const valid = Number.isFinite(raw) && data.card !== null
    const ratio = valid ? Math.min(1, raw / 300) : 0
    const tone = !valid ? 'accent' : raw < 20 ? 'red' : raw < 50 ? 'orange' : 'green'

    return <>
        <HudModuleHeader
            crumb="CAMPUS CARD"
            code="CRD-00"
            title="校园卡"
            subtitle="BALANCE TELEMETRY"
            counter={valid ? `¥${data.card!.balance}` : 'N/A'}
            actions={<>
                <HudButton variant="secondary" size="sm" icon="refresh" onClick={onRefresh}>刷新</HudButton>
                <HudButton variant="primary" size="sm" icon="ext" onClick={() => {
                    void client.call('campusCard.openRecords').then(res => {
                        if (!res.ok) onToast('ERROR', res.error)
                    })
                }}>流水</HudButton>
            </>}
        />

        <div className="ef-scroll-body">
            {!valid ? <HudEmptyState
                title="CARD OFFLINE"
                detail={data.errors.card ?? '请登录后刷新复旦一卡通余额'}
                action={<HudButton variant="primary" size="sm" icon="refresh" onClick={onRefresh}>重试</HudButton>}
            /> : <>
                <HudCard accentNotch>
                    <div className="ef-row-main" style={{marginBottom: 8}}>
                        <div className="ef-big-numeral-row">
                            <span className="ef-big-unit">¥</span>
                            <span className="ef-big-numeral tabular">{data.card!.balance}</span>
                        </div>
                        <HudChip tone={tone === 'green' ? 'green' : tone === 'red' ? 'red' : 'orange'}>
                            {raw < 20 ? 'LOW BALANCE' : raw < 50 ? 'CAUTION' : 'NOMINAL'}
                        </HudChip>
                    </div>
                    <HudCells ratio={ratio} tone={tone}/>
                </HudCard>

                <div className="ef-stats-grid cols-2">
                    <HudStatPlate label="更新时间" value={data.card!.updatedAt.slice(11, 19) || '--'}/>
                    <HudStatPlate label="参考刻度" value="300" unit="CNY"/>
                </div>
            </>}
        </div>
    </>
}

export function LibraryModule({
                                  data,
                                  onRefresh
                              }: {
    data: FduNavData
    onRefresh: () => void
}) {
    const items = data.library?.items ?? []
    const total = items.reduce((sum, item) => sum + (item.count ?? 0), 0)
    const maxCount = Math.max(200, ...items.map(item => item.count ?? 0))

    return <>
        <HudModuleHeader
            crumb="LIBRARY"
            code="LIB-00"
            title="图书馆"
            subtitle="LIVE OCCUPANCY"
            counter={`${total} 人`}
            actions={<HudButton variant="secondary" size="sm" icon="refresh" onClick={onRefresh}>刷新</HudButton>}
        />

        <div className="ef-scroll-body">
            {items.length === 0 ? <HudEmptyState title="NO DATA" detail="暂无复旦各馆实时入馆人数数据"/> : <>
                <HudCard accentNotch>
                    <div className="ef-row-main">
                        <div className="ef-big-numeral-row">
                            <span className="ef-big-numeral tabular">{total}</span>
                            <span className="ef-big-unit">IN-HALL</span>
                        </div>
                        <HudChip tone="cyan">{items.length} 馆区</HudChip>
                    </div>
                </HudCard>

                {items.map(item => {
                    const count = item.count ?? 0
                    const ratio = Math.min(1, count / maxCount)
                    const tone = ratio > 0.8 ? 'red' : ratio > 0.55 ? 'orange' : 'green'
                    return <HudCard key={item.id}>
                        <div className="ef-row-main" style={{marginBottom: 5}}>
                            <span style={{fontSize: 12, fontWeight: 700, color: 'var(--ef-title)'}}>{item.name}</span>
                            <span className="ef-code tabular">{item.count === null ? '--' : `${count} 人`}</span>
                        </div>
                        <HudCells ratio={ratio} compact tone={tone}/>
                    </HudCard>
                })}
            </>}
        </div>
    </>
}

export function MonitorModule({
                                  data,
                                  onRefresh
                              }: {
    data: FduNavData
    onRefresh: () => void
}) {
    const enabledSources = data.sources.filter(item => item.enabled).length
    const activeQueue = data.summaryQueue.filter(item => item.status === 'queued' || item.status === 'reading' || item.status === 'generating').length

    return <>
        <HudModuleHeader
            crumb="MONITOR"
            code="MON-08"
            title="终端日志"
            subtitle="BOOT & SYNC TELEMETRY"
            counter={activeQueue > 0 ? `${activeQueue} BUSY` : 'READY'}
            actions={<HudButton variant="secondary" size="sm" icon="refresh" onClick={onRefresh}>刷新</HudButton>}
        />

        <div className="ef-scroll-body">
            <div className="ef-boot-log">
                <div className="ef-boot-head">
                    <span className="ef-tristrip" aria-hidden="true"/>
                    <span className="ef-boot-title">BOOT LOG // FDUNAV</span>
                    <span className="ef-boot-ver tabular">v{data.appInfo?.version ?? '1.0.0'}</span>
                </div>
                <div className="ef-boot-line">
                    <span className="ef-boot-key">&gt; ACCOUNT</span>
                    <span className="ef-boot-dots"/>
                    <span className="ef-boot-val tabular">{data.account?.status.toUpperCase() ?? 'UNKNOWN'}</span>
                </div>
                <div className="ef-boot-line">
                    <span className="ef-boot-key">&gt; SOURCES</span>
                    <span className="ef-boot-dots"/>
                    <span className="ef-boot-val tabular">{enabledSources} / {data.sources.length} ONLINE</span>
                </div>
                <div className="ef-boot-line">
                    <span className="ef-boot-key">&gt; SUMMARY QUEUE</span>
                    <span className="ef-boot-dots"/>
                    <span className="ef-boot-val tabular">{activeQueue} ACTIVE / {data.summaryQueue.length} TOTAL</span>
                </div>
                <div className="ef-boot-line">
                    <span className="ef-boot-key">&gt; LAST SYNC</span>
                    <span className="ef-boot-dots"/>
                    <span className="ef-boot-val tabular">{data.lastSync ?? '--:--:--'}</span>
                </div>
                <div className="ef-boot-line">
                    <span className="ef-boot-key">&gt; STATUS</span>
                    <span className="ef-boot-dots"/>
                    <span className="ef-boot-val">NOMINAL <span className="ef-boot-cursor"/></span>
                </div>
            </div>

            {data.summaryQueue.slice(0, 6).map(task => <HudRowPlate
                key={task.id}
                tag={task.status.toUpperCase()}
                title={task.title}
                sublabel={task.error || task.url}
                compact
            />)}
        </div>
    </>
}

export function DisplayModule({
                                  client,
                                  widgetState,
                                  settings,
                                  onUpdateSettings,
                                  onToast
                              }: {
    client: PluginClient
    widgetState: WidgetState | undefined
    settings: HudSettings
    onUpdateSettings: (patch: Partial<HudSettings>) => void
    onToast: (title: string, detail: string) => void
}) {
    const pinned = Boolean(widgetState?.alwaysOnTop)

    return <>
        <HudModuleHeader
            crumb="DISPLAY"
            code="DSP-01"
            title="外观设置"
            subtitle="HUD APPEARANCE"
            counter={settings.theme.toUpperCase()}
        />

        <div className="ef-scroll-body">
            <HudRowPlate
                tag="THEME"
                title="明暗主题切换"
                sublabel={settings.theme === 'dark' ? '当前：终末地深色战术主题' : '当前：终末地浅色实验主题'}
                right={<HudToggle
                    checked={settings.theme === 'light'}
                    label="切换浅色主题"
                    onChange={light => onUpdateSettings({theme: light ? 'light' : 'dark'})}
                />}
                compact
            />

            <HudRowPlate
                tag="ACCENT"
                title="强调色方案"
                sublabel={settings.accentHex}
                right={<div className="ef-swatch-row">
                    {presetAccentHexes.map(item => <button
                        key={item.hex}
                        type="button"
                        className={`ef-swatch${settings.accentHex.toUpperCase() === item.hex ? ' is-selected' : ''}`}
                        style={{backgroundColor: item.hex}}
                        title={item.name}
                        aria-label={item.name}
                        onClick={() => onUpdateSettings({accentHex: item.hex})}
                    />)}
                </div>}
                compact
            />

            <HudRowPlate
                tag="3D PARALLAX"
                title="3D 视差倾斜"
                sublabel="跟随指针实时倾斜表盘视角"
                right={<HudToggle
                    checked={settings.parallax}
                    label="3D 视差倾斜"
                    onChange={parallax => onUpdateSettings({parallax})}
                />}
                compact
            />

            <HudRowPlate
                tag="WATCH MOTION"
                title="机械表盘巡航动效"
                sublabel="表环往复旋转与扫描光束"
                right={<HudToggle
                    checked={settings.ambientMotion}
                    label="机械表盘巡航动效"
                    onChange={ambientMotion => onUpdateSettings({ambientMotion})}
                />}
                compact
            />

            <HudRowPlate
                tag="WINDOW"
                title="窗口置顶"
                sublabel={pinned ? '桌面组件保持在最顶层' : '常规桌面层级'}
                right={<HudToggle
                    checked={pinned}
                    label="窗口置顶"
                    onChange={enabled => {
                        void client.widgets.setAlwaysOnTop('hud', enabled).then(() => {
                            onToast('WINDOW', enabled ? '已置顶显示' : '已取消置顶')
                        }).catch(() => undefined)
                    }}
                />}
                compact
            />

            <HudRowPlate
                tag="PASSTHROUGH"
                title="透明区鼠标穿透"
                sublabel="点击表盘外透明区域穿透到桌面"
                right={<HudToggle
                    checked={settings.passthrough}
                    label="透明区鼠标穿透"
                    onChange={passthrough => onUpdateSettings({passthrough})}
                />}
                compact
            />

        </div>
    </>
}

const navTargets: readonly { route: PluginRoute; title: string; sub: string; code: string }[] = [
    {route: 'page.dashboard', title: 'FduNav 仪表盘', sub: '打开主窗口仪表盘视图', code: 'DASH'},
    {route: 'page.notices', title: '校园通知中心', sub: '查看全部通知与 AI 摘要队列', code: 'NTC'},
    {route: 'page.calendar', title: '完整课表与日历', sub: '周/月视图与考试同步', code: 'CAL'},
    {route: 'page.todos', title: '待办与 eLearning', sub: '管理复旦课程作业清单', code: 'TODO'},
    {route: 'page.chat', title: 'FduNav AI 助手', sub: '打开主窗口智能对话', code: 'CHAT'},
    {route: 'page.mail', title: '复旦邮箱', sub: '收发与检索校园邮件', code: 'MAIL'},
    {route: 'page.daily', title: '每日简报', sub: '查看与确认每日提取日程', code: 'DLY'},
    {route: 'settings.plugins', title: '插件管理', sub: '打开宿主插件管理面板', code: 'EXT'}
]

export function ActionsModule({
                                  client,
                                  onToast
                              }: {
    client: PluginClient
    onToast: (title: string, detail: string) => void
}) {
    const centerWidget = async () => {
        try {
            const area = await client.widgets.getWorkArea()
            const width = Math.min(1000, area.width)
            const height = Math.min(640, area.height)
            await client.widgets.setBounds('hud', {
                x: area.x + Math.round((area.width - width) / 2),
                y: area.y + Math.round((area.height - height) / 2),
                width,
                height
            })
            onToast('ALIGNED', 'HUD 已居中对齐屏幕')
        } catch {
            onToast('ERROR', '无法调整窗口位置')
        }
    }

    return <>
        <HudModuleHeader
            crumb="ACTIONS"
            code="ACT-02"
            title="快捷操作"
            subtitle="FDUNAV LINK & WIDGETS"
            counter={`${String(navTargets.length).padStart(2, '0')} 项`}
        />

        <div className="ef-scroll-body">
            <div className="ef-stats-grid cols-2">
                <HudButton variant="primary" icon="apps" onClick={() => {
                    void client.widgets.open('dock').then(() => onToast('DOCK OPENED', '战术浮标小组件已打开')).catch(() => undefined)
                }}>打开浮标组件</HudButton>
                <HudButton variant="secondary" icon="grid" onClick={() => void centerWidget()}>居中复位</HudButton>
            </div>

            {navTargets.map(item => <HudRowPlate
                key={item.route}
                tag={item.code}
                title={item.title}
                sublabel={item.sub}
                right={<HudChip tone="outline">OPEN</HudChip>}
                onClick={() => {
                    void client.navigate(item.route).catch(() => onToast('ERROR', '无法跳转主窗口'))
                }}
                compact
            />)}
        </div>
    </>
}

export function ProfileModule({
                                  client,
                                  data,
                                  weekNumber,
                                  onRefresh,
                                  onToast
                              }: {
    client: PluginClient
    data: FduNavData
    weekNumber: number
    onRefresh: () => void
    onToast: (title: string, detail: string) => void
}) {
    const account = data.account

    return <>
        <HudModuleHeader
            crumb="PROFILE"
            code="SYS-03"
            title="身份档案"
            subtitle="OPERATOR & SYSTEM"
            counter={account?.status === 'signed-in' ? 'ONLINE' : 'GUEST'}
            actions={<HudButton variant="secondary" size="sm" icon="refresh" onClick={() => {
                void client.call('accounts.verify').then(res => {
                    if (res.ok) {
                        onToast('VERIFIED', res.data.username ?? '状态已验证')
                        onRefresh()
                    } else {
                        onToast('ERROR', res.error)
                    }
                })
            }}>校验</HudButton>}
        />

        <div className="ef-scroll-body">
            <HudCard accentNotch>
                <div className="ef-row-main">
                    <div>
                        <div style={{fontSize: 16, fontWeight: 700, color: 'var(--ef-title)'}}>
                            {account?.username ?? '未登录复旦账号'}
                        </div>
                        <div style={{marginTop: 3, fontSize: 11, color: 'var(--ef-text-secondary)'}}>
                            {account?.message || '复旦大学 UIS 统一身份认证'}
                        </div>
                    </div>
                    <HudChip tone={account?.status === 'signed-in' ? 'green' : 'orange'}>
                        {account?.status ?? 'signed-out'}
                    </HudChip>
                </div>
            </HudCard>

            <div className="ef-stats-grid">
                <HudStatPlate label="当前周次" value={`W${String(Math.max(1, weekNumber)).padStart(2, '0')}`} accent/>
                <HudStatPlate label="宿主版本" value={data.appInfo?.version ?? '1.0.0'}/>
                <HudStatPlate label="消息来源" value={String(data.sources.length).padStart(2, '0')}/>
            </div>

            <HudRowPlate
                tag="UIS ACCOUNT"
                title="账号登录与偏好设置"
                sublabel={account?.lastLogin ? `最近登录：${account.lastLogin.slice(0, 16)}` : '前往 FduNav 主窗口登录或切换账号'}
                right={<HudButton variant="primary" size="sm" icon="ext" onClick={() => {
                    void client.navigate('settings.account').catch(() => undefined)
                }}>管理</HudButton>}
                compact
            />

            <HudRowPlate
                tag="ENDFIELD HUD"
                title="终末地 HUD 桌面组件"
                sublabel="FduNav Transparent Desktop Widget · v1.0.0"
                right={<HudChip tone="yellow">WIDGET</HudChip>}
                compact
            />
        </div>
    </>
}
