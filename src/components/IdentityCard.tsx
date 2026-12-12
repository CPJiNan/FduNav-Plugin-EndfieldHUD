import {HudIcon} from './HudIcon'

export function IdentityCard({
                                 name,
                                 uid,
                                 weekLabel,
                                 statusBadge,
                                 progress,
                                 onOpenProfile,
                                 onPowerClick
                             }: {
    name: string
    uid: string
    weekLabel: string
    statusBadge: string
    progress: number
    onOpenProfile: () => void
    onPowerClick: () => void
}) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0))

    return <div className="ef-lower-left">
        <button
            type="button"
            className="ef-power-btn"
            onClick={onPowerClick}
            title="隐藏桌面组件"
            aria-label="隐藏桌面组件"
        >
            <HudIcon name="power" size={17}/>
        </button>

        <button
            type="button"
            className="ef-id-card"
            onClick={onOpenProfile}
        >
            <svg className="ef-id-bg-geo" viewBox="0 0 240 82" width="240" height="82" aria-hidden="true">
                <polygon points="154,0 240,0 240,56 184,82 126,82" fill="rgba(255,255,255,0.12)"/>
                <polyline points="172,2 238,2 238,26" fill="none" stroke="var(--ef-accent-base)" strokeWidth="2.2"/>
                <path d="M 162 72 Q 192 52 232 62 M 176 80 Q 204 66 238 72" fill="none" stroke="rgba(255,255,255,0.22)"
                      strokeWidth="0.9"/>
            </svg>

            <span className="ef-id-body">
                <span className="ef-id-top">
                    <span className="ef-id-name">{name}</span>
                    <span className="ef-id-badge tabular">{statusBadge}</span>
                </span>
                <span className="ef-id-mid">
                    <span className="ef-id-week tabular">{weekLabel}</span>
                    <span className="ef-id-bar">
                        <span style={{width: `${Math.round(clamped * 100)}%`}}/>
                    </span>
                </span>
                <span className="ef-id-bottom">
                    <span className="ef-id-uid tabular">UID: {uid}</span>
                    <span className="ef-id-barcode" aria-hidden="true">
                        <i/>
                        <i/>
                        <i/>
                        <i/>
                    </span>
                </span>
            </span>
        </button>
    </div>
}
