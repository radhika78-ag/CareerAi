import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import Button from '../components/common/Button';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { loginWithBackend, addToast } = useApp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [forgotOpen, setForgotOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next = {};
    if (!email.trim()) next.email = 'Please enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Please enter your password.';
    else if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await loginWithBackend({ email: email.trim(), password });
      addToast('Signed in successfully!', 'success');
      navigate('/dashboard');
    } catch (err) {
      setErrors({
        password:
          err.message ||
          'Unable to reach the server. Make sure the backend is running and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      heading="Welcome back to CareerAI."
      subheading="Build Your Resume. Discover Your Potential. Get Career-Ready. Pick up right where you left off in your career workspace."
    >
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-extrabold text-brand-plum">Sign in</h2>
          <p className="text-xs text-brand-muted mt-1">
            Enter your account credentials to access your personal workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-brand-plum mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrors((p) => ({ ...p, email: '' }));
                }}
                placeholder="you@university.edu"
                className={`w-full pl-10 pr-3 py-2.5 text-sm rounded-[11px] border bg-brand-blush/35 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-soft transition-all ${
                  errors.email ? 'border-brand-error' : 'border-brand-border focus:border-brand-primary'
                }`}
              />
            </div>
            {errors.email && <p className="text-xs text-brand-error mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-plum mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrors((p) => ({ ...p, password: '' }));
                }}
                placeholder="Enter your password"
                className={`w-full pl-10 pr-10 py-2.5 text-sm rounded-[11px] border bg-brand-blush/35 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-soft transition-all ${
                  errors.password ? 'border-brand-error' : 'border-brand-border focus:border-brand-primary'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-plum"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-brand-error mt-1">{errors.password}</p>}
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex items-center gap-2 text-brand-text cursor-pointer select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="rounded border-brand-soft text-brand-primary focus:ring-brand-soft accent-[#D65D8B]"
              />
              Remember me
            </label>
            <button
              type="button"
              onClick={() => {
                setForgotOpen(true);
                addToast('Password reset flow will connect to the backend API later.', 'info');
              }}
              className="font-semibold text-brand-deep hover:text-brand-primary"
            >
              Forgot password?
            </button>
          </div>

          {forgotOpen && (
            <div className="p-3 rounded-xl bg-brand-light/70 border border-brand-soft text-xs text-brand-deep">
              Demo note: Email-based password reset will be enabled once connected to the Express
              authentication service.
            </div>
          )}

          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            Sign In to Workspace
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <div className="pt-2 border-t border-brand-border text-center text-xs text-brand-muted">
          New to CareerAI?{' '}
          <Link to="/signup" className="font-bold text-brand-deep hover:text-brand-primary">
            Create an account
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
