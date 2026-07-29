import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Leaf, Lock, Mail, Eye, EyeOff, ArrowRight, AlertCircle, ShoppingBasket, X, CheckCircle } from 'lucide-react';
import { useUser } from '../context/UserContext';
import loginBg from '../assets/login-bg.jpg';
import logoImage from '../assets/ChatGPT_Image_May_27__2026__10_36_38_AM-removebg-preview.png';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotStatus, setForgotStatus] = useState('');
  const [isForgotLoading, setIsForgotLoading] = useState(false);


  const navigate = useNavigate();
  const { login, businessProfile } = useUser();

  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }


  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:5055/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (response.ok) {
        if (rememberMe) {
          localStorage.setItem('rememberedEmail', email);
        } else {
          localStorage.removeItem('rememberedEmail');
        }
        login(data.token, data.admin);
        navigate('/dashboard');
      } else {
        setError(data.message || 'Login failed. Please check your credentials.');
      }
    } catch (err) {
      setError('Cannot connect to the server. Please ensure the backend is running.');
      console.error('Login error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    setIsForgotLoading(true);
    setForgotStatus('');

    try {
      const response = await fetch('http://localhost:5055/api/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: forgotEmail }),
      });

      const data = await response.json();

      if (response.ok) {
        setForgotStatus('success');
        if (data.resetUrl) {
          localStorage.setItem('resetUrl', data.resetUrl);
          // Also set a temporary state if we want to show it directly
          setResetLink(data.resetUrl);
        }
      } else {
        setForgotStatus(data.message || 'Failed to send reset link.');
      }
    } catch (err) {
      setForgotStatus('Cannot connect to server.');
      console.error('Forgot password error:', err);
    } finally {
      setIsForgotLoading(false);
    }
  };

  const [resetLink, setResetLink] = useState('');



  return (
    <>


      <div className="min-h-screen flex font-inter bg-[#f8fdfa]">
        {/* Left Half - Branding / Image */}
      <div 
        className="hidden lg:flex lg:w-1/2 relative bg-slate-900 overflow-hidden flex-col justify-between p-10 xl:p-16"
        style={{
          backgroundImage: `url(${loginBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Dark overlay for readability */}
        <div className="absolute inset-0 bg-black/50" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        
        {/* Logo at top left */}
        <div className="relative z-10 flex items-center gap-1 select-none -mt-8 xl:-mt-16">
          <img src={businessProfile?.logo_url || "/logo.png"} alt="Fresh Guru Logo" className="w-40 h-40 object-contain shrink-0 drop-shadow-md" />
          <div>
            <div className="text-2xl font-black text-white tracking-wider logo-font">
              FRESH <span className="text-emerald-400 font-extrabold">GURO</span>
            </div>
            <p className="text-[9px] text-slate-300 uppercase tracking-[0.4em] font-black mt-0.5">
              ADMIN PORTAL
            </p>
          </div>
        </div>

        {/* Text at bottom left */}
        <div className="relative z-10 max-w-lg mb-4">
          <h1 className="text-5xl xl:text-6xl font-extrabold text-white leading-[1.1] mb-4 tracking-tight">
            Farm-fresh produce,<br/>
            <span className="text-emerald-400 italic font-bold">delivered daily.</span>
          </h1>
          <p className="text-slate-300 text-[17px] mt-6 font-medium leading-relaxed max-w-md">
            Manage your premium vegetable logistics from harvest to doorstep.
          </p>
        </div>
      </div>

      {/* Right Half - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 xl:p-20 relative">
        <div className="w-full max-w-[440px]">
          <div className="mb-10">
            <p className="text-[#006e2f] text-xs font-bold uppercase tracking-[0.15em] mb-3">Welcome Back</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight leading-tight">
              Sign in to manage today's harvest
            </h2>
            <p className="text-slate-500 text-[15px] mt-4 leading-relaxed">
              Enter your credentials to access the Fresh Guro admin portal.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 animate-shake">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <p className="text-xs font-semibold leading-tight">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Email Address</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Mail className="h-[18px] w-[18px] text-slate-400 group-focus-within:text-[#006e2f] transition-colors" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl text-[15px] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-[#006e2f]/10 focus:border-[#006e2f] transition-all shadow-sm hover:border-slate-300"
                  placeholder="admin@freshguru.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Password</label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-[18px] w-[18px] text-slate-400 group-focus-within:text-[#006e2f] transition-colors" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-11 pr-12 py-3.5 bg-white border border-slate-200 rounded-2xl text-[15px] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-4 focus:ring-[#006e2f]/10 focus:border-[#006e2f] transition-all shadow-sm hover:border-slate-300"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between py-1">
              <label className="flex items-center group cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-[#006e2f] focus:ring-[#006e2f] transition-all cursor-pointer" 
                />
                <span className="ml-2.5 text-[14px] text-slate-500 font-medium group-hover:text-slate-700 transition-colors">Remember me</span>
              </label>
              <button 
                type="button" 
                onClick={() => {
                  setForgotEmail(email);
                  setForgotStatus('');
                  setShowForgotModal(true);
                }}
                className="text-[14px] font-bold text-[#006e2f] hover:text-[#1a4d2e] transition-colors"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={`w-full py-4 bg-[#006e2f] text-white rounded-2xl font-bold text-[15px] shadow-[0_8px_16px_rgba(0,110,47,0.2)] hover:shadow-[0_12px_20px_rgba(0,110,47,0.3)] hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 group ${isLoading ? 'opacity-70 cursor-not-allowed' : ''} mt-4`}
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Sign In to Portal
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-lg font-bold text-slate-900">Reset Password</h3>
              <button onClick={() => setShowForgotModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-8">
              {forgotStatus === 'success' ? (
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <h4 className="text-xl font-bold text-slate-900">Email Sent!</h4>
                  <p className="text-slate-500 text-sm">
                    We've sent a password reset link to <span className="font-bold text-slate-700">{forgotEmail}</span>. Please check your inbox (or Ethereal console in dev mode).
                  </p>
                  {resetLink && (
                    <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-xl text-left">
                      <p className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Dev Mode Reset Link:</p>
                      <a href={resetLink} target="_blank" rel="noopener noreferrer" className="text-emerald-600 text-xs font-bold break-all hover:underline">
                        {resetLink}
                      </a>
                    </div>
                  )}
                  <button
                    onClick={() => setShowForgotModal(false)}
                    className="w-full mt-4 py-3 bg-[#006e2f] text-white rounded-xl font-bold hover:bg-[#1a4d2e] transition-colors"
                  >
                    Back to Login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleForgotPassword} className="space-y-6">
                  <p className="text-slate-500 text-sm">
                    Enter your email address and we'll send you a link to reset your password.
                  </p>

                  {forgotStatus && forgotStatus !== 'success' && (
                    <div className="p-3 bg-red-50 text-red-600 text-sm font-semibold rounded-xl flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      {forgotStatus}
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Email Address</label>
                    <div className="relative group">
                      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                        <Mail className="h-[18px] w-[18px] text-slate-400 group-focus-within:text-[#006e2f]" />
                      </div>
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="block w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#006e2f]/20 focus:border-[#006e2f]"
                        placeholder="admin@freshguru.com"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isForgotLoading || !forgotEmail}
                    className={`w-full py-3.5 bg-[#006e2f] text-white rounded-xl font-bold flex items-center justify-center gap-2 ${isForgotLoading ? 'opacity-70' : 'hover:bg-[#1a4d2e]'} transition-colors`}
                  >
                    {isForgotLoading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      'Send Reset Link'
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </>
  );
};

export default Login;
