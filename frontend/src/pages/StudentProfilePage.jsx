import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Compass, Download, ExternalLink, FolderKanban, GitFork, GraduationCap, Link2, MapPin, RefreshCw, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { api } from '../services/api';

export default function StudentProfilePage({ ownProfile = false }) {
  const { studentId } = useParams();
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const targetId = ownProfile ? user.id : studentId;
  const [profile, setProfile] = useState(null);
  const [constellation, setConstellation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewingId, setReviewingId] = useState(null);

  const handleBack = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (location.state?.from && typeof location.state.from === 'string' && location.state.from.startsWith('/')) {
      navigate(location.state.from, { state: { activePage: location.state.activePage } });
      return;
    }
    if (location.state?.from === 'skills') {
      navigate('/student?tab=skills', { state: { activePage: 'skills' } });
      return;
    }
    if (location.state?.from === 'recruiter') {
      const activeTab = location.state?.activePage || (location.state?.fromName === 'Applicants' ? 'applicants' : 'listings');
      navigate(activeTab === 'applicants' ? '/recruiter?tab=applicants' : '/recruiter', { state: { activePage: activeTab } });
      return;
    }
    if (window.history.state && typeof window.history.state.idx === 'number' && window.history.state.idx > 0) {
      navigate(-1);
      return;
    }
    if (user?.role === 'Recruiter') {
      navigate('/recruiter');
    } else {
      navigate('/student');
    }
  };

  const getBackLabel = () => {
    if (location.state?.fromName) {
      return `Back to ${location.state.fromName}`;
    }
    if (location.state?.from === 'skills') {
      return 'Back to Skill Exchange';
    }
    if (user?.role === 'Recruiter') {
      return 'Back to recruiter workspace';
    }
    return 'Back to workspace';
  };

  const loadProfile = useCallback(() => {
    setLoading(true);
    setError('');
    Promise.all([
      api.getStudentPortfolio(targetId),
      api.getSkillConstellation(targetId).catch(() => null),
    ])
      .then(([portfolioData, constellationData]) => {
        setProfile(portfolioData);
        setConstellation(constellationData);
      })
      .catch((requestError) => setError(requestError.message || 'Could not load this portfolio.'))
      .finally(() => setLoading(false));
  }, [targetId]);

  useEffect(() => {
    loadProfile();
    const handleSync = () => loadProfile();
    window.addEventListener('kairos_constellation_updated', handleSync);
    return () => window.removeEventListener('kairos_constellation_updated', handleSync);
  }, [loadProfile]);

  const handleReviewEvidence = async (evidenceItem, decision) => {
    setReviewingId(evidenceItem.id);
    try {
      await api.reviewSkillEvidence({
        evidenceId: evidenceItem.id,
        reviewer: user,
        decision,
        note: decision === 'Verified'
          ? 'Verified during recruiter portfolio inspection.'
          : 'Insufficient supporting details provided.',
      });
      addNotification({
        title: `Evidence ${decision.toLowerCase()}`,
        body: `"${evidenceItem.title}" marked as ${decision}.`,
        type: 'portfolio',
      });
      addNotification({
        title: `Skill evidence ${decision.toLowerCase()}`,
        body: `${user.name || 'A recruiter'} marked "${evidenceItem.title}" as ${decision}.`,
        type: 'portfolio',
        recipient: { role: 'Student', id: Number(targetId) },
      });
      loadProfile();
    } catch (err) {
      alert(err.message || 'Could not review evidence.');
    } finally {
      setReviewingId(null);
    }
  };
  const downloadResume = () => {
    if (!profile?.resumeFile) return;
    const url = URL.createObjectURL(profile.resumeFile);
    const link = document.createElement('a');
    link.href = url;
    link.download = profile.resumeFile.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const studentName = profile?.name?.trim() || 'Student';
  const initials = studentName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'ST';

  return (
    <div className="dashboard-screen">
      <Navbar workspaceLabel={ownProfile ? 'My profile' : 'Student portfolio'} />
      <main className="profile-page">
        {loading ? (
          <div className="profile-loading">
            <RefreshCw className="spin-icon" size={25} />
            <p>Loading student profile...</p>
          </div>
        ) : error ? (
          <div className="profile-loading">
            <h1>Profile unavailable</h1>
            <p>{error}</p>
            <button type="button" className="session-save-button" onClick={handleBack}>
              {getBackLabel()}
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              className="back-to-jobs"
              onClick={handleBack}
              style={{ background: 'none', border: 'none', cursor: 'pointer', font: 'inherit', padding: 0 }}
            >
              <ArrowLeft size={16} /> {getBackLabel()}
            </button>

            <section className="profile-hero">
              <div className="profile-avatar">{initials}</div>
              <div className="profile-hero-copy">
                <p className="small-heading">STUDENT PORTFOLIO</p>
                <h1>{studentName}</h1>
                <p>
                  <GraduationCap size={16} />{' '}
                  {profile.course?.trim() ? profile.course : 'Course: Not provided'} ·{' '}
                  {profile.college?.trim() ? profile.college : 'College: Not provided'}
                </p>
                <span>
                  <MapPin size={14} />{' '}
                  {profile.availability?.trim()
                    ? `Available ${profile.availability.toLowerCase()}`
                    : 'Availability: Not provided'}
                </span>
              </div>
              {ownProfile && (
                <Link
                  className="profile-settings-link"
                  to="/portfolio/edit"
                  state={{
                    from: location.state?.from || (location.pathname + location.search),
                    fromName: location.state?.fromName,
                    activePage: location.state?.activePage,
                  }}
                >
                  Edit portfolio
                </Link>
              )}
            </section>

            <section className="profile-grid">
              <div className="profile-main">
                <article className="profile-card">
                  <p className="small-heading">ABOUT ME</p>
                  <h2>Building practical digital experiences.</h2>
                  {profile.bio?.trim() && profile.bio.trim() !== 'This student has not added a bio yet.' ? (
                    <p className="profile-bio">{profile.bio}</p>
                  ) : (
                    <p className="profile-bio" style={{ color: 'var(--muted)', fontStyle: 'italic' }}>
                      Not provided
                    </p>
                  )}
                </article>

                <article className="profile-card">
                  <div className="profile-card-title">
                    <div>
                      <p className="small-heading">PROJECTS</p>
                      <h2>Selected work</h2>
                    </div>
                    <FolderKanban size={21} />
                  </div>
                  {profile.projects && profile.projects.length > 0 ? (
                    <div className="project-list">
                      {profile.projects.map((project) => (
                        <article className="portfolio-project" key={project.title}>
                          <span className="project-mark">↗</span>
                          <div>
                            <h3>{project.title}</h3>
                            <p className="project-stack">{project.stack}</p>
                            <p>{project.description}</p>
                            {(project.repoUrl || project.liveUrl) && (
                              <div className="project-links">
                                {project.repoUrl && (
                                  <a href={project.repoUrl} target="_blank" rel="noreferrer">
                                    <GitFork size={13} /> Repository
                                  </a>
                                )}
                                {project.liveUrl && (
                                  <a href={project.liveUrl} target="_blank" rel="noreferrer">
                                    <ExternalLink size={13} /> Live site
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <div className="portfolio-newbie-state">
                      <FolderKanban size={22} />
                      <h3>Projects</h3>
                      <p style={{ color: 'var(--muted)', fontStyle: 'italic', margin: 0 }}>Not provided</p>
                      {ownProfile && (
                        <Link
                          to="/portfolio/edit"
                          state={{
                            from: location.state?.from || (location.pathname + location.search),
                            fromName: location.state?.fromName,
                            activePage: location.state?.activePage,
                          }}
                        >
                          Add a project
                        </Link>
                      )}
                    </div>
                  )}
                </article>

                {constellation && (() => {
                  const skillsById = new Map((constellation.skills || []).map((s) => [Number(s.skill_id), s]));
                  const allEvidence = (constellation.skills || []).flatMap((s) => s.evidence || []);
                  const verifiedEvidence = allEvidence.filter((e) => e.verification_status === 'Verified');
                  const pendingEvidence = allEvidence.filter((e) => e.verification_status === 'Pending review');
                  const isRecruiterViewer = user?.role === 'Recruiter';

                  if (verifiedEvidence.length === 0 && !(isRecruiterViewer && pendingEvidence.length > 0)) {
                    return null;
                  }

                  return (
                    <article className="profile-card" style={{ marginTop: '20px' }}>
                      <div className="profile-card-title">
                        <div>
                          <p className="small-heading">SKILL CONSTELLATION EVIDENCE</p>
                          <h2>Verified abilities & evidence</h2>
                        </div>
                        <ShieldCheck size={21} />
                      </div>

                      {verifiedEvidence.length > 0 && (
                        <div className="project-list">
                          {verifiedEvidence.map((item) => {
                            const parentSkill = skillsById.get(Number(item.skill_id));
                            return (
                              <article className="portfolio-project" key={item.id}>
                                <span className="project-mark"><CheckCircle2 size={14} /></span>
                                <div>
                                  <h3>{item.title}</h3>
                                  <p className="project-stack">
                                    {parentSkill?.name || 'Skill'} · {item.evidence_type} · Verified by {item.reviewer_name || 'Recruiter'}
                                  </p>
                                  {item.description && <p>{item.description}</p>}
                                  {item.reference_url && (
                                    <div className="project-links">
                                      <a href={item.reference_url} target="_blank" rel="noreferrer">
                                        <ExternalLink size={13} /> Reference
                                      </a>
                                    </div>
                                  )}
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}

                      {isRecruiterViewer && pendingEvidence.length > 0 && (
                        <div style={{ marginTop: verifiedEvidence.length > 0 ? '20px' : 0, paddingTop: verifiedEvidence.length > 0 ? '16px' : 0, borderTop: verifiedEvidence.length > 0 ? '1px solid var(--line)' : 'none' }}>
                          <p className="small-heading" style={{ marginBottom: '10px' }}>PENDING RECRUITER VERIFICATION ({pendingEvidence.length})</p>
                          <div className="project-list">
                            {pendingEvidence.map((item) => {
                              const parentSkill = skillsById.get(Number(item.skill_id));
                              return (
                                <div key={item.id} style={{ padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--line)', background: 'var(--cream)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                                  <div>
                                    <strong style={{ fontSize: '14px' }}>{item.title}</strong>
                                    <p style={{ margin: '3px 0 0', fontSize: '12px', color: 'var(--muted)' }}>
                                      {parentSkill?.name || 'Skill'} · {item.evidence_type}
                                      {item.description ? ` — ${item.description}` : ''}
                                    </p>
                                  </div>
                                  <div style={{ display: 'flex', gap: '8px' }}>
                                    <button
                                      type="button"
                                      className="recruiter-accept-btn"
                                      disabled={reviewingId === item.id}
                                      onClick={() => handleReviewEvidence(item, 'Verified')}
                                    >
                                      <CheckCircle2 size={13} /> Verify
                                    </button>
                                    <button
                                      type="button"
                                      className="recruiter-reject-btn"
                                      disabled={reviewingId === item.id}
                                      onClick={() => handleReviewEvidence(item, 'Rejected')}
                                    >
                                      <XCircle size={13} /> Reject
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })()}
              </div>

              <aside className="profile-side">
                <article className="profile-card">
                  <p className="small-heading">SKILLS</p>
                  <h2>Tools I work with</h2>
                  {profile.skills && profile.skills.length > 0 ? (
                    <div className="profile-skills">
                      {profile.skills.map((skill) => {
                        const match = (constellation?.skills || []).find(
                          (cs) => cs.name.toLowerCase() === skill.toLowerCase()
                        );
                        const isVerified = match?.status === 'verified';
                        return (
                          <span key={skill} title={match ? `${match.category} · ${match.status}` : undefined}>
                            {skill}
                            {isVerified && <CheckCircle2 size={11} style={{ marginLeft: '4px', verticalAlign: 'middle' }} />}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="portfolio-newbie-state skills-empty">
                      <Sparkles size={19} />
                      <p style={{ color: 'var(--muted)', fontStyle: 'italic', margin: 0 }}>Not provided</p>
                      {ownProfile && (
                        <Link
                          to="/portfolio/edit"
                          state={{
                            from: location.state?.from || (location.pathname + location.search),
                            fromName: location.state?.fromName,
                            activePage: location.state?.activePage,
                          }}
                        >
                          Add skills
                        </Link>
                      )}
                    </div>
                  )}
                  {ownProfile && (
                    <Link
                      to="/student?tab=constellation"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', marginTop: '14px', fontSize: '12px', fontWeight: 700, color: 'var(--green)', textDecoration: 'none' }}
                    >
                      <Compass size={14} /> Open Skill Constellation →
                    </Link>
                  )}
                </article>

                <article className="profile-card resume-card">
                  <Download size={21} />
                  <div>
                    <p className="small-heading">RESUME</p>
                    <h2>{profile.resumeFile ? (profile.resumeLabel || 'Resume uploaded') : 'Not provided'}</h2>
                    <button
                      type="button"
                      className="resume-download-button"
                      onClick={downloadResume}
                      disabled={!profile.resumeFile}
                      style={!profile.resumeFile ? { opacity: 0.6, cursor: 'not-allowed' } : undefined}
                    >
                      <Link2 size={14} /> {profile.resumeFile ? 'Download resume' : 'Not provided'}
                    </button>
                  </div>
                </article>
              </aside>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
