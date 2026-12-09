import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './styles/fonts.css'
import App from './App.tsx'
import { styleFromSearch } from './styles/registry.ts'
import { applyStyle } from './styles/apply.ts'

// A style pitch (?style=<name>) only overrides design tokens; without it the default style is unchanged.
applyStyle(styleFromSearch(window.location.search))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
