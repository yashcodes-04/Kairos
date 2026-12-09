import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { isStrongPassword, PASSWORD_REQUIREMENT_MESSAGE } from '../services/passwordRules';
import PasswordChecklist from '../components/PasswordChecklist';
import ConstellationBackdrop from '../components/ConstellationBackdrop';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'framer-motion';
import { Home, Briefcase, Eye, EyeOff, ArrowRight, UserCheck, GraduationCap, Users, KeyRound, X, Loader2 } from 'lucide-react';

const ROLE_OPTIONS = [
  {
    value: 'Student',
    title: "I'm a student",
    subtitle: 'Find part-time opportunities',
    icon: Home,
  },
  {
    value: 'Recruiter',
    title: "I'm a recruiter",
    subtitle: 'Hire talented students',
    icon: Briefcase,
  },
];

const WELCOME_COPY_BY_ROLE = {
  Student: {
    eyebrow: 'THE RIGHT MOMENT FOR WORK',
    headlineTop: 'Work that fits',
    headlineBottom: 'around your life.',
    introLead: 'Kairos',
    introBody:
      ' means the right moment. We connect students who need flexible work with trusted local employers looking for capable people.',
    trustNote: 'Built for students and verified employers',
  },
  Recruiter: {
    eyebrow: 'DISCOVER VERIFIED CAMPUS TALENT',
    headlineTop: 'Hire top student talent.',
    headlineBottom: 'Build your team.',
    introLead: 'Kairos',
    introBody:
      ' helps hiring teams meet skilled students ready to contribute—review portfolios, shortlist faster, and hire with confidence.',
    trustNote: 'Verified student portfolios, streamlined hiring',
  },
};

export default function LoginPage() {
  const [role, setRole] = useState('Student');
  const [hasSwitchedRole, setHasSwitchedRole] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [company, setCompany] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);

  // Forgot Password State
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotRole, setForgotRole] = useState('Student');
  const [forgotEmail, setForgotEmail] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmNewPass, setConfirmNewPass] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState('');
  const [forgotError, setForgotError] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

  const handleRoleSelect = (nextRole, clearError = false) => {
    if (nextRole !== role) {
      setHasSwitchedRole(true);
    }
    setRole(nextRole);
    setMessage('');
    if (clearError) {
      setIsError(false);
    }
  };

  const handleFillDemo = (demoRole, demoEmail, demoPass, demoCompany = '') => {
    handleRoleSelect(demoRole, true);
    setEmail(demoEmail);
    setPassword(demoPass);
    setCompany(demoCompany);
    setDemoOpen(false);
  };

  const activeCopy = WELCOME_COPY_BY_ROLE[role] || WELCOME_COPY_BY_ROLE.Student;

  const handleOpenForgot = (e) => {
    e?.preventDefault();
    setForgotRole(role);
    setForgotEmail(email);
    setNewPass('');
    setConfirmNewPass('');
    setForgotMessage('');
    setForgotError(false);
    setForgotOpen(true);
  };

  const handleCloseForgot = () => {
    setForgotOpen(false);
    setForgotMessage('');
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setForgotMessage('');
    setForgotError(false);

    if (!forgotEmail.trim() || !newPass || !confirmNewPass) {
      setForgotError(true);
      setForgotMessage('Please enter your registered email and new password.');
      return;
    }

    if (!isValidEmail(forgotEmail)) {
      setForgotError(true);
      setForgotMessage('Email must contain @ and a dot after it.');
      return;
    }

    if (!isStrongPassword(newPass)) {
      setForgotError(true);
      setForgotMessage(PASSWORD_REQUIREMENT_MESSAGE);
      return;
    }

    if (newPass !== confirmNewPass) {
      setForgotError(true);
      setForgotMessage('New passwords do not match. Please re-type carefully.');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await api.changePassword({
        email: forgotEmail.trim(),
        role: forgotRole,
        newPassword: newPass,
        confirmPassword: confirmNewPass,
      });

      setForgotError(false);
      setForgotMessage(res.message || 'Password reset successfully!');
      setEmail(forgotEmail.trim());
      setRole(forgotRole);
      setPassword('');

      setTimeout(() => {
        setForgotOpen(false);
        setMessage('Password reset successfully! Please sign in with your new password.');
        setIsError(false);
      }, 1500);
    } catch (err) {
      setForgotError(true);
      setForgotMessage(err.message || 'Could not reset password.');
    } finally {
      setForgotLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setIsError(false);

    if (!email.trim() || !password.trim() || (role === 'Recruiter' && !company.trim())) {
      setIsError(true);
      setMessage('Please enter all required login details.');
      return;
    }

    if (!isValidEmail(email)) {
      setIsError(true);
      setMessage('Email must contain @ and a dot after it.');
      return;
    }

    setLoading(true);
    try {
      const account = await api.login({
        email: email.trim(),
        password,
        role,
        company: company.trim(),
      });

      login(account);
      setIsError(false);
      setMessage(`Welcome back, ${account.name}!`);

      setTimeout(() => {
        navigate(role === 'Recruiter' ? '/recruiter' : '/student');
      }, 500);
    } catch (err) {
      setIsError(true);
      setMessage(err.message || 'Could not connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
    <main className="login-page auth-animated-page">
      <div className="auth-controls">
        <div className="demo-menu">
          <button type="button" className="demo-menu-trigger" onClick={() => setDemoOpen((open) => !open)} aria-expanded={demoOpen} aria-controls="demo-accounts">
            <Users size={15} /> Demo accounts
          </button>
          {demoOpen && <div id="demo-accounts" className="demo-menu-panel">
            <button type="button" onClick={() => handleFillDemo('Student', 'rahul@example.com', 'password123')}><GraduationCap size={14} /><span>Rahul<span>Student</span></span></button>
            <button type="button" onClick={() => handleFillDemo('Recruiter', 'gurpreet@tech.example', 'password123', 'Spy Tech')}><Briefcase size={14} /><span>Spy Tech<span>Recruiter</span></span></button>
          </div>}
        </div>
      </div>

      {/* Left Welcome Panel */}
      <section className="welcome-panel">
        <ConstellationBackdrop />

        <Link className="brand register-brand" to="/" aria-label="Go to Kairos landing page" onClick={(event) => { event.preventDefault(); window.location.hash = '/'; }}>
          <img src={`${import.meta.env.BASE_URL}favicon.png`} alt="Kairos" className="brand-logo-img" />
          <span>Kairos<span className="brand-dot">.</span></span>
        </Link>

        <div className="welcome-copy">
          <AnimatePresence mode="wait">
            <motion.div
              key={role}
              exit={{ opacity: 0, y: -8, transition: { duration: 0.18, ease: 'easeIn' } }}
            >
              <motion.p
                className="eyebrow"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: hasSwitchedRole ? 0 : 0.08, ease: 'easeOut' }}
              >
                {activeCopy.eyebrow}
              </motion.p>
              <motion.h1
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: hasSwitchedRole ? 0.05 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {activeCopy.headlineTop}
                <br />
                {activeCopy.headlineBottom}
              </motion.h1>
              <motion.p
                className="intro"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: hasSwitchedRole ? 0.1 : 0.38, ease: 'easeOut' }}
              >
                <strong>{activeCopy.introLead}</strong>
                {activeCopy.introBody}
              </motion.p>
            </motion.div>
          </AnimatePresence>
        </div>

        <motion.div
          className="connection-card"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.54, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="connection-label">HOW KAIROS WORKS</p>
          <div className="connection-flow">
            <span>
              <b>1</b>Create your profile
            </span>
            <i>→</i>
            <span>
              <b>2</b>Find the right match
            </span>
            <i>→</i>
            <span>
              <b>3</b>Start with confidence
            </span>
          </div>
          <AnimatePresence mode="wait">
            <motion.p
              key={`trust-${role}`}
              className="trust-note"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <span><UserCheck size={14} /></span> {activeCopy.trustNote}
            </motion.p>
          </AnimatePresence>
        </motion.div>
      </section>

      {/* Right Form Panel */}
      <section className="form-panel">
        <div className="form-box">
          <p className="small-heading">WELCOME BACK</p>
          <h2>Sign in to Kairos</h2>
          <p className="form-intro">Choose how you want to use Kairos.</p>

          <LayoutGroup id="login-role-toggle">
            <div className="role-options" role="group" aria-label="Choose account type">
              {ROLE_OPTIONS.map((option) => {
                const Icon = option.icon;
                const isSelected = role === option.value;
                return (
                  <button
                    key={option.value}
                    className={`role-card register-role-card ${isSelected ? 'selected' : ''}`}
                    type="button"
                    onClick={() => handleRoleSelect(option.value)}
                    aria-pressed={isSelected}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="loginRoleHighlight"
                        className="register-role-highlight"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        aria-hidden="true"
                      />
                    )}
                    <span className="role-icon">
                      <Icon size={16} />
                    </span>
                    <span className="register-role-copy">
                      <strong>{option.title}</strong>
                      <small>{option.subtitle}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>

          <form onSubmit={handleSubmit} noValidate>
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            {role === 'Recruiter' && (
              <div id="companyField">
                <label htmlFor="loginCompany">Company name</label>
                <input
                  id="loginCompany"
                  type="text"
                  placeholder="Enter your company name"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="password-row">
              <label htmlFor="password">Password</label>
              <button
                type="button"
                className="forgot-password-link"
                onClick={handleOpenForgot}
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  font: 'inherit',
                  fontSize: '13px',
                  color: 'var(--green)',
                  cursor: 'pointer',
                  textDecoration: 'underline'
                }}
              >
                Forgot password?
              </button>
            </div>
            <div className="password-input">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                id="showPassword"
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>

            <motion.button
              className="sign-in-button register-submit-btn"
              type="submit"
              disabled={loading}
              whileHover={loading ? undefined : { scale: 1.02, boxShadow: '0 10px 24px rgba(23, 107, 89, 0.28)' }}
              whileTap={loading ? undefined : { scale: 0.98 }}
              transition={{ type: 'spring', stiffness: 420, damping: 24 }}
            >
              <motion.span
                key={loading ? 'submitting' : 'idle'}
                className="register-submit-content"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="spin-icon" aria-hidden="true" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </motion.span>
            </motion.button>

            {message && (
              <p className={`message ${isError ? 'error-message' : ''}`} aria-live="polite">
                {message}
              </p>
            )}
          </form>

          <p className="signup-text">
            New to Kairos? <Link to="/register">Create an account</Link>
          </p>
        </div>
      </section>

      {/* Forgot / Reset Password Modal */}
      {forgotOpen && (
        <div className="chat-modal-backdrop" onClick={handleCloseForgot} style={{ zIndex: 1000, display: 'grid', placeItems: 'center', padding: '20px' }}>
          <div
            className="forgot-modal-box"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--line)',
              borderRadius: '16px',
              padding: '32px clamp(20px, 4vw, 36px)',
              maxWidth: '460px',
              width: '100%',
              boxShadow: '0 20px 45px rgba(0,0,0,0.22)',
              position: 'relative',
              animation: 'fadeUp 0.25s ease-out'
            }}
          >
            <button
              type="button"
              onClick={handleCloseForgot}
              style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                background: 'transparent',
                border: 'none',
                color: 'var(--muted)',
                cursor: 'pointer',
                padding: '6px',
                borderRadius: '6px',
                display: 'grid',
                placeItems: 'center'
              }}
              title="Close"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span style={{
                width: '36px',
                height: '36px',
                borderRadius: '50%',
                background: 'var(--light-green)',
                color: 'var(--green)',
                display: 'grid',
                placeItems: 'center'
              }}>
                <KeyRound size={18} />
              </span>
              <div>
                <p className="small-heading" style={{ margin: 0, fontSize: '10px' }}>ACCOUNT SECURITY</p>
                <h3 style={{ margin: 0, fontSize: '20px', fontFamily: '"Playfair Display", Georgia, serif', fontWeight: 700 }}>Reset Password</h3>
              </div>
            </div>

            <p style={{ color: 'var(--muted)', fontSize: '13px', margin: '4px 0 18px', lineHeight: 1.5 }}>
              Enter your registered email address to set and confirm your new password.
            </p>

            <form onSubmit={handleForgotSubmit} noValidate>
              <div className="role-options" style={{ marginBottom: '16px', gridTemplateColumns: '1fr 1fr' }} role="group" aria-label="Account type">
                <button
                  type="button"
                  className={`role-card ${forgotRole === 'Student' ? 'selected' : ''}`}
                  onClick={() => { setForgotRole('Student'); setForgotMessage(''); }}
                  style={{ padding: '8px 12px' }}
                >
                  <Home size={14} /> <strong>Student</strong>
                </button>
                <button
                  type="button"
                  className={`role-card ${forgotRole === 'Recruiter' ? 'selected' : ''}`}
                  onClick={() => { setForgotRole('Recruiter'); setForgotMessage(''); }}
                  style={{ padding: '8px 12px' }}
                >
                  <Briefcase size={14} /> <strong>Recruiter</strong>
                </button>
              </div>

              <label htmlFor="forgotEmail">Registered Email</label>
              <input
                id="forgotEmail"
                type="email"
                placeholder="you@example.com"
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                required
              />

              <label htmlFor="newPass">New Password</label>
              <div className="password-input">
                <input
                  id="newPass"
                  type={showNewPass ? 'text' : 'password'}
                  placeholder="Create a strong password"
                  aria-describedby="newPassRules"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  aria-label={showNewPass ? 'Hide password' : 'Show password'}
                >
                  {showNewPass ? 'Hide' : 'Show'}
                </button>
              </div>
              <PasswordChecklist password={newPass} id="newPassRules" />

              <label htmlFor="confirmNewPass">Confirm New Password</label>
              <div className="password-input">
                <input
                  id="confirmNewPass"
                  type={showConfirmPass ? 'text' : 'password'}
                  placeholder="Re-enter new password"
                  value={confirmNewPass}
                  onChange={(e) => setConfirmNewPass(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass(!showConfirmPass)}
                  aria-label={showConfirmPass ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPass ? 'Hide' : 'Show'}
                </button>
              </div>

              <button className="sign-in-button" type="submit" disabled={forgotLoading} style={{ marginTop: '16px' }}>
                {forgotLoading ? 'Updating password...' : 'Update password'}
              </button>

              {forgotMessage && (
                <p className={`message ${forgotError ? 'error-message' : ''}`} style={{ marginTop: '12px' }} aria-live="polite">
                  {forgotMessage}
                </p>
              )}
            </form>
          </div>
        </div>
      )}
    </main>
    </MotionConfig>
  );
}
