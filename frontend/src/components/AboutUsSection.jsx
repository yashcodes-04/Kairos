import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  AtSign,
  Building2,
  ExternalLink,
  Lock,
  Mail,
  MapPin,
  Pencil,
  RefreshCw,
  Save,
  UserRound,
} from 'lucide-react';
import './AboutUsSection.css';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const buildInstagramUrl = (handle) => {
  const value = String(handle || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  const cleanHandle = value.replace(/^@/, '');
  return cleanHandle ? `https://instagram.com/${cleanHandle}` : '';
};

function AboutUsForm({ aboutUs, onSaveAboutUs, onGoToListings }) {
  const initialManager = Array.isArray(aboutUs?.managers) && aboutUs.managers.length
    ? aboutUs.managers[0]
    : { name: '', email: '' };

  const [companyName, setCompanyName] = useState(() => aboutUs?.companyName || '');
  const [companyAddress, setCompanyAddress] = useState(() => aboutUs?.companyAddress || '');
  const [instagramHandle, setInstagramHandle] = useState(() => aboutUs?.instagramHandle || '');
  const [companyEmail, setCompanyEmail] = useState(() => aboutUs?.companyEmail || '');
  const [about, setAbout] = useState(() => aboutUs?.about || '');
  const [managerName, setManagerName] = useState(() => initialManager?.name || '');
  const [managerEmail, setManagerEmail] = useState(() => initialManager?.email || '');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [isFeedbackError, setIsFeedbackError] = useState(false);

  const formRef = useRef(null);

  const isLocked = useMemo(() => Boolean(aboutUs?.submitted), [aboutUs?.submitted]);

  const hasChanges = useMemo(() => {
    if (!aboutUs) return false;
    if (!isLocked) return true;
    const prevManager = Array.isArray(aboutUs.managers) && aboutUs.managers.length
      ? aboutUs.managers[0]
      : { name: '', email: '' };
    const instagramChanged = instagramHandle.trim() !== String(aboutUs.instagramHandle || '').trim();
    const managerChanged =
      managerName.trim() !== String(prevManager?.name || '').trim() ||
      managerEmail.trim().toLowerCase() !== String(prevManager?.email || '').trim().toLowerCase();
    return instagramChanged || managerChanged;
  }, [aboutUs, instagramHandle, isLocked, managerEmail, managerName]);

  const validate = useCallback(() => {
    const nextErrors = {};

    if (!isLocked) {
      if (!companyName.trim()) nextErrors.companyName = 'Company name is required.';
      if (!companyAddress.trim()) nextErrors.companyAddress = 'Company address is required.';
      if (!companyEmail.trim()) {
        nextErrors.companyEmail = 'Official company email address is required.';
      } else if (!EMAIL_REGEX.test(companyEmail.trim())) {
        nextErrors.companyEmail = 'Enter a valid official company email address.';
      }
      if (!about.trim()) nextErrors.about = 'About section is required.';
    }

    if (!managerName.trim()) {
      nextErrors.managerName = 'Manager name is required.';
    }
    if (!managerEmail.trim()) {
      nextErrors.managerEmail = 'Manager email ID is required.';
    } else if (!EMAIL_REGEX.test(managerEmail.trim())) {
      nextErrors.managerEmail = 'Enter a valid manager email ID.';
    }

    return nextErrors;
  }, [about, companyAddress, companyEmail, companyName, isLocked, managerEmail, managerName]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFeedback('');
    setIsFeedbackError(false);

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setIsFeedbackError(true);
      setFeedback('Please complete all compulsory details correctly before submitting.');
      const firstInvalid = formRef.current?.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    setSaving(true);
    try {
      await onSaveAboutUs({
        companyName: companyName.trim(),
        companyAddress: companyAddress.trim(),
        instagramHandle: instagramHandle.trim(),
        companyEmail: companyEmail.trim().toLowerCase(),
        about: about.trim(),
        managers: [
          {
            name: managerName.trim(),
            email: managerEmail.trim().toLowerCase(),
          },
        ],
      });
      setErrors({});
      setIsFeedbackError(false);
      setFeedback(
        isLocked
          ? 'Manager details and Instagram account updated successfully.'
          : 'Company About Us profile submitted! Your workspace is now unlocked.'
      );
    } catch (err) {
      setIsFeedbackError(true);
      setFeedback(err.message || 'Could not save company About Us details.');
    } finally {
      setSaving(false);
    }
  };

  const instagramUrl = buildInstagramUrl(instagramHandle);

  return (
    <form ref={formRef} className="about-us-form" onSubmit={handleSubmit} noValidate>
      <div className="about-us-subsection">
        <div className="about-us-subsection-header">
          <h2>
            <Building2 size={18} /> Company Details
          </h2>
          <span className={isLocked ? 'about-us-lock-tag' : 'about-us-editable-tag'}>
            {isLocked ? (
              <>
                <Lock size={11} /> Company details locked · Instagram editable
              </>
            ) : (
              'Compulsory except Instagram'
            )}
          </span>
        </div>

        <div className="about-us-grid-two">
          <div className="about-us-field">
            <label htmlFor="aboutCompanyName">
              Name of the company <span className="about-us-required">*</span>
            </label>
            <input
              id="aboutCompanyName"
              value={companyName}
              onChange={(e) => {
                setCompanyName(e.target.value);
                if (errors.companyName) setErrors((prev) => ({ ...prev, companyName: '' }));
              }}
              placeholder="e.g. Spy Tech"
              readOnly={isLocked}
              disabled={isLocked}
              aria-invalid={Boolean(errors.companyName)}
              required
            />
            {errors.companyName && <span className="about-us-field-error">{errors.companyName}</span>}
          </div>

          <div className="about-us-field">
            <label htmlFor="aboutCompanyEmail">
              <Mail size={13} /> Official company email address <span className="about-us-required">*</span>
            </label>
            <input
              id="aboutCompanyEmail"
              type="email"
              value={companyEmail}
              onChange={(e) => {
                setCompanyEmail(e.target.value);
                if (errors.companyEmail) setErrors((prev) => ({ ...prev, companyEmail: '' }));
              }}
              placeholder="e.g. careers@company.com"
              readOnly={isLocked}
              disabled={isLocked}
              aria-invalid={Boolean(errors.companyEmail)}
              required
            />
            {errors.companyEmail && <span className="about-us-field-error">{errors.companyEmail}</span>}
          </div>
        </div>

        <div className="about-us-grid-two">
          <div className="about-us-field">
            <label htmlFor="aboutCompanyAddress">
              <MapPin size={13} /> Company address <span className="about-us-required">*</span>
            </label>
            <input
              id="aboutCompanyAddress"
              value={companyAddress}
              onChange={(e) => {
                setCompanyAddress(e.target.value);
                if (errors.companyAddress) setErrors((prev) => ({ ...prev, companyAddress: '' }));
              }}
              placeholder="e.g. SCO 42, Sector 17, Chandigarh"
              readOnly={isLocked}
              disabled={isLocked}
              aria-invalid={Boolean(errors.companyAddress)}
              required
            />
            {errors.companyAddress && <span className="about-us-field-error">{errors.companyAddress}</span>}
          </div>

          <div className="about-us-field">
            <label htmlFor="aboutInstagram">
              <AtSign size={13} /> Official Instagram account{' '}
              <span className="about-us-optional">(Optional · Editable)</span>
            </label>
            <input
              id="aboutInstagram"
              value={instagramHandle}
              onChange={(e) => setInstagramHandle(e.target.value)}
              placeholder="e.g. @spytech.official"
            />
            {instagramUrl && (
              <a className="about-us-insta-link" href={instagramUrl} target="_blank" rel="noreferrer">
                <ExternalLink size={11} /> {instagramHandle.trim()}
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="about-us-subsection">
        <div className="about-us-subsection-header">
          <h2>
            <UserRound size={18} /> Manager of the Company
          </h2>
          <span className="about-us-editable-tag">
            <Pencil size={11} /> Editable anytime
          </span>
        </div>

        <div className="about-us-manager-row">
          <div className="about-us-field">
            <label htmlFor="managerName">
              Manager name <span className="about-us-required">*</span>
            </label>
            <input
              id="managerName"
              value={managerName}
              onChange={(e) => {
                setManagerName(e.target.value);
                if (errors.managerName) setErrors((prev) => ({ ...prev, managerName: '' }));
              }}
              placeholder="e.g. Gurpreet Singh"
              aria-invalid={Boolean(errors.managerName)}
              required
            />
            {errors.managerName && (
              <span className="about-us-field-error">{errors.managerName}</span>
            )}
          </div>

          <div className="about-us-field">
            <label htmlFor="managerEmail">
              Manager email ID <span className="about-us-required">*</span>
            </label>
            <input
              id="managerEmail"
              type="email"
              value={managerEmail}
              onChange={(e) => {
                setManagerEmail(e.target.value);
                if (errors.managerEmail) setErrors((prev) => ({ ...prev, managerEmail: '' }));
              }}
              placeholder="e.g. manager@company.com"
              aria-invalid={Boolean(errors.managerEmail)}
              required
            />
            {errors.managerEmail && (
              <span className="about-us-field-error">{errors.managerEmail}</span>
            )}
          </div>
        </div>
      </div>

      <div className="about-us-subsection">
        <div className="about-us-subsection-header">
          <h2>About Section</h2>
          {isLocked && (
            <span className="about-us-lock-tag">
              <Lock size={11} /> Locked after submission
            </span>
          )}
        </div>

        <div className="about-us-field">
          <label htmlFor="aboutCompanyBio">
            About the company <span className="about-us-required">*</span>
          </label>
          <textarea
            id="aboutCompanyBio"
            value={about}
            onChange={(e) => {
              setAbout(e.target.value);
              if (errors.about) setErrors((prev) => ({ ...prev, about: '' }));
            }}
            placeholder="Describe your company's mission, work culture, and what students will learn..."
            readOnly={isLocked}
            disabled={isLocked}
            aria-invalid={Boolean(errors.about)}
            required
          />
          {errors.about && <span className="about-us-field-error">{errors.about}</span>}
        </div>
      </div>

      <div className="about-us-footer">
        <div>
          {feedback && (
            <p
              className={`about-us-feedback ${isFeedbackError ? 'error' : ''}`}
              aria-live="polite"
            >
              {feedback}
            </p>
          )}
        </div>

        <div className="about-us-footer-actions">
          {isLocked && onGoToListings && (
            <button
              type="button"
              className="about-us-secondary-btn"
              onClick={onGoToListings}
            >
              Go to My listings <ArrowRight size={14} />
            </button>
          )}

          <button
            type="submit"
            className="about-us-submit-btn"
            disabled={saving || (isLocked && !hasChanges)}
          >
            <Save size={15} />
            {saving
              ? 'Saving...'
              : isLocked
              ? 'Save updates'
              : 'Submit company details'}
          </button>
        </div>
      </div>
    </form>
  );
}

export default function AboutUsSection({
  aboutUs,
  loading,
  onSaveAboutUs,
  onGoToListings,
}) {
  const isLocked = Boolean(aboutUs?.submitted);
  const managerKey = `${aboutUs?.managers?.[0]?.name || ''}-${aboutUs?.managers?.[0]?.email || ''}`;
  const formKey = `${aboutUs?.submitted ? 'locked' : 'open'}-${aboutUs?.submittedAt || aboutUs?.updatedAt || aboutUs?.companyName || 'init'}-${managerKey}`;

  return (
    <main className="recruiter-workspace-main">
      <section className="recruiter-page-hero">
        <div>
          <p className="small-heading">COMPANY PROFILE</p>
          <h1>About us</h1>
          <p>
            {isLocked
              ? 'Official company information is locked. You can update manager details and your Instagram account anytime.'
              : 'Fill in all compulsory company details to complete your registration and unlock your recruiter workspace.'}
          </p>
        </div>
        <div className={`about-us-status-pill ${isLocked ? 'locked' : 'pending'}`}>
          {isLocked ? (
            <>
              <Lock size={13} /> Locked · Manager & Instagram Editable
            </>
          ) : (
            <>
              <AlertCircle size={13} /> Compulsory Setup Required
            </>
          )}
        </div>
      </section>

      {!loading && !isLocked && (
        <div className="about-us-onboarding-banner" role="status">
          <span className="about-us-onboarding-icon" aria-hidden="true">
            <Building2 size={18} />
          </span>
          <div>
            <strong>Complete your company About Us form to continue</strong>
            <p>
              All compulsory fields below must be filled after registration (Instagram is optional). Once submitted, only manager details and Instagram can be edited.
            </p>
          </div>
        </div>
      )}

      <section className="jobs-panel recruiter-standalone-card about-us-card">
        {loading || !aboutUs ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--muted)' }}>
            <RefreshCw size={22} className="spin-icon" style={{ marginBottom: '10px' }} />
            <p>Loading company details...</p>
          </div>
        ) : (
          <AboutUsForm
            key={formKey}
            aboutUs={aboutUs}
            onSaveAboutUs={onSaveAboutUs}
            onGoToListings={onGoToListings}
          />
        )}
      </section>
    </main>
  );
}
