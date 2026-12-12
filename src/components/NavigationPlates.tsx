import {useMemo, useState} from 'react'
import type {HudModuleId} from '../types'
import {GameMaskIcon} from './HudIcon'

export interface NavItem {
    id: HudModuleId
    label: string
    iconSrc: string
    badge?: string
}

interface LeftLayout {
    x: number
    y: number
    slant: number
    rotDeg: number
}

const leftLayouts: readonly LeftLayout[] = [
    {x: 54, y: 147, slant: 9, rotDeg: -0.86},
    {x: 16, y: 242, slant: 5, rotDeg: -0.46},
    {x: 22, y: 337, slant: 1, rotDeg: 0.23},
    {x: 60, y: 432, slant: -8, rotDeg: 0.92}
]

function slantedPolygon(width: number, height: number, slant: number, inset = 1.5): string {
    const p0x = inset + Math.max(slant, 0)
    const p1x = width - inset + Math.min(slant, 0)
    const p2x = width - inset - Math.max(slant, 0)
    const p3x = inset - Math.min(slant, 0)
    return `M ${p0x} ${inset} L ${p1x} ${inset} L ${p2x} ${height - inset} L ${p3x} ${height - inset} Z`
}

function bottomSectorSvg(width: number, height: number, mirrored: boolean, stripe = false): string {
    const r = 208
    const cx = width + 6
    const cy = -143
    const outerAngle = Math.acos(-cx / r)
    const innerAngle = Math.acos((width - cx) / r)
    const ox = 0
    const oy = cy + r * Math.sin(outerAngle)
    const ix = width
    const iy = cy + r * Math.sin(innerAngle)

    const mapX = (x: number) => (mirrored ? width - x : x).toFixed(2)
    const sweep = mirrored ? 0 : 1

    if (stripe) {
        const top = 44
        const angle = Math.PI - Math.asin((top - cy) / r)
        const ex = cx + r * Math.cos(angle)
        return `M ${mapX(ex)} ${top.toFixed(2)} L ${mapX(width)} ${top.toFixed(2)} L ${mapX(ix)} ${iy.toFixed(2)} A ${r} ${r} 0 0 ${sweep} ${mapX(ex)} ${top.toFixed(2)} Z`
    }

    return `M ${mapX(ox)} ${oy.toFixed(2)} L ${mapX(width * 0.62)} 3.00 L ${mapX(width - 2)} 8.00 Q ${mapX(width)} 8.00 ${mapX(width)} 10.00 L ${mapX(ix)} ${iy.toFixed(2)} A ${r} ${r} 0 0 ${sweep} ${mapX(ox)} ${oy.toFixed(2)} Z`
}

export function NavigationPlates({
                                     leftItems,
                                     rightItems,
                                     bottomLeft,
                                     bottomRight,
                                     active,
                                     onSelect
                                 }: {
    leftItems: readonly NavItem[]
    rightItems: readonly NavItem[]
    bottomLeft: NavItem
    bottomRight: NavItem
    active: HudModuleId
    onSelect: (id: HudModuleId) => void
}) {
    const [scrollOffset, setScrollOffset] = useState(0)
    const viewportHeight = 370
    const rows = Math.ceil(rightItems.length / 2)
    const maxOffset = Math.max(0, (rows - 1) * 90 + 74 + 24 + 18 - viewportHeight)

    const rightPositions = useMemo(() => rightItems.map((_, index) => {
        const y = 174 + Math.floor(index / 2) * 90 - scrollOffset
        const centerY = y + 37
        const radius = 306
        const dy = centerY - 320
        const x = 508 + Math.sqrt(Math.max(0, radius * radius - dy * dy)) + (index % 2) * 84
        return {x, y}
    }), [rightItems, scrollOffset])

    const scrollBy = (delta: number) => {
        setScrollOffset(current => Math.max(0, Math.min(maxOffset, current + delta)))
    }

    const leftPath = useMemo(() => leftLayouts.map(item => slantedPolygon(180, 84, item.slant)), [])
    const rightPath = useMemo(() => slantedPolygon(78, 74, -2), [])
    const leftSectorPath = useMemo(() => bottomSectorSvg(144, 65, false, false), [])
    const leftSectorStripe = useMemo(() => bottomSectorSvg(144, 65, false, true), [])
    const rightSectorPath = useMemo(() => bottomSectorSvg(144, 65, true, false), [])
    const rightSectorStripe = useMemo(() => bottomSectorSvg(144, 65, true, true), [])

    return <>
        <svg className="ef-nav-connectors" viewBox="0 0 1000 640" width="1000" height="640" aria-hidden="true">
            {leftLayouts.map((layout, index) => <line
                key={index}
                x1={layout.x + 178}
                y1={layout.y + 42}
                x2={275}
                y2={layout.y + 42}
                stroke="var(--ef-shell-lit)"
                strokeOpacity="0.34"
                strokeWidth="0.9"
            />)}
        </svg>

        <nav className="ef-left-arc" aria-label="主导航">
            {leftItems.map((item, index) => {
                const layout = leftLayouts[index]
                if (!layout) return null
                const selected = active === item.id
                return <button
                    key={item.id}
                    type="button"
                    className={`ef-side-plate${selected ? ' is-selected' : ''}`}
                    style={{
                        left: layout.x,
                        top: layout.y,
                        width: 180,
                        height: 84,
                        transform: `rotate(${layout.rotDeg}deg)`
                    }}
                    onClick={() => onSelect(item.id)}
                >
                    <svg className="ef-plate-svg ef-plate-under" viewBox="0 0 180 84" width="180" height="84"
                         aria-hidden="true">
                        <path d={leftPath[index]} fill="var(--ef-nav-underplate)"
                              stroke="var(--ef-nav-underplate-stroke)" strokeWidth="1"/>
                    </svg>
                    <svg className="ef-plate-svg ef-plate-face" viewBox="0 0 180 84" width="180" height="84"
                         aria-hidden="true">
                        <path className="ef-plate-fill" d={leftPath[index]}/>
                        <path className="ef-plate-accent-edge"
                              d={`M ${1.5 + Math.max(layout.slant, 0)} 1.5 L ${1.5 - Math.min(layout.slant, 0)} 82.5`}/>
                    </svg>
                    <span className="ef-plate-content">
                        <GameMaskIcon src={item.iconSrc} size={28} className="ef-plate-icon"/>
                        <span className="ef-plate-label">{item.label}</span>
                    </span>
                </button>
            })}
        </nav>

        <div className="ef-right-rail-wrap">
            {maxOffset > 0 && <button
                type="button"
                className="ef-rail-arrow ef-rail-up"
                disabled={scrollOffset <= 0}
                onClick={() => scrollBy(-90)}
                aria-label="向上滚动模块"
            >
                <svg viewBox="0 0 36 20" width="36" height="20" aria-hidden="true">
                    <path d="M 9 9 L 18 2 L 27 9 M 9 14 L 18 7 L 27 14" fill="none" stroke="currentColor"
                          strokeWidth="2.2"/>
                </svg>
            </button>}

            <div
                className="ef-right-viewport"
                onWheel={event => {
                    if (maxOffset <= 0) return
                    event.preventDefault()
                    scrollBy(event.deltaY * 0.55)
                }}
            >
                {rightItems.map((item, index) => {
                    const pos = rightPositions[index]
                    const selected = active === item.id
                    return <button
                        key={item.id}
                        type="button"
                        className={`ef-rail-tile${selected ? ' is-selected' : ''}`}
                        style={{
                            left: pos.x - 754,
                            top: pos.y - 150,
                            width: 78,
                            height: 74
                        }}
                        onClick={() => onSelect(item.id)}
                    >
                        <svg className="ef-plate-svg ef-tile-under" viewBox="0 0 78 74" width="78" height="74"
                             aria-hidden="true">
                            <path d={rightPath} fill="var(--ef-nav-underplate)" stroke="var(--ef-nav-underplate-stroke)"
                                  strokeWidth="1"/>
                        </svg>
                        <svg className="ef-plate-svg ef-tile-face" viewBox="0 0 78 74" width="78" height="74"
                             aria-hidden="true">
                            <path className="ef-plate-fill" d={rightPath}/>
                        </svg>
                        <span className="ef-tile-content">
                            <GameMaskIcon src={item.iconSrc} size={26} className="ef-tile-icon"/>
                            <span className="ef-tile-label">{item.label}</span>
                        </span>
                        {item.badge && <span className="ef-tile-badge tabular">{item.badge}</span>}
                    </button>
                })}
            </div>

            {maxOffset > 0 && <button
                type="button"
                className="ef-rail-arrow ef-rail-down"
                disabled={scrollOffset >= maxOffset}
                onClick={() => scrollBy(90)}
                aria-label="向下滚动模块"
            >
                <svg viewBox="0 0 36 20" width="36" height="20" aria-hidden="true">
                    <path d="M 9 6 L 18 13 L 27 6 M 9 11 L 18 18 L 27 11" fill="none" stroke="currentColor"
                          strokeWidth="2.2"/>
                </svg>
            </button>}
        </div>

        <div className="ef-bottom-sectors">
            <button
                type="button"
                className={`ef-sector ef-sector-left${active === bottomLeft.id ? ' is-selected' : ''}`}
                style={{left: 350, top: 463, width: 144, height: 65}}
                onClick={() => onSelect(bottomLeft.id)}
            >
                <svg className="ef-sector-svg" viewBox="0 0 144 65" width="144" height="65" aria-hidden="true">
                    <path className="ef-sector-fill" d={leftSectorPath}/>
                    <path className="ef-sector-stripe" d={leftSectorStripe}/>
                </svg>
                <span className="ef-sector-content">
                    <GameMaskIcon src={bottomLeft.iconSrc} size={22} className="ef-sector-icon"/>
                    <span className="ef-sector-label">{bottomLeft.label}</span>
                </span>
            </button>

            <button
                type="button"
                className={`ef-sector ef-sector-right${active === bottomRight.id ? ' is-selected' : ''}`}
                style={{left: 506, top: 463, width: 144, height: 65}}
                onClick={() => onSelect(bottomRight.id)}
            >
                <svg className="ef-sector-svg" viewBox="0 0 144 65" width="144" height="65" aria-hidden="true">
                    <path className="ef-sector-fill" d={rightSectorPath}/>
                    <path className="ef-sector-stripe" d={rightSectorStripe}/>
                </svg>
                <span className="ef-sector-content">
                    <GameMaskIcon src={bottomRight.iconSrc} size={22} className="ef-sector-icon"/>
                    <span className="ef-sector-label">{bottomRight.label}</span>
                </span>
            </button>
        </div>
    </>
}
