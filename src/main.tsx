import imageLinks from '#src/data/image-links.json' with { type: 'json' }
import { usePreferencesStore } from './stores/preferences.ts'
import { App } from './app/App.tsx'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import './theme.css'
document.querySelector<HTMLLinkElement>('link[rel="icon"]')!.href = imageLinks['app-icon.png']

void usePreferencesStore.getState().initialize()
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
