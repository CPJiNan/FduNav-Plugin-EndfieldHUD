import {type CalendarOccurrence, timeLabel} from '@host/shared/calendar'
import type {FduNavData, HudModuleId} from '../types'
import {
    HudButton,
    HudCard,
    HudCells,
    HudChip,
    HudModuleHeader,
    HudRowPlate,
    HudStatPlate
} from '../components/HudPrimitives'

export function OverviewModule({
                                   data,
                                   todayAgenda,
                                   nextOccurrence,
                                   unreadCount,
                                   pendingTodosCount,
                                   onSelect,
                                   onRefresh
                               }: {
    data: FduNavData
    todayAgenda: CalendarOccurrence[]
    nextOccurrence: CalendarOccurrence | null
    unreadCount: number
    pendingTodosCount: number
    onSelect: (id: HudModuleId) => void
    onRefresh: () => void
}) {
    const doneTodos = data.todos.filter(item => item.completed).length
    const totalTodos = data.todos.length
    const todoRatio = totalTodos > 0 ? doneTodos / totalTodos : 0
    const campusWeather = data.weather?.campuses[0]
    const todayWeather = campusWeather?.days[0]
    const mailUnread = data.mail?.items.filter(item => !item.read).length ?? 0

    return <>
        <HudModuleHeader
            crumb="OVERVIEW"
            code="OVR-00"
            title="总览"
            subtitle="MISSION BRIEF"
            counter={data.lastSync ?? 'SYNC'}
            actions={<HudButton variant="secondary" size="sm" icon="refresh" onClick={onRefresh}
                                disabled={data.loading}>刷新</HudButton>}
        />

        <div className="ef-scroll-body">
            <div className="ef-stats-grid">
                <HudStatPlate
                    label="今日日程"
                    value={String(todayAgenda.length).padStart(2, '0')}
                    unit="项"
                    accent
                    onClick={() => onSelect('timetable')}
                />
                <HudStatPlate
                    label="待办事项"
                    value={String(pendingTodosCount).padStart(2, '0')}
                    unit="待办"
                    onClick={() => onSelect('todos')}
                />
                <HudStatPlate
                    label="未读通知"
                    value={String(unreadCount).padStart(2, '0')}
                    unit="条"
                    accent={unreadCount > 0}
                    onClick={() => onSelect('notices')}
                />
            </div>

            {nextOccurrence ? <HudRowPlate
                tag="NEXT AGENDA"
                title={nextOccurrence.title}
                sublabel={`${nextOccurrence.allDay ? '全天' : `${timeLabel(nextOccurrence.startMinute)} - ${timeLabel(nextOccurrence.endMinute)}`}${nextOccurrence.location ? ` · ${nextOccurrence.location}` : ''}`}
                right={<HudChip tone="yellow">{nextOccurrence.course ? '课程' : '日程'}</HudChip>}
                onClick={() => onSelect('timetable')}
                active
            /> : <HudRowPlate
                tag="NEXT AGENDA"
                title="今日课程与日程已全部结束"
                sublabel="点击查看完整周课表与日历排期"
                right={<HudChip tone="green">CLEAR</HudChip>}
                onClick={() => onSelect('calendar')}
            />}

            <HudCard accentNotch onClick={() => onSelect('todos')}>
                <div className="ef-row-main" style={{marginBottom: 6}}>
                    <span className="ef-stat-label" style={{marginTop: 0}}>任务完成度</span>
                    <span className="ef-code tabular">{doneTodos} / {totalTodos}</span>
                </div>
                <HudCells ratio={todoRatio} compact tone={todoRatio >= 1 ? 'green' : 'accent'}/>
            </HudCard>

            <div className="ef-stats-grid cols-2">
                <HudCard onClick={() => onSelect('weather')}>
                    <div className="ef-stat-label" style={{marginTop: 0}}>{campusWeather?.name ?? '复旦校区天气'}</div>
                    <div className="ef-stat-value-row" style={{marginTop: 4}}>
                        <span className="ef-stat-value tabular">
                            {todayWeather ? `${todayWeather.low}°~${todayWeather.high}°` : '--'}
                        </span>
                        <span className="ef-stat-unit">{todayWeather?.condition ?? '未同步'}</span>
                    </div>
                </HudCard>
                <HudCard onClick={() => onSelect('card')}>
                    <div className="ef-stat-label" style={{marginTop: 0}}>校园卡 · 邮箱</div>
                    <div className="ef-stat-value-row" style={{marginTop: 4}}>
                        <span className="ef-stat-value tabular">{data.card ? `¥${data.card.balance}` : '--'}</span>
                        <span className="ef-stat-unit tabular">{mailUnread} 未读邮件</span>
                    </div>
                </HudCard>
            </div>
        </div>
    </>
}
