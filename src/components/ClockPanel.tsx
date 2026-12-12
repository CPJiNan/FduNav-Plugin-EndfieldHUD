import {useEffect, useState} from 'react'
import {type ClockStyle, clockStyles} from '../types'

const weekShort = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']
const monthShort = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

export function ClockPanel({
                               styleMode,
                               onStyleChange,
                               leftStatus,
                               leftActive,
                               rightStatus,
                               rightAlert
                           }: {
    styleMode: ClockStyle
    onStyleChange: (next: ClockStyle) => void
    leftStatus: string
    leftActive?: boolean
    rightStatus: string
    rightAlert?: boolean
}) {
    const [now, setNow] = useState(() => new Date())

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000)
        return () => clearInterval(timer)
    }, [])

    const hh = String(now.getHours()).padStart(2, '0')
    const mm = String(now.getMinutes()).padStart(2, '0')
    const ss = String(now.getSeconds()).padStart(2, '0')
    const dateTag = `${weekShort[now.getDay()]} ${monthShort[now.getMonth()]} ${now.getDate()}`
    const seconds = now.getSeconds()
    const dayRatio = (now.getHours() * 3600 + now.getMinutes() * 60 + seconds) / 86400
    const hourDeg = ((now.getHours() % 12) + now.getMinutes() / 60) * 30
    const minDeg = (now.getMinutes() + seconds / 60) * 6
    const secDeg = seconds * 6
    const weekdayMonFirst = (now.getDay() + 6) % 7

    return <section className="ef-clock-wrap" aria-label="时钟与状态">
        <div className="ef-clock-outer">
            <div className="ef-clock-inner">
                {styleMode === 'digital' && <div className="ef-clock-digital">
                    <div className="ef-clock-date-row">
                        <span className="ef-clock-date-badge tabular">{dateTag}</span>
                        <span className="ef-clock-sec-ticks" aria-hidden="true">
                            {Array.from({length: 12}, (_, index) => <span
                                key={index}
                                className={index <= Math.floor(seconds / 5) ? 'is-lit' : ''}
                            />)}
                        </span>
                    </div>
                    <div className="ef-clock-main tabular">{hh}:{mm}:{ss}</div>
                </div>}

                {styleMode === 'split' && <div className="ef-clock-split">
                    <div className="ef-clock-split-row">
                        <span className="ef-clock-split-hm tabular">{hh}:{mm}</span>
                        <span className="ef-clock-split-div"/>
                        <div className="ef-clock-split-side">
                            <span className="ef-clock-split-sec tabular">{ss}</span>
                            <span className="ef-clock-split-date tabular">{dateTag}</span>
                        </div>
                    </div>
                    <div className="ef-clock-bar">
                        <span style={{width: `${(seconds / 60) * 100}%`}}/>
                    </div>
                </div>}

                {styleMode === 'dial' && <div className="ef-clock-dial">
                    <svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
                        <circle cx="32" cy="32" r="28" fill="none" stroke="var(--ef-rule)" strokeWidth="1.5"/>
                        {Array.from({length: 12}, (_, i) => <line
                            key={i}
                            x1="32" y1="6" x2="32" y2={i % 3 === 0 ? '12' : '9'}
                            stroke="var(--ef-text)"
                            strokeWidth={i % 3 === 0 ? '1.8' : '1'}
                            transform={`rotate(${i * 30} 32 32)`}
                        />)}
                        <line x1="32" y1="32" x2="32" y2="17" stroke="var(--ef-text)" strokeWidth="2.4"
                              transform={`rotate(${hourDeg} 32 32)`}/>
                        <line x1="32" y1="32" x2="32" y2="11" stroke="var(--ef-text)" strokeWidth="1.7"
                              transform={`rotate(${minDeg} 32 32)`}/>
                        <line x1="32" y1="35" x2="32" y2="9" stroke="var(--ef-accent)" strokeWidth="1.2"
                              transform={`rotate(${secDeg} 32 32)`}/>
                        <rect x="30" y="30" width="4" height="4" fill="var(--ef-accent)"/>
                    </svg>
                    <div className="ef-clock-dial-text">
                        <div className="ef-clock-date-badge tabular">{dateTag}</div>
                        <div className="ef-clock-dial-hm tabular">{hh}:{mm}:{ss}</div>
                    </div>
                </div>}

                {styleMode === 'rail' && <div className="ef-clock-rail">
                    <div className="ef-clock-rail-top">
                        <span className="ef-clock-rail-time tabular">{hh}:{mm}</span>
                        <span className="ef-clock-date-badge tabular">{dateTag}</span>
                    </div>
                    <div className="ef-clock-rail-track">
                        <span className="ef-clock-rail-fill" style={{width: `${dayRatio * 100}%`}}/>
                        <span className="ef-clock-rail-cursor" style={{left: `${dayRatio * 100}%`}}/>
                    </div>
                    <div className="ef-clock-rail-marks tabular">
                        <span>00</span>
                        <span>06</span>
                        <span>12</span>
                        <span>18</span>
                        <span>24</span>
                    </div>
                </div>}

                {styleMode === 'stacked' && <div className="ef-clock-stacked">
                    <div className="ef-clock-stacked-band tabular">{dateTag}</div>
                    <div className="ef-clock-stacked-time tabular">{hh}:{mm}:{ss}</div>
                    <div className="ef-clock-week-bars" aria-hidden="true">
                        {Array.from({length: 7}, (_, index) => <span
                            key={index}
                            className={index === weekdayMonFirst ? 'is-today' : ''}
                        />)}
                    </div>
                </div>}

                <div className="ef-clock-status-row">
                    <span
                        className={`ef-clock-status-left tabular${leftActive ? ' is-accent' : ''}`}>{leftStatus}</span>
                    <span className={`ef-clock-status-right tabular${rightAlert ? ' is-alert' : ''}`}>
                        <span className={`ef-status-square${rightAlert ? ' is-blink' : ''}`} aria-hidden="true"/>
                        <span>{rightStatus}</span>
                    </span>
                </div>
            </div>
        </div>

        <div className="ef-clock-switcher" role="tablist" aria-label="时钟样式">
            {clockStyles.map(item => <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={styleMode === item.id}
                aria-label={item.label}
                className={`ef-clock-seg${styleMode === item.id ? ' is-active' : ''}`}
                onClick={() => onStyleChange(item.id)}
            />)}
        </div>
    </section>
}
