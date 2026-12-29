import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import AuthLayout from '../layouts/AuthLayout';
import Button from '../components/common/Button';
import { useApp } from '../context/AppContext';

export default function SignupPage() {
  const navigate = useNavigate();
  const { signupWithBackend, addToast } = useApp();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    terms: false,
  });
  const [showPass, setShowPass] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const update = (field, value) => {
    setForm((p) => ({ ...p, [field]: value }));
    setErrors((p) => ({ ...p, [field]: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!form.email.trim()) next.email = 'Please enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Create a password.';
    else if (form.password.length < 6) next.password = 'Use at least 6 characters.';
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.';
    }
    if (!form.terms) next.terms = 'Please accept the terms and conditions.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await signupWithBackend({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      addToast('Account created successfully!', 'success');
      navigate('/dashboard');
    } catch (err) {
      if (err.status === 400 && err.details) {
        setErrors(err.details);
      } else {
        setErrors({
          email:
            err.message ||
            'Unable to reach the server. Please make sure the backend is running and try again.',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      heading="Build Your Resume. Discover Your Potential. Get Career-Ready."
      subheading="Create your private CareerAI workspace to build resumes, spot missing skills, and plan your target role."
    >
      <div className="space-y-5">
        <div>
          <h2 className="text-2xl font-extrabold text-brand-plum">Create account</h2>
          <p className="text-xs text-brand-muted mt-1">
            Start with a clean, private workspace tied to your account.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-brand-plum mb-1">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={form.fullName}
                onChange={(e) => update('fullName', e.target.value)}
                placeholder="Enter your full name"
                className={`w-full pl-10 pr-3 py-2.5 text-sm rounded-[11px] border bg-brand-blush/35 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-soft ${
                  errors.fullName ? 'border-brand-error' : 'border-brand-border focus:border-brand-primary'
                }`}
              />
            </div>
            {errors.fullName && <p className="text-xs text-brand-error mt-1">{errors.fullName}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-plum mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="you@university.edu"
                className={`w-full pl-10 pr-3 py-2.5 text-sm rounded-[11px] border bg-brand-blush/35 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-soft ${
                  errors.email ? 'border-brand-error' : 'border-brand-border focus:border-brand-primary'
                }`}
              />
            </div>
            {errors.email && <p className="text-xs text-brand-error mt-1">{errors.email}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-plum mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? 'text' : 'password'}
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                placeholder="At least 6 characters"
                className={`w-full pl-10 pr-10 py-2.5 text-sm rounded-[11px] border bg-brand-blush/35 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-soft ${
                  errors.password ? 'border-brand-error' : 'border-brand-border focus:border-brand-primary'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-brand-plum"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-brand-error mt-1">{errors.password}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-brand-plum mb-1">Confirm Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-brand-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPass ? 'text' : 'password'}
                value={form.confirmPassword}
                onChange={(e) => update('confirmPassword', e.target.value)}
                placeholder="Re-enter your password"
                className={`w-full pl-10 pr-3 py-2.5 text-sm rounded-[11px] border bg-brand-blush/35 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-soft ${
                  errors.confirmPassword ? 'border-brand-error' : 'border-brand-border focus:border-brand-primary'
                }`}
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-xs text-brand-error mt-1">{errors.confirmPassword}</p>
            )}
          </div>

          <div>
            <label className="inline-flex items-start gap-2 text-xs text-brand-text cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.terms}
                onChange={(e) => update('terms', e.target.checked)}
                className="mt-0.5 rounded border-brand-soft accent-[#D65D8B]"
              />
              <span>
                I agree to the sample Terms of Use and understand this frontend runs in demo mode.
              </span>
            </label>
            {errors.terms && <p className="text-xs text-brand-error mt-1">{errors.terms}</p>}
          </div>

          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            Create Free Account
            <ArrowRight className="w-4 h-4" />
          </Button>
        </form>

        <div className="pt-2 border-t border-brand-border text-center text-xs text-brand-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-bold text-brand-deep hover:text-brand-primary">
            Sign in
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
