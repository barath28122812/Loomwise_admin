import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthContext.jsx';
import './Login.css';

export default function Login({ redirectTo = '/admin', onSuccess }) {
  const { login, configured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');

  useEffect(() => {
    document.title = 'Loomwise | Sign In';
    return () => {
      document.title = 'Loomwise Admin';
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setForgotMessage('');
    if (submitting) return;
    // Read the fields themselves: a password manager can fill them without telling React.
    const form = new FormData(e.currentTarget);
    const emailValue = String(form.get('email') || '').trim();
    const passwordValue = String(form.get('password') || '');
    if (!emailValue || !passwordValue) {
      setError(!emailValue && !passwordValue ? 'Enter your email and password.' : !emailValue ? 'Enter your email.' : 'Enter your password.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await login({ email: emailValue, password: passwordValue });
      onSuccess?.(redirectTo);
    } catch (err) {
      setError(err?.message || 'Invalid email or password');
    } finally {
      setSubmitting(false);
    }
  };

  const message = error || (configured ? '' : 'Admin account is not set up. Run npm run set-admin');

  return (
    <div className="login-page">
      <div className="login-left" aria-hidden="true">
        <div className="login-left__shape login-left__shape--a" />
        <div className="login-left__shape login-left__shape--b" />
        <div className="login-left__shape login-left__shape--c" />
        <div className="login-left__content">
          <div className="login-left__brand">
            <img src="/logo.png" alt="" className="login-left__logo" />
            <span className="login-left__name">Loomwise</span>
          </div>
          <p className="login-left__tagline">Let your brand do the talking</p>
        </div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div className="login-brand">
            <img src="/logo.png" alt="Loomwise logo" className="login-brand__logo" />
            <span className="login-brand__name">Loomwise</span>
          </div>

          <h1 className="login-title">Loomwise Team Access</h1>
          <p className="login-subtitle">Keep the Loomwise experience consistent, premium, and on schedule.</p>

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className="login-field">
              <label className="login-label" htmlFor="login-email">Email <span className="login-required">*</span></label>
              <input
                id="login-email"
                name="email"
                required
                className="login-input"
                type="email"
                placeholder="Enter email"
                autoComplete="username"
                value={email}
                onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }}
              />
            </div>

            <div className="login-field">
              <label className="login-label" htmlFor="login-password">Password <span className="login-required">*</span></label>
              <div className="login-password-wrap">
                <input
                  id="login-password"
                  name="password"
                  required
                  className="login-input login-input--password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (error) setError(''); }}
                />
                <button
                  type="button"
                  className="login-eye"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                    </svg>
                  ) : (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="login-row">
              <button
                type="button"
                className="login-forgot"
                onClick={() => setForgotMessage('Please contact your administrator')}
              >
                Forgot Password?
              </button>
            </div>

            {forgotMessage && <p className="login-info" role="status">{forgotMessage}</p>}

            <button
              type="submit"
              className="login-submit login-submit--active"
              disabled={submitting}
            >
              {submitting ? <span className="login-spinner" aria-hidden="true" /> : null}
              <span>{submitting ? 'Logging in...' : 'Login'}</span>
            </button>

            {message && <p className="login-error" role="alert">{message}</p>}
          </form>
        </div>
      </div>
    </div>
  );
}
