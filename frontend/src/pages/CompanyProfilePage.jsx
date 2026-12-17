import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, AtSign, BriefcaseBusiness, Building2, ExternalLink, Mail, MapPin, RefreshCw, UserRound } from 'lucide-react';
import { Link, useParams, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';

const buildInstagramUrl = (handle) => {
  const value = String(handle || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  const cleanHandle = value.replace(/^@/, '');
  return cleanHandle ? `https://instagram.com/${cleanHandle}` : '';
};

const formatRolePay = (pay) => {
  const text = String(pay || '').trim();
  if (!text) return 'Pay: Not provided';
  if (text.startsWith('₹') || text.startsWith('Rs')) {
    return text.includes('hour') || text.includes('/hr') ? text : `${text}/hr`;
  }
  return `₹${text}/hr`;
};

export default function CompanyProfilePage() {
  const { recruiterId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [company, setCompany] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const handleBack = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (window.history.state && typeof window.history.state.idx === 'number' && window.history.state.idx > 0) {
      navigate(-1);
      return;
    }
    if (location.state?.from && typeof location.state.from === 'string' && location.state.from.startsWith('/')) {
      navigate(location.state.from);
      return;
    }
    navigate('/student');
  };

  const loadCompany = useCallback(() => {
    setLoading(true);
    setError('');
    api.getRecruiterCompanyProfile(recruiterId)
      .then(setCompany)
      .catch((requestError) => setError(requestError.message || 'Could not load this company.'))
      .finally(() => setLoading(false));
  }, [recruiterId]);

  useEffect(() => {
    loadCompany();
    const handleSync = () => loadCompany();
    window.addEventListener('kairos_profile_updated', handleSync);
    window.addEventListener('kairos_jobs_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('kairos_profile_updated', handleSync);
      window.removeEventListener('kairos_jobs_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [loadCompany]);

  const backLabel = location.state?.fromName ? `Back to ${location.state.fromName}` : 'Back to opportunities';

  const companyName = company?.company?.trim() || 'Company: Not provided';
  const industry = company?.industry?.trim() || 'Industry: Not provided';
  const aboutText = company?.about?.trim() || '';
  const companyAddress = company?.companyAddress?.trim() || '';
  const officialEmail = company?.companyEmail?.trim() || '';
  const instagramHandle = company?.instagramHandle?.trim() || '';
  const instagramUrl = buildInstagramUrl(instagramHandle);
  const managerName = company?.managerName?.trim() || company?.contactName?.trim() || 'Not provided';
  const managerRole = company?.managerName?.trim() ? 'Manager' : (company?.contactRole?.trim() || 'Manager');
  const managerEmail = company?.managerEmail?.trim() || company?.email?.trim() || '';
  const activeRoles = company?.activeRoles || [];

  return (
    <div className="dashboard-screen">
      <Navbar workspaceLabel="Company profile" />
      <main className="company-profile-page">
        <button
          type="button"
          className="back-to-jobs"
          onClick={handleBack}
          style={{ background: 'none', border: 'none', cursor: 'pointer', font: 'inherit', padding: 0 }}
        >
          <ArrowLeft size={16} /> {backLabel}
        </button>

        {loading ? (
          <div className="profile-loading">
            <RefreshCw className="spin-icon" size={25} />
            <p>Loading company profile...</p>
          </div>
        ) : error ? (
          <div className="profile-loading">
            <h1>Company unavailable</h1>
            <p>{error}</p>
            <button type="button" className="session-save-button" onClick={handleBack}>
              {backLabel}
            </button>
          </div>
        ) : (
          <>
            <section className="company-profile-hero">
              <div className="company-profile-logo">
                <Building2 size={34} />
              </div>
              <div>
                <p className="small-heading">COMPANY PROFILE</p>
                <h1>{companyName}</h1>
                <p>
                  {industry} · {activeRoles.length} live {activeRoles.length === 1 ? 'opportunity' : 'opportunities'}
                </p>
              </div>
            </section>

            <section className="company-profile-grid">
              <article className="profile-card">
                <p className="small-heading">ABOUT US</p>
                <h2>{company?.company?.trim() || 'Company details'}</h2>
                {aboutText ? (
                  <p className="profile-bio">{aboutText}</p>
                ) : (
                  <p className="profile-bio" style={{ fontStyle: 'italic' }}>
                    Company description has not been provided yet.
                  </p>
                )}

                {(companyAddress || officialEmail || instagramUrl) && (
                  <dl className="company-about-details">
                    {companyAddress && (
                      <div>
                        <dt><MapPin size={12} /> Company address</dt>
                        <dd>{companyAddress}</dd>
                      </div>
                    )}
                    {officialEmail && (
                      <div>
                        <dt><Mail size={12} /> Official company email</dt>
                        <dd><a href={`mailto:${officialEmail}`}>{officialEmail}</a></dd>
                      </div>
                    )}
                    {instagramUrl && (
                      <div>
                        <dt><AtSign size={12} /> Instagram</dt>
                        <dd>
                          <a href={instagramUrl} target="_blank" rel="noreferrer">
                            {instagramHandle} <ExternalLink size={12} />
                          </a>
                        </dd>
                      </div>
                    )}
                  </dl>
                )}

                <div className="company-contact">
                  <UserRound size={18} />
                  <div>
                    <strong>{managerName}</strong>
                    <span>{managerRole}</span>
                  </div>
                  <Mail size={17} />
                  {managerEmail ? (
                    <a href={`mailto:${managerEmail}`}>{managerEmail}</a>
                  ) : (
                    <span style={{ color: 'var(--muted)', fontStyle: 'italic' }}>Not provided</span>
                  )}
                </div>
              </article>

              <aside className="profile-card">
                <p className="small-heading">OPEN OPPORTUNITIES</p>
                <h2>Current roles</h2>
                <div className="company-role-list">
                  {activeRoles.length ? (
                    activeRoles.map((role) => (
                      <Link
                        key={role.id}
                        to={`/jobs/${role.id}`}
                        state={{ from: '/student', fromName: 'Job opportunities' }}
                      >
                        <BriefcaseBusiness size={16} />
                        <span>
                          <strong>{role.title || 'Role: Not provided'}</strong>
                          <small>
                            {role.type || 'Not provided'} · {role.hours ? role.hours : 'Hours: Not provided'}
                          </small>
                        </span>
                        <span className="company-role-pay">
                          {formatRolePay(role.pay)}
                        </span>
                      </Link>
                    ))
                  ) : (
                    <div className="portfolio-newbie-state" style={{ marginTop: '12px' }}>
                      <BriefcaseBusiness size={20} />
                      <h3>Open opportunities</h3>
                      <p style={{ color: 'var(--muted)', fontStyle: 'italic', margin: 0 }}>Not provided</p>
                    </div>
                  )}
                </div>
              </aside>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
