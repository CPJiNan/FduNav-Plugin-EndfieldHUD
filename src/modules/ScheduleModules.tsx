import {useMemo, useState} from 'react'
import type {PluginClient} from '@host/plugin-sdk'
import {
    calendarOccurrences,
    calendarWeekdays,
    localToday,
    monthDates,
    shiftCalendarDate,
    timeLabel
} from '@host/shared/calendar'
import {courseStartTimes} from '@host/shared/timetable'
import type {Todo} from '@host/shared/todos'
import type {FduNavData} from '../types'
import {HudIcon} from '../components/HudIcon'
import {
    HudButton,
    HudCard,
    HudChip,
    HudEmptyState,
    HudModuleHeader,
    HudRowPlate,
    HudTabs
} from '../components/HudPrimitives'

const weekdayNames = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']

export function TimetableModule({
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
    const todayIndex = ((new Date().getDay() + 6) % 7) + 1
    const [tab, setTab] = useState<'today' | 'week'>('today')
    const [selectedDay, setSelectedDay] = useState(todayIndex)

    const activeDay = tab === 'today' ? todayIndex : selectedDay
    const courses = useMemo(() => {
        const list = data.timetable?.courses ?? []
        return list
            .filter(course => course.weekday === activeDay && (course.weeks.length === 0 || course.weeks.includes(weekNumber)))
            .sort((a, b) => a.startUnit - b.startUnit)
    }, [data.timetable, activeDay, weekNumber])

    return <>
        <HudModuleHeader
            crumb="TIMETABLE"
            code="TIM-01"
            title="课表"
            subtitle={`WEEK ${String(Math.max(1, weekNumber)).padStart(2, '0')}`}
            counter={`${String(courses.length).padStart(2, '0')} 节`}
            actions={<HudButton variant="secondary" size="sm" icon="refresh" onClick={onRefresh}>同步</HudButton>}
        />

        <HudTabs
            items={[{id: 'today', label: '今日课程'}, {id: 'week', label: '按周浏览'}]}
            value={tab}
            onChange={setTab}
        />

        {tab === 'week' && <div className="ef-tabs" style={{marginTop: 5}}>
            {weekdayNames.map((label, index) => {
                const wd = index + 1
                return <button
                    key={wd}
                    type="button"
                    className={`ef-tab${selectedDay === wd ? ' is-active' : ''}`}
                    onClick={() => setSelectedDay(wd)}
                >
                    {label}
                </button>
            })}
        </div>}

        <div className="ef-scroll-body" style={{marginTop: 7}}>
            {courses.length === 0 ? <HudEmptyState
                title="NO CLASSES"
                detail={`${weekdayNames[activeDay - 1]}第 ${Math.max(1, weekNumber)} 周暂无排课`}
                action={<HudButton variant="primary" size="sm" icon="ext" onClick={() => {
                    void client.navigate('page.calendar').catch(() => undefined)
                }}>前往完整课表</HudButton>}
            /> : courses.map(course => {
                const start = courseStartTimes[course.startUnit - 1] ?? '08:00'
                const endStart = courseStartTimes[course.endUnit - 1] ?? start
                const [eh, em] = endStart.split(':').map(Number)
                const endMin = eh * 60 + em + 45
                const span = `${start}-${timeLabel(endMin)}`
                return <HudRowPlate
                    key={course.id}
                    tag={`第 ${course.startUnit}-${course.endUnit} 节`}
                    title={course.name}
                    sublabel={`${span} · ${course.room || '未指定教室'}${course.teachers.length ? ` · ${course.teachers.join('/')}` : ''}`}
                    right={<>
                        {course.lessonId && <button
                            type="button"
                            className="ef-icon-bare"
                            style={{color: 'var(--ef-row-ink)'}}
                            title="课程大纲"
                            aria-label="课程大纲"
                            onClick={event => {
                                event.stopPropagation()
                                void client.call('timetable.openSyllabus', course.id).then(() => onToast('SYLLABUS', course.name))
                            }}
                        >
                            <HudIcon name="ext" size={14}/>
                        </button>}
                        <HudChip tone="outline">{span.slice(0, 5)}</HudChip>
                    </>}
                    onClick={() => {
                        void client.call('timetable.openReplay', course.id).catch(() => undefined)
                    }}
                />
            })}
        </div>
    </>
}

export function CalendarModule({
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
    const today = localToday()
    const [cursor, setCursor] = useState(today)
    const [selectedDate, setSelectedDate] = useState(today)
    const [adding, setAdding] = useState(false)
    const [title, setTitle] = useState('')
    const [startTime, setStartTime] = useState('09:00')
    const [endTime, setEndTime] = useState('10:00')

    const days = useMemo(() => monthDates(cursor), [cursor])
    const monthOccs = useMemo(
        () => calendarOccurrences(data.timetable, data.events, days[0], days[days.length - 1]),
        [data.timetable, data.events, days]
    )
    const busyDates = useMemo(() => new Set(monthOccs.map(item => item.date)), [monthOccs])
    const dayItems = useMemo(
        () => monthOccs.filter(item => item.date === selectedDate),
        [monthOccs, selectedDate]
    )

    const createEvent = async () => {
        const clean = title.trim()
        if (!clean) return
        const res = await client.call('calendar.save', {
            title: clean,
            startDate: selectedDate,
            endDate: selectedDate,
            startTime,
            endTime,
            allDay: false,
            reminderMinutes: -1,
            location: '',
            notes: ''
        })
        if (res.ok) {
            setTitle('')
            setAdding(false)
            onToast('EVENT SAVED', clean)
            onRefresh()
        } else {
            onToast('ERROR', res.error)
        }
    }

    return <>
        <HudModuleHeader
            crumb="CALENDAR"
            code="CAL-02"
            title="日历"
            subtitle={cursor.slice(0, 7)}
            counter={`${String(dayItems.length).padStart(2, '0')} 项`}
            actions={<>
                <HudButton variant="secondary" size="sm" icon="plus" onClick={() => setAdding(v => !v)}>新建</HudButton>
                <HudButton variant="secondary" size="sm" icon="refresh" onClick={() => {
                    void client.call('calendar.syncExams').then(res => {
                        if (res.ok) {
                            onToast('EXAMS SYNCED', `共 ${res.data.total} 场考试`)
                            onRefresh()
                        } else {
                            onToast('SYNC FAILED', res.error)
                        }
                    })
                }}>考试</HudButton>
            </>}
        />

        {adding && <HudCard style={{marginBottom: 7}}>
            <div className="ef-input-row" style={{marginBottom: 5}}>
                <span className="ef-stat-label" style={{marginTop: 0}}>标题</span>
                <input
                    className="ef-input"
                    value={title}
                    onChange={event => setTitle(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === 'Enter') void createEvent()
                    }}
                    aria-label="日程标题"
                />
            </div>
            <div className="ef-input-row">
                <input className="ef-input tabular" type="time" value={startTime}
                       onChange={e => setStartTime(e.target.value)} aria-label="开始时间"/>
                <input className="ef-input tabular" type="time" value={endTime}
                       onChange={e => setEndTime(e.target.value)} aria-label="结束时间"/>
                <HudButton variant="primary" size="sm" icon="check" onClick={() => void createEvent()}>保存</HudButton>
            </div>
        </HudCard>}

        <div className="ef-cal-split">
            <div className="ef-cal-month">
                <div className="ef-cal-nav">
                    <button type="button" className="ef-icon-bare"
                            onClick={() => setCursor(c => shiftCalendarDate(c, 'month', -1))} aria-label="上个月">
                        <HudIcon name="left" size={13}/>
                    </button>
                    <span className="tabular">{cursor.slice(0, 7)}</span>
                    <button type="button" className="ef-icon-bare"
                            onClick={() => setCursor(c => shiftCalendarDate(c, 'month', 1))} aria-label="下个月">
                        <HudIcon name="right" size={13}/>
                    </button>
                </div>
                <div className="ef-cal-grid">
                    {calendarWeekdays.map(wd => <span key={wd} className="ef-cal-wd">{wd}</span>)}
                    {days.map(date => {
                        const inMonth = date.slice(0, 7) === cursor.slice(0, 7)
                        const isToday = date === today
                        const isSelected = date === selectedDate
                        return <button
                            key={date}
                            type="button"
                            className={`ef-cal-day tabular${!inMonth ? ' is-out' : ''}${isToday ? ' is-today' : ''}${isSelected ? ' is-selected' : ''}`}
                            onClick={() => setSelectedDate(date)}
                        >
                            {Number(date.slice(8))}
                            {busyDates.has(date) && <span className="ef-cal-dot" aria-hidden="true"/>}
                        </button>
                    })}
                </div>
            </div>

            <div className="ef-cal-agenda">
                <div className="ef-stat-label" style={{marginTop: 0}}>{selectedDate}</div>
                {dayItems.length === 0 ? <HudEmptyState title="FREE" detail="当日暂无安排"/> : dayItems.map(item =>
                    <HudCard key={item.key} accentNotch>
                        <div className="ef-row-main">
                            <div className="ef-row-texts">
                                <div style={{
                                    fontSize: 12,
                                    fontWeight: 700,
                                    color: 'var(--ef-title)',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                }}>{item.title}</div>
                                <div className="tabular"
                                     style={{fontSize: 10, color: 'var(--ef-text-secondary)', marginTop: 2}}>
                                    {item.allDay ? '全天' : `${timeLabel(item.startMinute)}-${timeLabel(item.endMinute)}`}{item.location ? ` · ${item.location}` : ''}
                                </div>
                            </div>
                            {item.event && !item.event.exam && <button
                                type="button"
                                className="ef-icon-bare"
                                title="删除日程"
                                aria-label="删除日程"
                                onClick={() => {
                                    void client.call('calendar.remove', item.event!.id).then(() => {
                                        onToast('REMOVED', item.title)
                                        onRefresh()
                                    })
                                }}
                            >
                                <HudIcon name="trash" size={13}/>
                            </button>}
                        </div>
                    </HudCard>)}
            </div>
        </div>
    </>
}

export function TodosModule({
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
    const [filter, setFilter] = useState<'all' | 'pending' | 'done'>('pending')
    const [draftTitle, setDraftTitle] = useState('')
    const [adding, setAdding] = useState(false)

    const items = useMemo(() => {
        if (filter === 'pending') return data.todos.filter(item => !item.completed)
        if (filter === 'done') return data.todos.filter(item => item.completed)
        return data.todos
    }, [data.todos, filter])

    const toggleTodo = async (todo: Todo) => {
        const res = await client.call('todos.save', {
            id: todo.id,
            title: todo.title,
            notes: todo.notes,
            dueDate: todo.dueDate,
            dueTime: todo.dueTime,
            reminderMinutes: todo.reminderMinutes,
            completed: !todo.completed
        })
        if (res.ok) {
            onToast(!todo.completed ? 'COMPLETED' : 'REOPENED', todo.title)
            onRefresh()
        }
    }

    const addTodo = async () => {
        const clean = draftTitle.trim()
        if (!clean) return
        const res = await client.call('todos.save', {
            title: clean,
            notes: '',
            dueDate: localToday(),
            dueTime: '23:59',
            reminderMinutes: -1,
            completed: false
        })
        if (res.ok) {
            setDraftTitle('')
            setAdding(false)
            onToast('TASK ADDED', clean)
            onRefresh()
        }
    }

    const removeTodo = async (todo: Todo) => {
        const res = await client.call('todos.remove', todo.id)
        if (res.ok) {
            onToast('DELETED', todo.title)
            onRefresh()
        }
    }

    return <>
        <HudModuleHeader
            crumb="TODOS"
            code="TSK-03"
            title="待办"
            subtitle="CHECKLIST"
            counter={`${String(items.length).padStart(2, '0')} / ${String(data.todos.length).padStart(2, '0')}`}
            actions={<>
                <HudButton variant="secondary" size="sm" icon="plus" onClick={() => setAdding(v => !v)}>新增</HudButton>
                <HudButton variant="secondary" size="sm" icon="refresh" onClick={() => {
                    void client.call('todos.syncElearning', false).then(res => {
                        if (res.ok) {
                            onToast('ELEARNING SYNCED', `${res.data.total} 项作业`)
                            onRefresh()
                        } else {
                            onToast('SYNC FAILED', res.error)
                        }
                    })
                }}>eLearning</HudButton>
            </>}
        />

        <HudTabs
            items={[
                {id: 'pending', label: '未完成'},
                {id: 'done', label: '已完成'},
                {id: 'all', label: '全部'}
            ]}
            value={filter}
            onChange={setFilter}
        />

        {adding && <HudCard style={{marginTop: 6}}>
            <div className="ef-input-row">
                <span className="ef-stat-label" style={{marginTop: 0}}>任务</span>
                <input
                    className="ef-input"
                    value={draftTitle}
                    onChange={event => setDraftTitle(event.target.value)}
                    onKeyDown={event => {
                        if (event.key === 'Enter') void addTodo()
                    }}
                    aria-label="待办名称"
                />
                <HudButton variant="primary" size="sm" icon="check" onClick={() => void addTodo()}>添加</HudButton>
            </div>
        </HudCard>}

        <div className="ef-scroll-body" style={{marginTop: 7}}>
            {items.length === 0 ? <HudEmptyState
                title="ALL CLEAR"
                detail={filter === 'pending' ? '当前没有未完成的待办任务' : '列表为空'}
            /> : items.map(todo => <div key={todo.id} className={`ef-task-card${todo.completed ? ' is-done' : ''}`}>
                <div className="ef-task-main">
                    <div className="ef-task-title">{todo.title}</div>
                    <div className="ef-task-meta tabular">
                        <span>{todo.dueDate ? `${todo.dueDate} ${todo.dueTime}` : '无截止日期'}</span>
                        {todo.elearning && <HudChip tone="cyan">{todo.elearning.courseName.slice(0, 8)}</HudChip>}
                    </div>
                </div>
                <div className="ef-task-side">
                    {todo.completed && <span className="ef-task-stamp">DONE</span>}
                    <button
                        type="button"
                        className="ef-icon-bare"
                        style={{color: 'inherit'}}
                        title={todo.completed ? '标为未完成' : '标为已完成'}
                        aria-label={todo.completed ? '标为未完成' : '标为已完成'}
                        onClick={() => void toggleTodo(todo)}
                    >
                        <HudIcon name={todo.completed ? 'reset' : 'check'} size={15}/>
                    </button>
                    <button
                        type="button"
                        className="ef-icon-bare"
                        style={{color: 'inherit'}}
                        title="删除待办"
                        aria-label="删除待办"
                        onClick={() => void removeTodo(todo)}
                    >
                        <HudIcon name="trash" size={14}/>
                    </button>
                </div>
            </div>)}
        </div>
    </>
}
