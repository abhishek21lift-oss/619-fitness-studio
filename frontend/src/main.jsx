import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: { background: '#1e1e32', color: '#f0f0f8', border: '1px solid rgba(255,255,255,0.1)', fontFamily: 'DM Sans' },
          success: { iconTheme: { primary: '#00e676', secondary: '#000' } },
          error: { iconTheme: { primary: '#ff5252', secondary: '#000' } },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)
