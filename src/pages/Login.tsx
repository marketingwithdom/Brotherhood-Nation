import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { LogIn, Eye, EyeOff, Cpu } from 'lucide-react';
import { Button } from '../components/ui';
import { CyberBackground, CyberStatusDot } from '../components/ui/CyberBackground';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-md animate-fade-in-up">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg relative overflow-hidden"
               style={{ background: 'linear-gradient(135deg, #0f1a38, #1b2a57)', border: '1px solid rgba(0,240,255,0.2)' }}>
            <Cpu className="w-5 h-5 text-neon-cyan absolute animate-glow-pulse" />
            <span className="text-white font-black text-lg relative z-10">BN</span>
          </div>
          <h1 className="text-2xl font-bold text-white">Welcome Back</h1>
          <p className="mt-1" style={{ color: 'rgba(255,255,255,0.4)' }}>Sign in to your Brotherhood Nation account</p>
        </div>

        <div className="p-8 rounded-3xl border relative overflow-hidden"
             style={{ background: 'linear-gradient(135deg, rgba(15,26,56,0.8), rgba(11,17,32,0.9))', borderColor: 'rgba(45,74,163,0.25)' }}>
          <CyberBackground variant="dots" className="opacity-40" />
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-neon-cyan/20 to-transparent" />
          
          <div className="relative">
            {error && (
              <div className="mb-6 p-4 rounded-xl text-sm font-medium animate-fade-in"
                   style={{ background: 'rgba(255,50,50,0.1)', border: '1px solid rgba(255,50,50,0.2)', color: '#ff6464' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="label-cyber" htmlFor="email">Email Address</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-cyber"
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div>
                <label className="label-cyber" htmlFor="password">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input-cyber pr-10"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: 'rgba(255,255,255,0.3)' }}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl font-bold transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                style={{ background: 'rgba(0,240,255,0.12)', border: '1px solid rgba(0,240,255,0.25)', color: '#fff' }}
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <><LogIn className="w-5 h-5 text-neon-cyan" /> Sign In</>
                )}
              </button>
            </form>

            <div className="mt-8 pt-6 text-center" style={{ borderTop: '1px solid rgba(45,74,163,0.15)' }}>
              <p className="text-sm" style={{ color: 'rgba(255,255,255,0.4)' }}>
                Don't have an account?{' '}
                <Link to="/signup" className="font-semibold hover:underline" style={{ color: '#00f0ff' }}>
                  Sign up
                </Link>
              </p>
            </div>
          </div>
        </div>

        {/* Status footer */}
        <div className="mt-6 flex items-center justify-center gap-2 text-xs" style={{ color: 'rgba(255,255,255,0.2)' }}>
          <CyberStatusDot status="active" />
          System Online • Encrypted Connection
        </div>
      </div>
    </div>
  );
};

export default Login;