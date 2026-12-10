import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/inter'
import App from './app/App'
import { TemaProvider } from './app/ThemeProvider'
import './styles/global.css'
import './styles/sistema.css'
import './styles/transicoes.css'
import './styles/refinamentos.css'
import './styles/temas.css'
import './styles/selects.css'
import './styles/padrao-operacional.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <TemaProvider>
        <App />
      </TemaProvider>
    </BrowserRouter>
  </StrictMode>,
)
