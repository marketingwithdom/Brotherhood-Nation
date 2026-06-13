import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  createRoot(document.getElementById('root')!).render(
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-[#0a0a0a] border border-red-900/30 rounded-xl p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center space-y-6">
          <div className="w-16 h-16 bg-red-950/20 rounded-full flex items-center justify-center border border-red-500/30">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Configuration Required</h1>
            <p className="text-gray-400 text-sm leading-relaxed">
              The application is missing essential environment variables for the database connection.
            </p>
          </div>
          <div className="w-full space-y-4 text-left">
            <div className="p-4 bg-black/40 rounded-lg border border-white/5 space-y-3">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Required Variables:</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <code className="text-cyan-500">VITE_SUPABASE_URL</code>
                  <span className={supabaseUrl ? "text-green-500" : "text-red-500"}>{supabaseUrl ? "✓ Set" : "Missing"}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <code className="text-cyan-500">VITE_SUPABASE_ANON_KEY</code>
                  <span className={supabaseAnonKey ? "text-green-500" : "text-red-500"}>{supabaseAnonKey ? "✓ Set" : "Missing"}</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-gray-500 italic">
              Please add these to your Vercel project settings and redeploy.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
