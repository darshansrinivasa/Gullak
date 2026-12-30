import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { startupLog } from '@shared/startupTiming.js'
import './index.css'
import App from './App.jsx'
import { applyColorTheme } from './utils/applyColorTheme.js'
import { DEFAULT_COLOR_THEME_ID } from './data/themes/palettes.js'

startupLog('Renderer bootstrap started')

document.documentElement.classList.remove('dark')
delete document.documentElement.dataset.theme
applyColorTheme(DEFAULT_COLOR_THEME_ID)

startupLog('React root render starting')
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
