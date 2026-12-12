import type {CSSProperties} from 'react'

export type HudIconName =
    | 'check' | 'x' | 'power' | 'plus' | 'minus' | 'copy' | 'text' | 'link' | 'link2'
    | 'image' | 'file' | 'refresh' | 'reset' | 'rotate' | 'play' | 'pause' | 'prev' | 'next'
    | 'vol' | 'mute' | 'trash' | 'folder' | 'open' | 'ext' | 'export' | 'todo' | 'pen' | 'eraser'
    | 'timer' | 'watch' | 'devices' | 'apps' | 'bolt' | 'back' | 'left' | 'right' | 'mirror'
    | 'lyric' | 'bookmark' | 'gear' | 'eye' | 'eyeoff' | 'user' | 'help' | 'grid' | 'lock'
    | 'unlock' | 'warn' | 'rec' | 'pin'

interface Part {
    d: string
    mode: 'fill' | 'stroke'
    width?: number
    square?: boolean
    color?: string
    dash?: string
}

const rect = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`
const circle = (cx: number, cy: number, r: number) =>
    `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
const s = (d: string, width = 2.6, square = false): Part => ({d, mode: 'stroke', width, square})
const f = (d: string): Part => ({d, mode: 'fill'})

const iconParts: Record<HudIconName, Part[]> = {
    check: [s('M4 12.5l5 5L20 6.5', 3, true)],
    x: [s('M5.5 5.5l13 13M18.5 5.5l-13 13', 3, true)],
    power: [s('M12 3v8', 3, true), s('M6.6 6.8a8 8 0 1 0 10.8 0', 3)],
    plus: [s('M12 4v16M4 12h16', 3)],
    minus: [s('M4 12h16', 3)],
    copy: [s(rect(8, 8, 12, 12)), s('M4 16V4h12')],
    text: [s('M4 5h16M12 5v15M8 20h8', 3)],
    link: [s('M10 14l4-4M8.5 11.5l-2 2a3.5 3.5 0 0 0 5 5l2-2M15.5 12.5l2-2a3.5 3.5 0 0 0-5-5l-2 2')],
    link2: [s('M9 15l6-6M7 12l-2 2a3.5 3.5 0 0 0 5 5l2-2M17 12l2-2a3.5 3.5 0 0 0-5-5l-2 2')],
    image: [s(rect(3, 4, 18, 16)), f('M5 18l5-6 4 4 2-2 3 4z'), f(rect(14, 7, 3, 3))],
    file: [s('M5 3h9l5 5v13H5zM14 3v5h5')],
    refresh: [s('M19 12a7 7 0 1 1-2-4.9', 2.8), f('M19 3v5h-5z')],
    reset: [s('M5 12a7 7 0 1 0 2-4.9', 2.8), f('M5 3v5h5z')],
    rotate: [s('M20 12a8 8 0 1 1-3-6.2'), f('M20 3v6h-6z')],
    play: [f('M7 4l13 8-13 8z')],
    pause: [f('M6 4h4v16H6zM14 4h4v16h-4z')],
    prev: [f('M6 4h3v16H6zM20 4L10 12l10 8z')],
    next: [f('M15 4h3v16h-3zM4 4l10 8-10 8z')],
    vol: [f('M3 9h4l6-5v16l-6-5H3z'), s('M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12', 2.4)],
    mute: [f('M3 9h4l6-5v16l-6-5H3z'), s('M16 9l5 6M21 9l-5 6', 2.4)],
    trash: [s('M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15')],
    folder: [s('M3 5h7l2 2h9v13H3z')],
    open: [s('M3 6h7l2 2h9v11H3z'), s('M12 11v6M9 14l3-3 3 3', 2.4)],
    ext: [s('M14 4h6v6M20 4l-9 9M18 14v6H4V6h6')],
    export: [s('M12 15V3M7 8l5-5 5 5M4 14v7h16v-7')],
    todo: [s(rect(3, 3, 18, 18) + 'M7 12l3 3 7-7')],
    pen: [s('M4 20l1-5L16 4l4 4L9 19z')],
    eraser: [s('M3 17l9-11 8 7-7 8H6zM8 11l7 6')],
    timer: [s(circle(12, 13, 8) + 'M12 9v4l3 2M9 2h6')],
    watch: [s(circle(12, 13, 8) + 'M12 13V8')],
    devices: [s(rect(2, 5, 14, 10) + 'M5 19h8', 2.4), f(rect(18, 8, 4, 11))],
    apps: [f(rect(3, 3, 7, 7) + rect(14, 3, 7, 7) + rect(3, 14, 7, 7)), s(rect(14, 14, 7, 7), 2.4)],
    bolt: [f('M13 2L4 14h7l-1 8 9-12h-7z')],
    back: [s('M15 4l-8 8 8 8', 3.2, true)],
    left: [s('M15 4l-8 8 8 8', 3, true)],
    right: [s('M9 4l8 8-8 8', 3, true)],
    mirror: [{d: 'M12 3v18', mode: 'stroke', width: 2, dash: '2 2'}, f('M10 6L3 18h7zM14 6l7 12h-7z')],
    lyric: [s('M4 6h12M4 11h12M4 16h7M19 9v9'), f(circle(17, 18, 2.6))],
    bookmark: [s('M6 3h12v18l-6-5-6 5z')],
    gear: [s(circle(12, 12, 3.4) + 'M12 2v4M12 18v4M2 12h4M18 12h4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8')],
    eye: [s('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', 2.4), f(circle(12, 12, 3))],
    eyeoff: [s('M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z', 2.4), f(circle(12, 12, 3)), s('M4 21L20 3')],
    user: [f(circle(12, 8, 4.5)), f('M3 21c1-5 5-7 9-7s8 2 9 7z')],
    help: [s(circle(12, 12, 9) + 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7V14M12 17v1')],
    grid: [s('M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18', 2)],
    lock: [s(rect(4, 10, 16, 11) + 'M8 10V7a4 4 0 0 1 8 0v3')],
    unlock: [s(rect(4, 10, 16, 11) + 'M8 10V7a4 4 0 0 1 7.5-2')],
    warn: [f('M12 2L23 21H1Z'), {d: 'M12 9v6M12 17.5v1', mode: 'stroke', width: 2.6, color: '#111111'}],
    rec: [f(circle(12, 12, 6))],
    pin: [s('M7 3h10M9.5 3v6.5L6 14h12l-3.5-4.5V3M12 14v7', 2.4)]
}

export function HudIcon({name, size = 16, className, style}: {
    name: HudIconName
    size?: number
    className?: string
    style?: CSSProperties
}) {
    return <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={className}
        style={style}
    >
        {iconParts[name].map((part, index) => part.mode === 'fill'
            ? <path key={index} d={part.d} fill={part.color ?? 'currentColor'}/>
            : <path
                key={index}
                d={part.d}
                fill="none"
                stroke={part.color ?? 'currentColor'}
                strokeWidth={part.width ?? 2.6}
                strokeLinecap={part.square ? 'square' : 'butt'}
                strokeLinejoin="miter"
                strokeDasharray={part.dash}
            />)}
    </svg>
}

export function GameMaskIcon({src, size = 24, className, style}: {
    src: string
    size?: number
    className?: string
    style?: CSSProperties
}) {
    return <span
        aria-hidden="true"
        className={`ef-mask-icon${className ? ` ${className}` : ''}`}
        style={{
            width: size,
            height: size,
            maskImage: `url(${src})`,
            WebkitMaskImage: `url(${src})`,
            ...style
        }}
    />
}
