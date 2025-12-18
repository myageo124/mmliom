
import React, { useState } from 'react';
import { User } from '../types';
import { supabase } from '../services/supabaseClient';

interface AuthProps {
  onLogin: (user: User) => void;
}

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!supabase) {
      setError('System connection failure. Please refresh the browser.');
      return;
    }

    setLoading(true);

    try {
      if (isLogin) {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (authError) throw authError;
        if (data.user) {
          onLogin({
            id: data.user.id,
            email: data.user.email || '',
            username: data.user.user_metadata?.username || data.user.email?.split('@')[0] || 'User'
          });
        }
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              username: username,
            },
          },
        });

        if (authError) throw authError;
        if (data.user) {
          setError('Signup successful! Please check your email for a confirmation link.');
        }
      }
    } catch (err: any) {
      setError(err.message || 'An authentication error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fcfcfc] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-neutral-900 text-white rounded-[1.5rem] flex items-center justify-center text-2xl font-bold mx-auto mb-6 shadow-2xl shadow-neutral-900/20">
            L
          </div>
          <h1 className="text-4xl font-serif text-neutral-900 mb-2 leading-tight tracking-tight">
            {isLogin ? 'Welcome Back' : 'Join Lumina'}
          </h1>
          <p className="text-neutral-500 font-light">
            {isLogin ? 'Access your distilled cognitive library.' : 'Start your high-speed learning journey.'}
          </p>
        </div>

        <div className="bg-white border border-neutral-100 rounded-[2.5rem] p-10 shadow-xl shadow-neutral-200/30">
          <form onSubmit={handleSubmit} className="space-y-6">
            {!isLogin && (
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-4">Username</label>
                <input
                  required
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-6 py-4 rounded-2xl bg-neutral-50 border border-transparent focus:border-neutral-900 focus:bg-white transition-all outline-none text-sm font-medium"
                  placeholder="Enter your name"
                  disabled={loading}
                />
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-4">Email Address</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-6 py-4 rounded-2xl bg-neutral-50 border border-transparent focus:border-neutral-900 focus:bg-white transition-all outline-none text-sm font-medium"
                placeholder="you@example.com"
                disabled={loading}
              />
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400 ml-4">Password</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-6 py-4 rounded-2xl bg-neutral-50 border border-transparent focus:border-neutral-900 focus:bg-white transition-all outline-none text-sm font-medium"
                placeholder="••••••••"
                disabled={loading}
              />
            </div>

            {error && (
              <div className={`px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border text-center ${error.includes('successful') ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-red-50 text-red-600 border-red-100'}`}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 bg-neutral-900 text-white rounded-2xl font-black text-[11px] tracking-[0.4em] uppercase hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-neutral-900/20 disabled:opacity-50 disabled:scale-100"
            >
              {loading ? 'Processing...' : (isLogin ? 'Enter Library' : 'Create Account')}
            </button>
          </form>

          <div className="mt-8 text-center">
            <button
              onClick={() => setIsLogin(!isLogin)}
              disabled={loading}
              className="text-xs font-semibold text-neutral-400 hover:text-neutral-900 transition-colors disabled:opacity-50"
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Log in"}
            </button>
          </div>
        </div>
        
        <p className="mt-12 text-center text-[10px] text-neutral-300 font-black uppercase tracking-[0.5em]">Lumina Cognitive Reconstruction Engine</p>
      </div>
    </div>
  );
};

export default Auth;
