import type {AccountState} from '@host/shared/accounts'
import type {AppInfo} from '@host/shared/app-info'
import type {CalendarEvent} from '@host/shared/calendar'
import type {CampusCardBalance} from '@host/shared/campus-card'
import type {DailyView} from '@host/shared/daily-report'
import type {LibraryCrowding} from '@host/shared/library'
import type {MailOverview} from '@host/shared/mail'
import type {NoticeList, SummaryTask} from '@host/shared/notices'
import type {MessageSource} from '@host/shared/sources'
import type {Timetable} from '@host/shared/timetable'
import type {Todo} from '@host/shared/todos'
import type {WeatherForecast} from '@host/shared/weather'

export type HudModuleId =
    | 'overview'
    | 'display'
    | 'actions'
    | 'profile'
    | 'timetable'
    | 'calendar'
    | 'todos'
    | 'notices'
    | 'daily'
    | 'mail'
    | 'weather'
    | 'monitor'
    | 'card'
    | 'library'

export type ClockStyle = 'digital' | 'split' | 'dial' | 'rail' | 'stacked'

export type HudThemeMode = 'dark' | 'light'

export interface HudSettings {
    theme: HudThemeMode
    accentHex: string
    clockStyle: ClockStyle
    parallax: boolean
    ambientMotion: boolean
    passthrough: boolean
    gaugeMode: 'card' | 'todos' | 'unread'
    lockPosition: boolean
}

export interface HudAlertTag {
    id: string
    label: string
    value: string
    target: HudModuleId
    severity: 'orange' | 'red'
}

export interface FduNavData {
    account: AccountState | null
    appInfo: AppInfo | null
    timetable: Timetable | null
    events: CalendarEvent[]
    todos: Todo[]
    notices: NoticeList | null
    unreadNotices: boolean
    summaryQueue: SummaryTask[]
    daily: DailyView | null
    mail: MailOverview | null
    weather: WeatherForecast | null
    card: CampusCardBalance | null
    library: LibraryCrowding | null
    sources: MessageSource[]
    loading: boolean
    lastSync: string | null
    errors: Partial<Record<string, string>>
}

export const defaultHudSettings: HudSettings = {
    theme: 'dark',
    accentHex: '#FAD41F',
    clockStyle: 'digital',
    parallax: true,
    ambientMotion: true,
    passthrough: false,
    gaugeMode: 'card',
    lockPosition: false
}

export const presetAccentHexes = [
    {hex: '#FAD41F', name: '终末地黄'},
    {hex: '#6EDFE8', name: '工业青'},
    {hex: '#A8E58B', name: '协议绿'},
    {hex: '#C9A2FF', name: '源石紫'},
    {hex: '#FF8F78', name: '警戒珊瑚'}
] as const

export const clockStyles: readonly { id: ClockStyle; label: string }[] = [
    {id: 'digital', label: 'DIGITAL'},
    {id: 'split', label: 'SPLIT'},
    {id: 'dial', label: 'DIAL'},
    {id: 'rail', label: 'RAIL'},
    {id: 'stacked', label: 'STACKED'}
]
