import type {CSSProperties, ReactNode} from 'react'
import {HudIcon, type HudIconName} from './HudIcon'

export function HudModuleHeader({
                                    crumb,
                                    code,
                                    title,
                                    subtitle,
                                    counter,
                                    onBack,
                                    actions
                                }: {
    crumb: string
    code: string
    title: string
    subtitle: string
    counter: string
    onBack?: () => void
    actions?: ReactNode
}) {
    return <header className="ef-header">
        <div className="ef-header-top">
            <div className="ef-crumb">
                <span>// FDUNAV / </span>
                <strong>{crumb}</strong>
            </div>
            <div className="ef-code-group">
                <span className="ef-code tabular">{code}</span>
                <span className="ef-hatch-tail" aria-hidden="true"/>
            </div>
        </div>
        <div className="ef-header-title-row">
            <div className="ef-title-left">
                {onBack &&
                    <button type="button" className="ef-icon-bare ef-back-btn" onClick={onBack} aria-label="返回">
                        <HudIcon name="back" size={18}/>
                    </button>}
                <h1 className="ef-module-title">{title}</h1>
                <span className="ef-module-sub">{subtitle}</span>
            </div>
            {actions && <div className="ef-header-actions">{actions}</div>}
        </div>
        <div className="ef-header-rule">
            <span className="ef-rule-lead"/>
            <span className="ef-rule-line"/>
            <span className="ef-tick-ladder" aria-hidden="true"/>
            <span className="ef-rule-counter tabular">{counter}</span>
        </div>
    </header>
}

export function HudButton({
                              variant = 'primary',
                              size = 'md',
                              icon,
                              children,
                              onClick,
                              disabled,
                              title,
                              type = 'button',
                              className
                          }: {
    variant?: 'primary' | 'secondary' | 'light' | 'danger' | 'bare'
    size?: 'sm' | 'md'
    icon?: HudIconName
    children?: ReactNode
    onClick?: () => void
    disabled?: boolean
    title?: string
    type?: 'button' | 'submit'
    className?: string
}) {
    return <button
        type={type}
        className={`ef-btn ef-btn-${variant} ef-btn-${size}${className ? ` ${className}` : ''}`}
        onClick={onClick}
        disabled={disabled}
        title={title}
    >
        {variant === 'secondary' && <span className="ef-btn-morph" aria-hidden="true"/>}
        {icon && <HudIcon name={icon} size={size === 'sm' ? 13 : 15}/>}
        {children && <span>{children}</span>}
        {variant === 'primary' && <span className="ef-btn-pixel" aria-hidden="true"/>}
    </button>
}

export function HudChip({
                            tone = 'outline',
                            children,
                            className
                        }: {
    tone?: 'yellow' | 'outline' | 'cyan' | 'orange' | 'red' | 'green'
    children: ReactNode
    className?: string
}) {
    return <span className={`ef-chip ef-chip-${tone}${className ? ` ${className}` : ''}`}>{children}</span>
}

export function HudCard({
                            children,
                            className,
                            accentNotch,
                            onClick,
                            style
                        }: {
    children: ReactNode
    className?: string
    accentNotch?: boolean
    onClick?: () => void
    style?: CSSProperties
}) {
    const interactive = typeof onClick === 'function'
    return <div
        className={`ef-card${accentNotch ? ' ef-card-notch' : ''}${interactive ? ' ef-card-clickable' : ''}${className ? ` ${className}` : ''}`}
        onClick={onClick}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onKeyDown={interactive ? event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onClick()
            }
        } : undefined}
        style={style}
    >
        <span className="ef-corner-l" aria-hidden="true"/>
        {children}
    </div>
}

export function HudStatPlate({
                                 label,
                                 value,
                                 unit,
                                 accent,
                                 onClick
                             }: {
    label: string
    value: string
    unit?: string
    accent?: boolean
    onClick?: () => void
}) {
    return <HudCard className={`ef-stat-plate${accent ? ' is-accent' : ''}`} onClick={onClick}>
        <div className="ef-stat-value-row">
            <span className="ef-stat-value tabular">{value}</span>
            {unit && <span className="ef-stat-unit">{unit}</span>}
        </div>
        <div className="ef-stat-label">{label}</div>
    </HudCard>
}

export function HudRowPlate({
                                title,
                                sublabel,
                                right,
                                active,
                                onClick,
                                compact,
                                tag = 'ENDFIELD'
                            }: {
    title: string
    sublabel?: string
    right?: ReactNode
    active?: boolean
    onClick?: () => void
    compact?: boolean
    tag?: string
}) {
    const clickable = typeof onClick === 'function'
    return <div
        className={`ef-row-plate${compact ? ' is-compact' : ''}${active ? ' is-active' : ''}${clickable ? ' is-clickable' : ''}`}
        onClick={onClick}
        role={clickable ? 'button' : undefined}
        tabIndex={clickable ? 0 : undefined}
        onKeyDown={clickable ? event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onClick()
            }
        } : undefined}
    >
        <span className="ef-row-notch" aria-hidden="true"/>
        <div className="ef-row-micro">
            <span className="ef-row-micro-tag">{tag}</span>
            <span className="ef-row-micro-hatch" aria-hidden="true"/>
        </div>
        <div className="ef-row-main">
            <div className="ef-row-texts">
                <div className="ef-row-title">{title}</div>
                {sublabel && <div className="ef-row-sub">{sublabel}</div>}
            </div>
            {right && <div className="ef-row-right">{right}</div>}
        </div>
        <span className="ef-row-sheen" aria-hidden="true"/>
    </div>
}

export function HudTabs<T extends string>({
                                              items,
                                              value,
                                              onChange
                                          }: {
    items: readonly { id: T; label: string; dot?: boolean }[]
    value: T
    onChange: (next: T) => void
}) {
    return <div className="ef-tabs" role="tablist">
        {items.map(item => {
            const selected = item.id === value
            return <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                className={`ef-tab${selected ? ' is-active' : ''}`}
                onClick={() => onChange(item.id)}
            >
                <span className="ef-tab-label">{item.label}</span>
                {item.dot && <span className="ef-news-diamond" aria-hidden="true"/>}
            </button>
        })}
    </div>
}

export function HudToggle({
                              checked,
                              onChange,
                              label
                          }: {
    checked: boolean
    onChange: (next: boolean) => void
    label: string
}) {
    return <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={`ef-toggle${checked ? ' is-on' : ''}`}
        onClick={event => {
            event.stopPropagation()
            onChange(!checked)
        }}
    >
        <span className="ef-toggle-knob" aria-hidden="true"/>
        <span className="ef-toggle-text">OFF</span>
        <span className="ef-toggle-text">ON</span>
    </button>
}

export function HudCells({
                             ratio,
                             count = 20,
                             tone = 'accent',
                             compact
                         }: {
    ratio: number
    count?: number
    tone?: 'accent' | 'green' | 'orange' | 'red' | 'cyan'
    compact?: boolean
}) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0))
    const filled = Math.round(clamped * count)
    return <div className={`ef-cells ef-cells-${tone}${compact ? ' is-compact' : ''}`} aria-hidden="true">
        {Array.from({length: count}, (_, index) => <span
            key={index}
            className={`ef-cell${index < filled ? ' is-filled' : ''}`}
            style={{animationDelay: `${index * 60}ms`}}
        />)}
    </div>
}

export function HudEmptyState({
                                  title,
                                  detail,
                                  action
                              }: {
    title: string
    detail: string
    action?: ReactNode
}) {
    return <div className="ef-empty">
        <div className="ef-empty-title">
            <span className="ef-bracket">[</span>
            <span>{title}</span>
            <span className="ef-bracket">]</span>
        </div>
        <div className="ef-empty-detail">{detail}</div>
        {action && <div className="ef-empty-action">{action}</div>}
    </div>
}

export function HudToast({
                             title,
                             detail,
                             icon = 'check'
                         }: {
    title: string
    detail: string
    icon?: HudIconName
}) {
    return <div className="ef-toast" role="status" aria-live="polite">
        <div className="ef-toast-line"/>
        <div className="ef-toast-box">
            <HudIcon name={icon} size={22}/>
            <span className="ef-toast-tri" aria-hidden="true"/>
        </div>
        <div className="ef-toast-title">{title}</div>
        <div className="ef-toast-detail">{detail}</div>
        <div className="ef-toast-bar"/>
    </div>
}

export function HudConfirmBar({
                                  title,
                                  detail,
                                  confirmLabel,
                                  cancelLabel = '取消',
                                  danger,
                                  onCancel,
                                  onConfirm
                              }: {
    title: string
    detail: string
    confirmLabel: string
    cancelLabel?: string
    danger?: boolean
    onCancel: () => void
    onConfirm: () => void
}) {
    return <div className="ef-confirm-backdrop" onClick={onCancel}>
        <div className={`ef-confirm-band${danger ? ' is-danger' : ''}`} onClick={event => event.stopPropagation()}
             role="alertdialog" aria-modal="true">
            <div className="ef-confirm-left">
                <span className="ef-confirm-marker" aria-hidden="true"/>
                <div>
                    <div className="ef-confirm-title">{title}</div>
                    <div className="ef-confirm-detail">{detail}</div>
                </div>
            </div>
            <div className="ef-confirm-actions">
                <HudButton variant="secondary" icon="x" onClick={onCancel}>{cancelLabel}</HudButton>
                <HudButton variant={danger ? 'danger' : 'primary'} icon="check"
                           onClick={onConfirm}>{confirmLabel}</HudButton>
            </div>
        </div>
    </div>
}
