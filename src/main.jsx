import React from 'react'
import ReactDOM from 'react-dom/client'
import Account from './Account.jsx'
// Fonts are bundled with the app, so visitors' browsers contact no font service.
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@fontsource/inter/800.css'
import '@fontsource/fraunces/700.css'
import '@fontsource/fraunces/600-italic.css'
import '@fontsource/caveat/600.css'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Account />
  </React.StrictMode>,
)
