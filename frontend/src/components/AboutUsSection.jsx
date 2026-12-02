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
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Users,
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
  const [companyName, setCompanyName] = useState(() => aboutUs?.companyName || '');
  const [companyAddress, setCompanyAddress] = useState(() => aboutUs?.companyAddress || '');
  const [instagramHandle, setInstagramHandle] = useState(() => aboutUs?.instagramHandle || '');
  const [companyEmail, setCompanyEmail] = useState(() => aboutUs?.companyEmail || '');
  const [about, setAbout] = useState(() => aboutUs?.about || '');
  const [managers, setManagers] = useState(() =>
    Array.isArray(aboutUs?.managers) && aboutUs.managers.length
      ? aboutUs.managers.map((m) => ({ name: m.name || '', email: m.email || '' }))
      : [{ name: '', email: '' }]
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [isFeedbackError, setIsFeedbackError] = useState(false);

  const formRef = useRef(null);

  const isLocked = useMemo(() => Boolean(aboutUs?.submitted), [aboutUs?.submitted]);

  const handleManagerChange = useCallback((index, field, value) => {
    setManagers((prev) =>
      prev.map((manager, idx) => (idx === index ? { ...manager, [field]: value } : manager))
    );
    setErrors((prev) => {
      const key = `manager_${index}_${field}`;
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleAddManager = useCallback(() => {
    setManagers((prev) => [...prev, { name: '', email: '' }]);
  }, []);

  const handleRemoveManager = useCallback((index) => {
    setManagers((prev) => (prev.length > 1 ? prev.filter((_, idx) => idx !== index) : prev));
    setErrors({});
  }, []);

  const hasChanges = useMemo(() => {
    if (!aboutUs) return false;
    if (!isLocked) return true;
    const emailChanged = companyEmail.trim().toLowerCase() !== String(aboutUs.companyEmail || '').trim().toLowerCase();
    const prevManagers = Array.isArray(aboutUs.managers) ? aboutUs.managers : [];
    const managersChanged =
      managers.length !== prevManagers.length ||
      managers.some(
        (m, idx) =>
          m.name.trim() !== String(prevManagers[idx]?.name || '').trim() ||
          m.email.trim().toLowerCase() !== String(prevManagers[idx]?.email || '').trim().toLowerCase()
      );
    return emailChanged || managersChanged;
  }, [aboutUs, companyEmail, isLocked, managers]);

  const validate = useCallback(() => {
    const nextErrors = {};

    if (!isLocked) {
      if (!companyName.trim()) nextErrors.companyName = 'Company name is required.';
      if (!companyAddress.trim()) nextErrors.companyAddress = 'Company address is required.';
      if (!instagramHandle.trim()) nextErrors.instagramHandle = 'Official Instagram account is required.';
      if (!about.trim()) nextErrors.about = 'About section is required.';
    }

    if (!companyEmail.trim()) {
      nextErrors.companyEmail = 'Official company email address is required.';
    } else if (!EMAIL_REGEX.test(companyEmail.trim())) {
      nextErrors.companyEmail = 'Enter a valid official company email address.';
    }

    managers.forEach((manager, index) => {
      if (!manager.name.trim()) {
        nextErrors[`manager_${index}_name`] = 'Manager name is required.';
      }
      if (!manager.email.trim()) {
        nextErrors[`manager_${index}_email`] = 'Manager email ID is required.';
      } else if (!EMAIL_REGEX.test(manager.email.trim())) {
        nextErrors[`manager_${index}_email`] = 'Enter a valid manager email ID.';
      }
    });

    return nextErrors;
  }, [about, companyAddress, companyEmail, companyName, instagramHandle, isLocked, managers]);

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
        managers: managers.map((m) => ({
          name: m.name.trim(),
          email: m.email.trim().toLowerCase(),
        })),
      });
      setErrors({});
      setIsFeedbackError(false);
      setFeedback(
        isLocked
          ? 'Manager names and email IDs updated successfully.'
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
                <Lock size={11} /> Company info locked
              </>
            ) : (
              'All fields compulsory'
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
              <AtSign size={13} /> Official Instagram account <span className="about-us-required">*</span>
            </label>
            <input
              id="aboutInstagram"
              value={instagramHandle}
              onChange={(e) => {
                setInstagramHandle(e.target.value);
                if (errors.instagramHandle) setErrors((prev) => ({ ...prev, instagramHandle: '' }));
              }}
              placeholder="e.g. @spytech.official"
              readOnly={isLocked}
              disabled={isLocked}
              aria-invalid={Boolean(errors.instagramHandle)}
              required
            />
            {instagramUrl && isLocked && (
              <a className="about-us-insta-link" href={instagramUrl} target="_blank" rel="noreferrer">
                <ExternalLink size={11} /> {instagramHandle}
              </a>
            )}
            {errors.instagramHandle && <span className="about-us-field-error">{errors.instagramHandle}</span>}
          </div>
        </div>
      </div>

      <div className="about-us-subsection">
        <div className="about-us-subsection-header">
          <h2>
            <Users size={18} /> Manager(s) of the Company
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span className="about-us-editable-tag">
              <Pencil size={11} /> Editable anytime
            </span>
            <button
              type="button"
              className="about-us-add-manager-btn"
              onClick={handleAddManager}
            >
              <Plus size={13} /> Add manager
            </button>
          </div>
        </div>

        <div className="about-us-managers-list">
          {managers.map((manager, index) => (
            <div key={index} className="about-us-manager-row">
              <div className="about-us-field">
                <label htmlFor={`managerName-${index}`}>
                  Manager {index + 1} name <span className="about-us-required">*</span>
                </label>
                <input
                  id={`managerName-${index}`}
                  value={manager.name}
                  onChange={(e) => handleManagerChange(index, 'name', e.target.value)}
                  placeholder="e.g. Gurpreet Singh"
                  aria-invalid={Boolean(errors[`manager_${index}_name`])}
                  required
                />
                {errors[`manager_${index}_name`] && (
                  <span className="about-us-field-error">{errors[`manager_${index}_name`]}</span>
                )}
              </div>

              <div className="about-us-field">
                <label htmlFor={`managerEmail-${index}`}>
                  Manager {index + 1} email ID <span className="about-us-required">*</span>
                </label>
                <input
                  id={`managerEmail-${index}`}
                  type="email"
                  value={manager.email}
                  onChange={(e) => handleManagerChange(index, 'email', e.target.value)}
                  placeholder="e.g. manager@company.com"
                  aria-invalid={Boolean(errors[`manager_${index}_email`])}
                  required
                />
                {errors[`manager_${index}_email`] && (
                  <span className="about-us-field-error">{errors[`manager_${index}_email`]}</span>
                )}
              </div>

              {managers.length > 1 && (
                <button
                  type="button"
                  className="about-us-remove-manager-btn"
                  onClick={() => handleRemoveManager(index)}
                  title={`Remove manager ${index + 1}`}
                >
                  <Trash2 size={13} /> Remove
                </button>
              )}
            </div>
          ))}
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
              ? 'Save manager & email updates'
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
  const formKey = `${aboutUs?.submitted ? 'locked' : 'open'}-${aboutUs?.submittedAt || aboutUs?.updatedAt || aboutUs?.companyName || 'init'}`;

  return (
    <main className="recruiter-workspace-main">
      <section className="recruiter-page-hero">
        <div>
          <p className="small-heading">COMPANY PROFILE</p>
          <h1>About us</h1>
          <p>
            {isLocked
              ? 'Official company information is locked. You can update manager names and email IDs anytime.'
              : 'Fill in all compulsory company details to complete your registration and unlock your recruiter workspace.'}
          </p>
        </div>
        <div className={`about-us-status-pill ${isLocked ? 'locked' : 'pending'}`}>
          {isLocked ? (
            <>
              <Lock size={13} /> Locked · Managers & Emails Editable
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
              All fields below are compulsory after registration. Once submitted, only manager names and email IDs can be edited.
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
