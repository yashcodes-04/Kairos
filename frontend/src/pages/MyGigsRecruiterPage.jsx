import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2, Star, XCircle, FileText, Layers, PlusCircle, Trash2
} from 'lucide-react';
import { api } from '../services/api';
import { useNotifications } from '../context/NotificationContext';
import CreateGigModal from '../components/CreateGigModal';
import ReviewDeliverableModal from '../components/ReviewDeliverableModal';
import LeaveReviewModal from '../components/LeaveReviewModal';
import './MicroGigs.css';

const TABS = [
  { id: 'all', label: 'All Gigs' },
  { id: 'open', label: 'Open' },
  { id: 'in progress', label: 'In Progress' },
  { id: 'submitted', label: 'Under Review' },
  { id: 'completed', label: 'Completed' },
];

export default function MyGigsRecruiterPage({ user }) {
  const { addNotification } = useNotifications();
  const [gigs, setGigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [reviewingProposalData, setReviewingProposalData] = useState(null);
  const [reviewModalTarget, setReviewModalTarget] = useState(null);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.getRecruiterGigs(user.id);
      setGigs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading recruiter gigs:', err);
      setError('Could not load your posted micro-gigs.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
    const handleSync = () => { loadData(); };
    window.addEventListener('kairos_gigs_updated', handleSync);
    window.addEventListener('kairos_proposals_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('kairos_gigs_updated', handleSync);
      window.removeEventListener('kairos_proposals_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [loadData]);

  const counts = useMemo(() => {
    return {
      all: gigs.length,
      open: gigs.filter((g) => g.status === 'Open').length,
      'in progress': gigs.filter((g) => g.status === 'In Progress').length,
      submitted: gigs.filter((g) => g.status === 'Submitted').length,
      completed: gigs.filter((g) => g.status === 'Completed').length,
    };
  }, [gigs]);

  const visibleGigs = useMemo(() => {
    return gigs.filter((g) => {
      if (activeTab === 'all') return true;
      return (g.status || '').toLowerCase() === activeTab.toLowerCase();
    });
  }, [gigs, activeTab]);

  const handleStatusChange = async (gigId, newStatus) => {
    try {
      await api.updateGigStatus(gigId, user.id, newStatus);
      loadData();
    } catch (err) {
      alert(err.message || 'Could not update status.');
    }
  };

  const handleDeleteGig = async (gigId, gigTitle) => {
    if (!window.confirm(`Are you sure you want to delete "${gigTitle}"? This cannot be undone.`)) return;
    try {
      await api.deleteGig(gigId, user.id);
      loadData();
    } catch (err) {
      alert(err.message || 'Could not delete gig.');
    }
  };

  const handleAcceptProposal = async (proposalId, gig) => {
    try {
      await api.updateProposalStatus(proposalId, user.id, 'Accepted');
      const prop = (gig.proposals || []).find((p) => Number(p.id) === Number(proposalId));
      addNotification({
        title: 'Proposal accepted',
        body: `You accepted ${prop?.student_name}'s proposal for "${gig.title}".`,
        type: 'gig',
      });
      addNotification({
        title: 'Proposal Accepted! Start Working',
        body: `Congratulations! Your proposal for "${gig.title}" was accepted. You can start working and turn in deliverables.`,
        type: 'gig',
        recipient: { role: 'Student', id: prop?.student_id },
      });
      loadData();
    } catch (err) {
      alert(err.message || 'Could not accept proposal.');
    }
  };

  const handleRejectProposal = async (proposalId, gig) => {
    try {
      await api.updateProposalStatus(proposalId, user.id, 'Rejected');
      const prop = (gig.proposals || []).find((p) => Number(p.id) === Number(proposalId));
      addNotification({
        title: 'Proposal update',
        body: `Your proposal for "${gig.title}" was not selected.`,
        type: 'gig',
        recipient: { role: 'Student', id: prop?.student_id },
      });
      loadData();
    } catch (err) {
      alert(err.message || 'Could not reject proposal.');
    }
  };

  return (
    <main className="recruiter-workspace-main" style={{ padding: '30px 40px 80px' }}>
      <section className="dashboard-intro" style={{ marginBottom: '24px' }}>
        <div>
          <span className="small-heading">MANAGE MICRO-TASKS</span>
          <h1>My Posted Micro-Gigs</h1>
          <p>Review student proposals, inspect submitted deliverables, request revisions, and release agreed payments.</p>
        </div>

        <div className="intro-stat">
          <strong id="jobCount">{counts.all}</strong>
          <span>gigs posted</span>
        </div>
      </section>

      {/* Action Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '14px' }}>
        <div className="tab-pills-group" style={{ margin: 0 }}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`text-action ${activeTab === tab.id ? 'selected' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label} ({counts[tab.id] || 0})
            </button>
          ))}
        </div>

        <button
          type="button"
          className="gig-action-btn primary"
          onClick={() => setShowCreateModal(true)}
          style={{ padding: '8px 18px', borderRadius: '20px' }}
        >
          <PlusCircle size={15} /> Post New Micro-Gig
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--muted)' }}>
          <p>Loading your micro-gigs...</p>
        </div>
      ) : error ? (
        <div style={{ padding: '16px 20px', background: '#fdf2f2', color: '#b43c36', borderRadius: '10px', textAlign: 'center' }}>
          {error}
        </div>
      ) : visibleGigs.length === 0 ? (
        <div className="empty-jobs" style={{ padding: '50px 20px', background: 'var(--surface)', borderRadius: '14px', border: '1px solid var(--line)' }}>
          <span><Layers size={24} /></span>
          <h3>No micro-gigs found</h3>
          <p>You have no micro-gigs in this category. Click below to post a short task.</p>
          <button
            type="button"
            className="gig-action-btn primary"
            onClick={() => setShowCreateModal(true)}
            style={{ marginTop: '16px', display: 'inline-flex' }}
          >
            <PlusCircle size={14} /> Post a Micro-Gig
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {visibleGigs.map((gig) => {
            const proposals = gig.proposals || [];
            const openVacancies = (gig.vacancies || 1) - (gig.accepted_count || 0);

            return (
              <article key={gig.id} className="proposal-item-card" style={{ padding: '24px' }}>
                <div className="proposal-item-header">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span className="gig-card-category-tag">{gig.category}</span>
                      <span className={`gig-status-badge ${(gig.status || 'open').toLowerCase().replace(' ', '-')}`}>
                        {gig.status}
                      </span>
                    </div>
                    <h2 style={{ margin: 0, fontSize: '20px', color: 'var(--ink)' }}>{gig.title}</h2>
                    <p style={{ margin: '6px 0 0', color: 'var(--muted)', fontSize: '13px' }}>
                      {gig.description}
                    </p>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div className="gig-budget-amount">
                      <span>Budget</span>
                      <strong>₹{Number(gig.budget).toLocaleString()}</strong>
                    </div>
                    <small style={{ color: 'var(--muted)', display: 'block', marginTop: '4px' }}>
                      Deadline: {gig.deadline}
                    </small>
                  </div>
                </div>

                {/* Details Strip */}
                <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', padding: '12px 16px', background: 'var(--cream)', borderRadius: '10px', fontSize: '12px' }}>
                  <span>Vacancies: <b>{gig.vacancies || 1}</b> ({gig.accepted_count || 0} accepted)</span>
                  <span>Proposals: <b>{proposals.length}</b></span>
                  <span>Required Skills: <b>{(gig.skills || []).join(', ') || 'General'}</b></span>
                  <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <label style={{ fontWeight: 600, color: 'var(--muted)' }}>Status:</label>
                    <select
                      value={gig.status}
                      onChange={(e) => handleStatusChange(gig.id, e.target.value)}
                      style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid var(--line)', background: 'var(--surface)', fontSize: '11px', fontWeight: 700 }}
                    >
                      <option value="Open">Open</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Revision Requested">Revision Requested</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>

                    <button
                      type="button"
                      className="job-action remove-job"
                      onClick={() => handleDeleteGig(gig.id, gig.title)}
                      title="Delete Gig"
                      style={{ padding: '4px 8px' }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Expected Deliverables */}
                <div style={{ fontSize: '12px', color: 'var(--muted)' }}>
                  <strong style={{ color: 'var(--ink)' }}>Expected Deliverables:</strong> {gig.deliverables}
                </div>

                {/* Proposals Accordion / List */}
                <div style={{ borderTop: '1px solid var(--line)', paddingTop: '16px', marginTop: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <strong style={{ fontSize: '14px', color: 'var(--ink)' }}>
                      Applicants ({proposals.length})
                    </strong>
                    <Link
                      to={`/gigs/${gig.id}`}
                      style={{ color: 'var(--green)', fontSize: '12px', fontWeight: 700, textDecoration: 'none' }}
                    >
                      View Full Details & Discussion →
                    </Link>
                  </div>

                  {proposals.length === 0 ? (
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--muted)', fontStyle: 'italic' }}>
                      No proposals submitted yet.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {proposals.map((prop) => {
                        const hasDeliverable = Boolean(prop.deliverables);
                        return (
                          <div key={prop.id} style={{ background: 'var(--cream)', borderRadius: '10px', padding: '14px', border: '1px solid var(--line)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '8px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div className="proposal-avatar" style={{ width: '32px', height: '32px', fontSize: '12px' }}>
                                  {(prop.student_name || 'S')[0].toUpperCase()}
                                </div>
                                <div>
                                  <strong>{prop.student_name}</strong>
                                  <small style={{ color: 'var(--muted)', marginLeft: '8px' }}>
                                    {prop.student_course} · {prop.student_college}
                                  </small>
                                </div>
                              </div>

                              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <Link
                                  to={`/students/${prop.student_id}`}
                                  state={{ from: '/recruiter?tab=recruiter-gigs', fromName: 'My Gigs' }}
                                  className="view-applicant-portfolio"
                                  style={{ padding: '4px 8px', fontSize: '11px' }}
                                >
                                  Portfolio
                                </Link>
                                <span className={`gig-status-badge ${prop.status.toLowerCase().replace(' ', '-')}`}>
                                  {prop.status}
                                </span>
                              </div>
                            </div>

                            <p style={{ margin: '0 0 8px', fontSize: '12px', color: 'var(--ink)', lineHeight: 1.45 }}>
                              "{prop.pitch}"
                            </p>

                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', fontSize: '11px', color: 'var(--muted)' }}>
                              <div style={{ display: 'flex', gap: '14px' }}>
                                <span>Proposed: <b style={{ color: 'var(--green)' }}>₹{prop.proposed_price}</b></span>
                                <span>Delivery: <b>{prop.estimated_time}</b></span>
                                {prop.portfolio_links && (
                                  <a href={prop.portfolio_links.startsWith('http') ? prop.portfolio_links : `https://${prop.portfolio_links}`} target="_blank" rel="noreferrer" style={{ color: 'var(--green)', fontWeight: 600 }}>
                                    Past Work Link
                                  </a>
                                )}
                              </div>

                              <div style={{ display: 'flex', gap: '6px' }}>
                                {prop.status === 'Submitted' && !hasDeliverable && (
                                  <>
                                    <button
                                      type="button"
                                      className="recruiter-accept-btn"
                                      onClick={() => handleAcceptProposal(prop.id, gig)}
                                      disabled={openVacancies <= 0}
                                      style={{ padding: '4px 8px', fontSize: '11px' }}
                                    >
                                      <CheckCircle2 size={12} /> Accept
                                    </button>
                                    <button
                                      type="button"
                                      className="recruiter-reject-btn"
                                      onClick={() => handleRejectProposal(prop.id, gig)}
                                      style={{ padding: '4px 8px', fontSize: '11px' }}
                                    >
                                      <XCircle size={12} /> Reject
                                    </button>
                                  </>
                                )}

                                {hasDeliverable && (
                                  <button
                                    type="button"
                                    className="gig-action-btn primary"
                                    onClick={() => setReviewingProposalData({ prop, gig })}
                                    style={{ padding: '4px 10px', fontSize: '11px' }}
                                  >
                                    <FileText size={12} /> Review Deliverable
                                  </button>
                                )}

                                {prop.status === 'Completed' && (
                                  <button
                                    type="button"
                                    className="gig-action-btn secondary"
                                    onClick={() => setReviewModalTarget({ id: prop.student_id, name: prop.student_name, gig })}
                                    style={{ padding: '4px 10px', fontSize: '11px' }}
                                  >
                                    <Star size={12} /> Review Student
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Gig Modal */}
      {showCreateModal && (
        <CreateGigModal
          user={user}
          onClose={() => setShowCreateModal(false)}
          onSuccess={loadData}
        />
      )}

      {/* Review Deliverable Modal */}
      {reviewingProposalData && (
        <ReviewDeliverableModal
          proposal={reviewingProposalData.prop}
          gig={reviewingProposalData.gig}
          user={user}
          onClose={() => setReviewingProposalData(null)}
          onSuccess={loadData}
        />
      )}

      {/* Leave Review Modal */}
      {reviewModalTarget && (
        <LeaveReviewModal
          gig={reviewModalTarget.gig}
          reviewee={{ id: reviewModalTarget.id, name: reviewModalTarget.name }}
          user={user}
          onClose={() => setReviewModalTarget(null)}
          onSuccess={loadData}
        />
      )}
    </main>
  );
}
