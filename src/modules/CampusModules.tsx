import {useMemo, useState} from 'react'
import type {PluginClient} from '@host/plugin-sdk'
import type {MailItem, MailMessage} from '@host/shared/mail'
import type {Notice, NoticeDetail} from '@host/shared/notices'
import type {FduNavData} from '../types'
import {HudIcon} from '../components/HudIcon'
import {
    HudButton,
    HudCard,
    HudChip,
    HudEmptyState,
    HudModuleHeader,
    HudRowPlate,
    HudStatPlate,
    HudTabs
} from '../components/HudPrimitives'

export function NoticesModule({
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
    const [tab, setTab] = useState<'all' | 'unread' | 'related'>('all')
    const [selected, setSelected] = useState<Notice | null>(null)
    const [detail, setDetail] = useState<NoticeDetail | null>(null)
    const [loadingDetail, setLoadingDetail] = useState(false)

    const items = useMemo(() => {
        const list = data.notices?.items ?? []
        if (tab === 'unread') return list.filter(item => !item.read)
        if (tab === 'related') return list.filter(item => item.relevance === 'related' || item.relevance === 'maybe')
        return list
    }, [data.notices, tab])

    const openNotice = async (notice: Notice) => {
        setSelected(notice)
        setDetail(null)
        setLoadingDetail(true)
        const ref = {sourceId: notice.sourceId, url: notice.url}
        const [res] = await Promise.all([
            client.call('notices.detail', ref),
            notice.read ? Promise.resolve() : client.call('notices.markRead', ref)
        ])
        setLoadingDetail(false)
        if (res.ok) setDetail(res.data)
        if (!notice.read) onRefresh()
    }

    if (selected) {
        return <>
            <HudModuleHeader
                crumb="NOTICES / DETAIL"
                code="NTC-04"
                title="通知正文"
                subtitle={selected.sourceName}
                counter={selected.published || 'LIVE'}
                onBack={() => setSelected(null)}
                actions={<HudButton variant="primary" size="sm" icon="ext" onClick={() => {
                    void client.call('notices.openSource', {sourceId: selected.sourceId, url: selected.url})
                }}>原文</HudButton>}
            />
            <div className="ef-scroll-body">
                <HudCard accentNotch>
                    <div style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: 'var(--ef-title)',
                        lineHeight: 1.35
                    }}>{selected.title}</div>
                </HudCard>
                <div className="ef-detail-box">
                    {loadingDetail ? '正在加载正文…' : (detail?.content || '暂无可显示正文，请点击右上角打开原文。')}
                </div>
            </div>
        </>
    }

    return <>
        <HudModuleHeader
            crumb="NOTICES"
            code="NTC-04"
            title="校园通知"
            subtitle="BULLETIN FEED"
            counter={`${String(items.length).padStart(2, '0')} 条`}
            actions={<HudButton variant="secondary" size="sm" icon="refresh" onClick={onRefresh}>刷新</HudButton>}
        />

        <HudTabs
            items={[
                {id: 'all', label: '全部'},
                {id: 'unread', label: '未读', dot: data.unreadNotices},
                {id: 'related', label: '相关'}
            ]}
            value={tab}
            onChange={setTab}
        />

        <div className="ef-scroll-body" style={{marginTop: 7}}>
            {items.length === 0 ? <HudEmptyState
                title="NO NOTICES"
                detail="暂无匹配的校园通知记录"
                action={<HudButton variant="primary" size="sm" icon="ext" onClick={() => {
                    void client.navigate('page.notices').catch(() => onToast('FDUNAV', '无法打开通知页'))
                }}>打开通知中心</HudButton>}
            /> : items.slice(0, 30).map(notice => <HudRowPlate
                key={`${notice.sourceId}:${notice.url}`}
                tag={notice.sourceName.slice(0, 12)}
                title={notice.title}
                sublabel={notice.published || '近期发布'}
                active={!notice.read}
                right={<>
                    {!notice.read && <HudChip tone="yellow">NEW</HudChip>}
                    {notice.relevance === 'related' && <HudChip tone="cyan">相关</HudChip>}
                </>}
                onClick={() => void openNotice(notice)}
                compact
            />)}
        </div>
    </>
}

export function DailyModule({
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
    const report = data.daily?.report
    const progress = data.daily?.progress ?? ''

    return <>
        <HudModuleHeader
            crumb="DAILY REPORT"
            code="DLY-05"
            title="每日简报"
            subtitle={report?.date ?? 'BRIEFING'}
            counter={report ? `${String(report.items.length).padStart(2, '0')} 项` : 'IDLE'}
            actions={<HudButton variant="primary" size="sm" icon="refresh" onClick={() => {
                void client.call('dailyReport.generate').then(res => {
                    if (res.ok) {
                        onToast('DAILY REPORT', '已触发简报生成')
                        onRefresh()
                    } else {
                        onToast('ERROR', res.error)
                    }
                })
            }}>生成</HudButton>}
        />

        <div className="ef-scroll-body">
            {progress && <HudCard accentNotch>
                <div className="ef-row-main">
                    <span className="ef-code">GENERATING</span>
                    <span style={{fontSize: 11, color: 'var(--ef-title)'}}>{progress}</span>
                </div>
            </HudCard>}

            {!report ? <HudEmptyState
                title="NO REPORT"
                detail="今日暂未生成校园简报，点击右上角立即生成"
                action={<HudButton variant="secondary" size="sm" icon="ext" onClick={() => {
                    void client.navigate('page.daily').catch(() => undefined)
                }}>打开日报页</HudButton>}
            /> : <>
                {report.overview && <HudCard accentNotch>
                    <div className="ef-stat-label" style={{marginTop: 0, marginBottom: 4}}>OVERVIEW</div>
                    <div style={{fontSize: 11.5, lineHeight: 1.5, color: 'var(--ef-title)'}}>{report.overview}</div>
                </HudCard>}

                {report.items.map(item => <HudRowPlate
                    key={item.id}
                    tag={item.kind.toUpperCase()}
                    title={item.title}
                    sublabel={[item.date, item.time, item.place].filter(Boolean).join(' · ') || '简报提取事项'}
                    right={<HudChip tone={item.kind === 'todo' ? 'orange' : item.kind === 'event' ? 'cyan' : 'outline'}>
                        {item.kind === 'todo' ? '待办' : item.kind === 'event' ? '日程' : '资讯'}
                    </HudChip>}
                    onClick={() => {
                        void client.navigate('page.daily').catch(() => undefined)
                    }}
                    compact
                />)}
            </>}
        </div>
    </>
}

export function MailModule({
                               client,
                               data,
                               onRefresh
                           }: {
    client: PluginClient
    data: FduNavData
    onRefresh: () => void
}) {
    const [selected, setSelected] = useState<MailItem | null>(null)
    const [message, setMessage] = useState<MailMessage | null>(null)
    const [loadingMsg, setLoadingMsg] = useState(false)

    const items = data.mail?.items ?? []

    const openMail = async (item: MailItem) => {
        setSelected(item)
        setMessage(null)
        setLoadingMsg(true)
        const res = await client.call('mail.message', {id: item.id, markRead: true})
        setLoadingMsg(false)
        if (res.ok) setMessage(res.data)
        if (!item.read) onRefresh()
    }

    if (selected) {
        return <>
            <HudModuleHeader
                crumb="MAIL / MESSAGE"
                code="MAL-06"
                title="邮件正文"
                subtitle={selected.from}
                counter={selected.receivedAt ? selected.receivedAt.slice(0, 10) : 'MAIL'}
                onBack={() => setSelected(null)}
                actions={<HudButton variant="secondary" size="sm" icon="ext" onClick={() => {
                    void client.navigate('page.mail').catch(() => undefined)
                }}>邮箱</HudButton>}
            />
            <div className="ef-scroll-body">
                <HudCard accentNotch>
                    <div style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: 'var(--ef-title)'
                    }}>{selected.subject || '无主题'}</div>
                </HudCard>
                <div className="ef-detail-box">
                    {loadingMsg ? '正在读取邮件内容…' : (message?.body || '暂无纯文本内容。')}
                </div>
            </div>
        </>
    }

    return <>
        <HudModuleHeader
            crumb="MAILBOX"
            code="MAL-06"
            title="校园邮箱"
            subtitle={data.mail?.configured ? 'IMAP CONNECTED' : 'UNCONFIGURED'}
            counter={`${String(items.length).padStart(2, '0')} 封`}
            actions={<HudButton variant="secondary" size="sm" icon="refresh" onClick={onRefresh}>刷新</HudButton>}
        />

        <div className="ef-scroll-body">
            {items.length === 0 ? <HudEmptyState
                title={data.mail?.configured ? 'INBOX EMPTY' : 'NO MAILBOX'}
                detail={data.mail?.configured ? '收件箱暂无最新邮件' : '请先在 FduNav 邮箱设置中配置复旦邮箱'}
                action={<HudButton variant="primary" size="sm" icon="ext" onClick={() => {
                    void client.navigate(data.mail?.configured ? 'page.mail' : 'settings.mail').catch(() => undefined)
                }}>前往邮箱</HudButton>}
            /> : items.slice(0, 20).map(item => <HudRowPlate
                key={item.id}
                tag={item.from.slice(0, 14)}
                title={item.subject || '无主题'}
                sublabel={`${item.receivedAt ? item.receivedAt.slice(0, 16) : '近期'} · ${item.fromAddress || item.accountAddress}`}
                active={!item.read}
                right={<>
                    {!item.read && <HudChip tone="yellow">UNREAD</HudChip>}
                    {item.hasAttachments && <HudIcon name="file" size={13} style={{color: 'var(--ef-row-ink)'}}/>}
                </>}
                onClick={() => void openMail(item)}
                compact
            />)}
        </div>
    </>
}

export function WeatherModule({
                                  data,
                                  onRefresh
                              }: {
    data: FduNavData
    onRefresh: () => void
}) {
    const campuses = data.weather?.campuses ?? []
    const [campusIndex, setCampusIndex] = useState(0)
    const activeCampus = campuses[campusIndex] ?? campuses[0]
    const today = activeCampus?.days[0]

    return <>
        <HudModuleHeader
            crumb="WEATHER"
            code="WTH-07"
            title="校区天气"
            subtitle={activeCampus?.name ?? 'FUDAN'}
            counter={today ? `${today.high}°C` : '--'}
            actions={<HudButton variant="secondary" size="sm" icon="refresh" onClick={onRefresh}>刷新</HudButton>}
        />

        {campuses.length > 0 && <HudTabs
            items={campuses.map((campus, index) => ({
                id: String(index),
                label: campus.name.replace('校区', '')
            }))}
            value={String(campusIndex)}
            onChange={id => setCampusIndex(Number(id))}
        />}

        <div className="ef-scroll-body" style={{marginTop: 7}}>
            {!today ? <HudEmptyState title="NO FORECAST" detail="暂未获取到复旦校区天气预报"/> : <>
                <HudCard accentNotch>
                    <div className="ef-row-main">
                        <div className="ef-big-numeral-row">
                            <span className="ef-big-numeral tabular">{today.high}</span>
                            <span className="ef-big-unit tabular">°C / {today.low}°</span>
                        </div>
                        <div style={{textAlign: 'right'}}>
                            <HudChip tone="yellow">{today.condition}</HudChip>
                            <div style={{marginTop: 5, fontSize: 11, fontWeight: 700, color: 'var(--ef-title)'}}>
                                {today.windDirection} {today.windLevel}
                            </div>
                        </div>
                    </div>
                </HudCard>

                {today.warnings.length > 0 && <HudCard style={{borderColor: 'var(--ef-red)'}}>
                    <div className="ef-row-main">
                        <HudChip tone="red">WARNING</HudChip>
                        <span style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: 'var(--ef-title)'
                        }}>{today.warnings.join(' / ')}</span>
                    </div>
                </HudCard>}

                <div className="ef-stats-grid">
                    <HudStatPlate label="湿度" value={today.humidity || '--'}/>
                    <HudStatPlate label="风向" value={today.windDirection || '--'}/>
                    <HudStatPlate label="风力" value={today.windLevel || '--'}/>
                </div>

                {activeCampus.days.slice(1, 5).map((day, idx) => <HudRowPlate
                    key={`${day.period}-${idx}`}
                    tag={day.period}
                    title={day.condition}
                    sublabel={`${day.windDirection} ${day.windLevel} · 湿度 ${day.humidity}`}
                    right={<HudChip tone="outline">{day.low}° ~ {day.high}°</HudChip>}
                    compact
                />)}
            </>}
        </div>
    </>
}
