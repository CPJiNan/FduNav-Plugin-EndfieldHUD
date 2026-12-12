import type {HudSettings} from './types'

interface Rgb {
    r: number
    g: number
    b: number
}

function parseHex(hex: string): Rgb {
    const clean = hex.replace('#', '').trim()
    const full = clean.length === 3
        ? clean.split('').map(c => c + c).join('')
        : clean.padEnd(6, '0').slice(0, 6)
    const value = Number.parseInt(full, 16)
    if (!Number.isFinite(value)) return {r: 250, g: 212, b: 31}
    return {r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255}
}

function toHex({r, g, b}: Rgb): string {
    const part = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
    return `#${part(r)}${part(g)}${part(b)}`.toUpperCase()
}

function mix(a: Rgb, b: Rgb, ratio: number): Rgb {
    return {
        r: a.r + (b.r - a.r) * ratio,
        g: a.g + (b.g - a.g) * ratio,
        b: a.b + (b.b - a.b) * ratio
    }
}

export interface AccentPalette {
    base: string
    yellow: string
    high: string
    deep: string
    low: string
    plateInk: string
    rgb: string
}

export function computeAccentPalette(hex: string): AccentPalette {
    const upper = hex.toUpperCase()
    if (upper === '#FAD41F') {
        return {
            base: '#FAD41F',
            yellow: '#FFFA00',
            high: '#FFFC6B',
            deep: '#F1DD10',
            low: '#E9CF12',
            plateInk: '#87780A',
            rgb: '250, 212, 31'
        }
    }
    const baseRgb = parseHex(upper)
    const white: Rgb = {r: 255, g: 255, b: 255}
    const black: Rgb = {r: 0, g: 0, b: 0}
    const lowRgb = mix(baseRgb, black, 0.14)
    return {
        base: toHex(baseRgb),
        yellow: toHex(mix(baseRgb, white, 0.1)),
        high: toHex(mix(baseRgb, white, 0.42)),
        deep: toHex(mix(baseRgb, black, 0.08)),
        low: toHex(lowRgb),
        plateInk: toHex(mix(lowRgb, black, 0.42)),
        rgb: `${baseRgb.r}, ${baseRgb.g}, ${baseRgb.b}`
    }
}

export function applyHudTheme(settings: HudSettings): void {
    const root = document.documentElement
    const palette = computeAccentPalette(settings.accentHex)
    root.dataset.theme = settings.theme
    root.style.setProperty('--ef-accent-base', palette.base)
    root.style.setProperty('--ef-accent', palette.yellow)
    root.style.setProperty('--ef-accent-high', palette.high)
    root.style.setProperty('--ef-accent-deep', palette.deep)
    root.style.setProperty('--ef-accent-low', palette.low)
    root.style.setProperty('--ef-accent-plate-ink', palette.plateInk)
    root.style.setProperty('--ef-accent-ink', settings.theme === 'dark' ? palette.yellow : palette.plateInk)
    root.style.setProperty('--ef-accent-rgb', palette.rgb)
}
