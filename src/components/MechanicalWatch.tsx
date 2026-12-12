import {useMemo} from 'react'

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
    const rad = (deg * Math.PI) / 180
    return [cx + Math.cos(rad) * r, cy + Math.sin(rad) * r]
}

function arcPath(cx: number, cy: number, r: number, fromDeg: number, toDeg: number): string {
    const [x1, y1] = polar(cx, cy, r, fromDeg)
    const [x2, y2] = polar(cx, cy, r, toDeg)
    const large = Math.abs(toDeg - fromDeg) > 180 ? 1 : 0
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

const distantCrosses: readonly [number, number, number][] = [
    [218, 90, -0.25],
    [804, 80, 0.22],
    [251, 307, -0.17],
    [760, 427, 0.2],
    [214, 601, -0.2],
    [937, 551, 0.14]
]

const triangleAngles = [0, 1, 2, 3, 4, 5].map(n => 54.5 - n * 60)

export function MechanicalWatch({ambientMotion}: { ambientMotion: boolean }) {
    const dotPoints = useMemo(() => {
        const points: [number, number][] = []
        const spacing = 24
        const radius = 174
        const extent = Math.floor(radius / spacing)
        for (let row = -extent; row <= extent; row++) {
            for (let col = -extent; col <= extent; col++) {
                const x = col * spacing
                const y = row * spacing
                if (x * x + y * y <= radius * radius) points.push([500 + x, 320 + y])
            }
        }
        return points
    }, [])

    const latticeLines = useMemo(() => {
        const xs: number[] = []
        const ys: number[] = []
        for (let x = 214; x <= 786; x += 56) xs.push(x)
        for (let y = 34; y <= 618; y += 56) ys.push(y)
        return {xs, ys}
    }, [])

    return <div className={`ef-watch-shell${ambientMotion ? ' is-animated' : ''}`} aria-hidden="true">
        <svg className="ef-watch-distant" viewBox="0 0 1000 640" width="1000" height="640">
            <defs>
                <mask id="ef-lattice-mask">
                    <rect width="1000" height="640" fill="black"/>
                    <circle cx="494" cy="330" r="283" fill="white"/>
                    <circle cx="494" cy="330" r="242" fill="black"/>
                </mask>
            </defs>
            <g className="ef-distant-rails">
                <path d="M 92 583 L 53 486 C 17 325 63 215 179 109 L 247 50" fill="none" stroke="var(--ef-shell-line)"
                      strokeWidth="0.9"/>
                <path d="M 780 38 L 921 153 C 996 310 1006 441 944 565" fill="none" stroke="var(--ef-shell-line)"
                      strokeWidth="0.9"/>
            </g>
            <g mask="url(#ef-lattice-mask)" opacity="0.22">
                {latticeLines.xs.map(x => <line key={`x${x}`} x1={x} y1={34} x2={x} y2={618}
                                                stroke="var(--ef-shell-line)" strokeWidth="0.5"/>)}
                {latticeLines.ys.map(y => <line key={`y${y}`} x1={214} y1={y} x2={786} y2={y}
                                                stroke="var(--ef-shell-line)" strokeWidth="0.5"/>)}
            </g>
            <path d={arcPath(493, 332, 261, -163, 137)} fill="none" stroke="var(--ef-shell-muted)" strokeWidth="0.8"
                  opacity="0.25"/>
            <path d="M 264 172 L 241 172 L 241 254 L 225 272 M 739 376 L 757 394 L 757 472 L 731 472" fill="none"
                  stroke="var(--ef-shell-line)" strokeWidth="0.7"/>
            {distantCrosses.map(([cx, cy, rad], index) => {
                const deg = (rad * 180) / Math.PI
                return <g key={index} transform={`translate(${cx} ${cy}) rotate(${deg.toFixed(2)})`}
                          stroke="var(--ef-shell-lit)" strokeWidth="0.85">
                    <line x1="-8.3" y1="0" x2="-2.2" y2="0"/>
                    <line x1="2.2" y1="0" x2="8.3" y2="0"/>
                    <line x1="0" y1="-8.3" x2="0" y2="-2.2"/>
                    <line x1="0" y1="2.2" x2="0" y2="8.3"/>
                </g>
            })}
        </svg>

        <div className="ef-watch-instrument">
            <svg className="ef-watch-svg" viewBox="0 0 1000 640" width="1000" height="640">
                <defs>
                    <linearGradient id="ef-well-grad" x1="0.38" y1="0" x2="0.65" y2="1">
                        <stop offset="0%" stopColor="var(--ef-well-top)"/>
                        <stop offset="100%" stopColor="var(--ef-well-bottom)"/>
                    </linearGradient>
                    <linearGradient id="ef-scan-grad" x1="0.5" y1="0" x2="0.5" y2="1">
                        <stop offset="0%" stopColor="var(--ef-accent-base)" stopOpacity="0"/>
                        <stop offset="52%" stopColor="var(--ef-accent-base)" stopOpacity="0.16"/>
                        <stop offset="100%" stopColor="var(--ef-accent-base)" stopOpacity="0"/>
                    </linearGradient>
                    <clipPath id="ef-well-clip">
                        <circle cx="500" cy="320" r="175"/>
                    </clipPath>
                </defs>

                <g className="ef-rear-chassis">
                    <path
                        d="M 504 94 A 240 240 0 1 0 504 574 A 240 240 0 1 0 504 94 Z M 504 143 A 191 191 0 1 1 504 525 A 191 191 0 1 1 504 143 Z"
                        fill="var(--ef-shell-sidewall)" fillRule="evenodd" stroke="var(--ef-shell-shadow)"
                        strokeWidth="1"/>
                    <path d={arcPath(504, 334, 239.5, 4, 166)} fill="none" stroke="var(--ef-shell-line)"
                          strokeWidth="1.3"/>
                    <path
                        d="M 502 85 A 242 242 0 1 0 502 569 A 242 242 0 1 0 502 85 Z M 502 133 A 194 194 0 1 1 502 521 A 194 194 0 1 1 502 133 Z"
                        fill="var(--ef-shell-groove)" fillRule="evenodd" stroke="var(--ef-shell-shadow)"
                        strokeWidth="1"/>
                    <path d={arcPath(502, 327, 241, 10, 171)} fill="none" stroke="var(--ef-shell-lit)"
                          strokeWidth="0.9"/>
                </g>

                <g className="ef-rotor-ring">
                    <path d={arcPath(500, 320, 237, -174, -111)} fill="none" stroke="var(--ef-shell-line)"
                          strokeWidth="0.8"/>
                    <path
                        d="M 500 87 A 233 233 0 1 0 500 553 A 233 233 0 1 0 500 87 Z M 500 115 A 205 205 0 1 1 500 525 A 205 205 0 1 1 500 115 Z"
                        fill="var(--ef-shell-chassis)" fillRule="evenodd"/>
                    <path d={arcPath(500, 320, 226, 19, 91)} fill="none" stroke="var(--ef-accent-base)"
                          strokeWidth="1.8"/>
                </g>

                <g className="ef-bearing">
                    <path
                        d="M 500 113 A 207 207 0 1 0 500 527 A 207 207 0 1 0 500 113 Z M 500 126 A 194 194 0 1 1 500 514 A 194 194 0 1 1 500 126 Z"
                        fill="var(--ef-shell-chassis)" fillRule="evenodd"/>
                    <path d={arcPath(500, 320, 206.4, -169, -10)} fill="none" stroke="var(--ef-shell-lit)"
                          strokeWidth="0.8" opacity="0.55"/>
                    <path d={arcPath(500, 320, 206.4, 8, 175)} fill="none" stroke="var(--ef-shell-shadow)"
                          strokeWidth="2.1"/>
                    <path d={arcPath(500, 320, 194.4, -175, -4)} fill="none" stroke="var(--ef-shell-shadow)"
                          strokeWidth="3.2"/>
                    <path d={arcPath(500, 320, 194.1, 2, 176)} fill="none" stroke="var(--ef-shell-lit)"
                          strokeWidth="0.65"/>
                </g>

                <circle cx="500" cy="320" r="190" fill="url(#ef-well-grad)" stroke="var(--ef-shell-shadow)"
                        strokeWidth="3"/>
                <path d={arcPath(500, 320, 189, 8, 168)} fill="none" stroke="var(--ef-shell-lit)" strokeWidth="0.55"/>

                <g clipPath="url(#ef-well-clip)">
                    <g className="ef-rotor-mesh" opacity="0.28">
                        {dotPoints.map(([x, y], index) => <rect key={index} x={x - 0.9} y={y - 0.9} width="1.8"
                                                                height="1.8" fill="var(--ef-shell-muted)"/>)}
                        <g stroke="var(--ef-shell-muted)" strokeWidth="0.65">
                            <line x1="356" y1="251" x2="361" y2="251"/>
                            <line x1="365" y1="251" x2="370" y2="251"/>
                            <line x1="363" y1="244" x2="363" y2="249"/>
                            <line x1="363" y1="253" x2="363" y2="258"/>
                            <line x1="627" y1="390" x2="632" y2="390"/>
                            <line x1="636" y1="390" x2="641" y2="390"/>
                            <line x1="634" y1="383" x2="634" y2="388"/>
                            <line x1="634" y1="392" x2="634" y2="397"/>
                        </g>
                    </g>
                    <rect className="ef-scan-band" x="325" y="310" width="350" height="22" fill="url(#ef-scan-grad)"/>
                </g>

                <g className="ef-rim-white" fill="none" stroke="var(--ef-shell-rim)" strokeWidth="4.3"
                   strokeLinecap="butt">
                    <path d={arcPath(500, 320, 208, -52, -20)}/>
                    <path d={arcPath(500, 320, 208, -13, 50)}/>
                    <path d={arcPath(500, 320, 208, 130, 160)}/>
                    <path d={arcPath(500, 320, 208, 163, 197)}/>
                    <path d={arcPath(500, 320, 208, 200, 234)}/>
                </g>
                <path d={arcPath(500, 320, 201, -37, -34)} fill="none" stroke="var(--ef-green)" strokeWidth="2.2"/>
            </svg>

            <div className="ef-mid-ring-layer"/>

            <div className="ef-triangles-layer">
                {triangleAngles.map((deg, index) => <div
                    key={index}
                    className="ef-triangle-orbit"
                    style={{transform: `rotate(${deg}deg)`}}
                >
                    <span className="ef-triangle-fx"/>
                </div>)}
            </div>
        </div>
    </div>
}
