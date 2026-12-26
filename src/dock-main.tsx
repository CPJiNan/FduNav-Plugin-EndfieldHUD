import './styles/tokens.css'
import './styles/hud.css'
import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import {connect} from '@host/plugin-sdk'
import {DockApp} from './DockApp'

async function start() {
    const client = await connect()
    const root = document.getElementById('root')
    if (!root) return
    createRoot(root).render(<StrictMode><DockApp client={client}/></StrictMode>)
}

void start()
