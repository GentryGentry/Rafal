import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter'
import App from './App'
import './theme/tokens.css'
import './styles.css'
import './theme/theme.css'
import './theme/students.css'
import './theme/glass.css'
import './theme/interventions.css'
import './theme/calendar.css'
import './theme/help.css'
import './theme/overview.css'
import './theme/assistant.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
