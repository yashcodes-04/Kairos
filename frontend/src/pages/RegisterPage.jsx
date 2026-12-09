import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { isStrongPassword, PASSWORD_REQUIREMENT_MESSAGE } from '../services/passwordRules';
import PasswordChecklist from '../components/PasswordChecklist';
import ConstellationBackdrop from '../components/ConstellationBackdrop';
import { COLLEGE_SUGGESTIONS, COURSE_SUGGESTIONS } from '../services/academicOptions';
import { Home, Briefcase, ArrowRight, Check, Loader2 } from 'lucide-react';

const ROLE_OPTIONS = [
  {
    value: 'Student',
    label: "I'm a student",
    sublabel: 'Find part-time opportunities',
    icon: Home,
  },
  {
    value: 'Recruiter',
    label: "I'm a recruiter",
    sublabel: 'Hire talented students',
    icon: Briefcase,
  },
];

const WELCOME_COPY_BY_ROLE = {
  Student: {
    eyebrow: 'THE RIGHT MOMENT FOR WORK',
    headlineLine1: 'More than a job.',
    headlineLine2: 'A better fit.',
    intro: (
      <>
        <strong>Kairos</strong> means the right moment. We make it easier for students to build experience and for employers to find reliable, motivated talent.
      </>
    ),
    trustNote: 'Flexible opportunities, meaningful growth',
  },
  Recruiter: {
    eyebrow: 'DISCOVER VERIFIED CAMPUS TALENT',
    headlineLine1: 'Hire top student talent.',
    headlineLine2: 'Build your team.',
    intro: (
      <>
        <strong>Kairos</strong> helps hiring teams meet skilled students ready to contribute—inspect verified skill portfolios, shortlist faster, and hire with confidence.
      </>
    ),
    trustNote: 'Verified student portfolios, streamlined hiring',
  },
};

export default function RegisterPage() {
  const [role, setRole] = useState('Student');
  const [hasSwitchedRole, setHasSwitchedRole] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [termsAgreed, setTermsAgreed] = useState(false);

  // Student specific
  const [college, setCollege] = useState('');
  const [course, setCourse] = useState('');
  const [availability, setAvailability] = useState('');

  // Recruiter specific
  const [company, setCompany] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [industry, setIndustry] = useState('');

  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

  const handleRoleChange = (nextRole) => {
    if (nextRole !== role) {
      setHasSwitchedRole(true);
    }
    setRole(nextRole);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setIsError(false);

    if (!fullName || !email || !password) {
      setIsError(true);
      setMessage('Please complete all required fields.');
      return;
    }

    if (!isValidEmail(email)) {
      setIsError(true);
      setMessage('Email must contain @ and a dot after it.');
      return;
    }

    if (!isStrongPassword(password)) {
      setIsError(true);
      setMessage(PASSWORD_REQUIREMENT_MESSAGE);
      return;
    }

    if (!termsAgreed) {
      setIsError(true);
      setMessage('Please agree to the Terms of Service to continue.');
      return;
    }

    if (role === 'Student' && (!college || !course || !availability)) {
      setIsError(true);
      setMessage('Please complete your student profile fields.');
      return;
    }

    if (role === 'Recruiter' && (!company || !jobTitle || !industry)) {
      setIsError(true);
      setMessage('Please complete your company profile fields.');
      return;
    }

    const payload = {
      name: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      college: college.trim(),
      course: course.trim(),
      availability,
      company: company.trim(),
      jobTitle: jobTitle.trim(),
      industry,
    };

    setLoading(true);
    try {
      const account = await api.register(payload);
      login(account);
      setIsError(false);
      setMessage('Account created! Opening your workspace...');

      setTimeout(() => {
        navigate(role === 'Recruiter' ? '/recruiter?tab=about' : '/student');
      }, 700);
    } catch (err) {
      setIsError(true);
      setMessage(err.message || 'Could not connect to the server.');
    } finally {
      setLoading(false);
    }
  };

  const welcomeCopy = WELCOME_COPY_BY_ROLE[role] || WELCOME_COPY_BY_ROLE.Student;

  return (
    <MotionConfig reducedMotion="user">
      <main className="login-page register-page">
        {/* Left Welcome Panel */}
        <section className="welcome-panel">
          <ConstellationBackdrop />

          <Link className="brand register-brand" to="/login">
            <img src={`${import.meta.env.BASE_URL}favicon.png`} alt="Kairos" className="brand-logo-img" />
            <span>Kairos<span className="brand-dot">.</span></span>
          </Link>

          <div className="welcome-copy">
            <AnimatePresence mode="wait">
              <motion.div
                key={role}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -8, transition: { duration: 0.16, ease: 'easeIn' } }}
              >
                <motion.p
                  className="eyebrow"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.38, delay: hasSwitchedRole ? 0 : 0.08 }}
                >
                  {welcomeCopy.eyebrow}
                </motion.p>
                <motion.h1
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.44, delay: hasSwitchedRole ? 0.04 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                >
                  {welcomeCopy.headlineLine1}
                  <br />
                  {welcomeCopy.headlineLine2}
                </motion.h1>
                <motion.p
                  className="intro"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.42, delay: hasSwitchedRole ? 0.08 : 0.38, ease: 'easeOut' }}
                >
                  {welcomeCopy.intro}
                </motion.p>
              </motion.div>
            </AnimatePresence>
          </div>

          <motion.div
            className="connection-card"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.46, delay: 0.54, ease: 'easeOut' }}
          >
            <p className="connection-label">ONE PLACE. THE RIGHT CONNECTION.</p>
            <div className="connection-flow">
              <span>
                <b>1</b>Share what you need
              </span>
              <i>→</i>
              <span>
                <b>2</b>Meet your match
              </span>
              <i>→</i>
              <span>
                <b>3</b>Make it happen
              </span>
            </div>
            <p className="trust-note">
              <span><Check size={14} /></span> {welcomeCopy.trustNote}
            </p>
          </motion.div>
        </section>

        {/* Right Form Panel */}
        <section className="form-panel register-form-panel">
          <div className="form-box">
            <p className="small-heading">GET STARTED</p>
            <h2>Create your account</h2>
            <p className="form-intro">Tell us a little about yourself.</p>

            <LayoutGroup id="register-role-toggle">
              <div className="role-options register-role-options" role="group" aria-label="Choose account type">
                {ROLE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const isSelected = role === option.value;
                  return (
                    <button
                      key={option.value}
                      className={`role-card register-role-card ${isSelected ? 'selected' : ''}`}
                      type="button"
                      onClick={() => handleRoleChange(option.value)}
                      aria-pressed={isSelected}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="registerRoleHighlight"
                          className="register-role-highlight"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          aria-hidden="true"
                        />
                      )}
                      <span className="role-icon">
                        <Icon size={16} />
                      </span>
                      <span className="register-role-copy">
                        <strong>{option.label}</strong>
                        <small>{option.sublabel}</small>
                      </span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>

            <form onSubmit={handleSubmit} noValidate>
              <label htmlFor="fullName">Full name</label>
              <input
                id="fullName"
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />

              <label htmlFor="registerEmail">Email address</label>
              <input
                id="registerEmail"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              {/* Student Specific Fields */}
              {role === 'Student' && (
                <div id="studentFields" className="role-fields">
                  <label htmlFor="college">College or university</label>
                  <input
                    id="college"
                    name="college"
                    type="text"
                    list="collegeSuggestions"
                    autoComplete="on"
                    placeholder="Example: Delhi University"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                    required
                  />
                  <datalist id="collegeSuggestions">
                    {COLLEGE_SUGGESTIONS.map((option) => <option key={option} value={option} />)}
                  </datalist>

                  <div className="two-fields">
                    <div>
                      <label htmlFor="course">Course / degree</label>
                      <input
                        id="course"
                        name="course"
                        type="text"
                        list="courseSuggestions"
                        autoComplete="on"
                        placeholder="Example: BCA"
                        value={course}
                        onChange={(e) => setCourse(e.target.value)}
                        required
                      />
                      <datalist id="courseSuggestions">
                        {COURSE_SUGGESTIONS.map((option) => <option key={option} value={option} />)}
                      </datalist>
                    </div>
                    <div>
                      <label htmlFor="availability">Availability</label>
                      <select
                        id="availability"
                        value={availability}
                        onChange={(e) => setAvailability(e.target.value)}
                        required
                      >
                        <option value="" disabled>
                          Choose
                        </option>
                        <option value="Weekdays">Weekdays</option>
                        <option value="Weekends">Weekends</option>
                        <option value="Both">Both</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Recruiter Specific Fields */}
              {role === 'Recruiter' && (
                <div id="recruiterFields" className="role-fields">
                  <label htmlFor="company">Company name</label>
                  <input
                    id="company"
                    type="text"
                    placeholder="Example: Bright Café"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    required
                  />

                  <div className="two-fields">
                    <div>
                      <label htmlFor="jobTitle">Your job title</label>
                      <input
                        id="jobTitle"
                        type="text"
                        placeholder="Example: Manager"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="industry">Industry</label>
                      <select
                        id="industry"
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        required
                      >
                        <option value="" disabled>
                          Choose
                        </option>
                        <option value="Food & hospitality">Food & hospitality</option>
                        <option value="Retail">Retail</option>
                        <option value="Education">Education</option>
                        <option value="Technology">Technology</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <label htmlFor="registerPassword">Create password</label>
              <div className="password-input">
                <input
                  id="registerPassword"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a strong password"
                  aria-describedby="registerPasswordRules"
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
              <PasswordChecklist password={password} id="registerPasswordRules" />

              <label className="checkbox-label" htmlFor="terms">
                <input
                  id="terms"
                  type="checkbox"
                  checked={termsAgreed}
                  onChange={(e) => setTermsAgreed(e.target.checked)}
                  required
                />
                <span>
                  I agree to the <a href="#terms" onClick={(e) => e.preventDefault()}>Terms of Service</a> and{' '}
                  <a href="#privacy" onClick={(e) => e.preventDefault()}>Privacy Policy</a>.
                </span>
              </label>

              <motion.button
                className="sign-in-button register-submit-btn"
                type="submit"
                disabled={loading}
                whileHover={loading ? undefined : { scale: 1.02, boxShadow: '0 10px 24px rgba(23, 107, 89, 0.28)' }}
                whileTap={loading ? undefined : { scale: 0.98 }}
                transition={{ type: 'spring', stiffness: 450, damping: 28 }}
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
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <>
                      <span>Create account</span>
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
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          </div>
        </section>
      </main>
    </MotionConfig>
  );
}
