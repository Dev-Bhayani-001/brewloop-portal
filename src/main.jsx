import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'

import App from './App.jsx'
import { store } from './app/store'
import { ThemeProvider } from './context/ThemeContext'
import { getToken } from './services/apiClient'
import { loggedOut, restoreSession } from './features/auth/authSlice'
import { startPwa } from './features/pwa/install'
import './index.css'

startPwa()

// Retire the previous demo session. Never hydrate café records from disk.
localStorage.removeItem('brewloop_token')
localStorage.removeItem('brewloop-demo-v6')
window.addEventListener('brewloop-session-ended', () => store.dispatch(loggedOut()))
if (getToken()) await store.dispatch(restoreSession())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </Provider>
  </StrictMode>,
)
