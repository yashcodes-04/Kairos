import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft, Briefcase, CheckCircle2,
  Users, Send, FileText, Star, XCircle, RotateCcw
} from 'lucide-react';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { useNotifications } from '../context/NotificationContext';
import SubmitProposalModal from '../components/SubmitProposalModal';
import SubmitDeliverableModal from '../components/SubmitDeliverableModal';
import ReviewDeliverableModal from '../components/ReviewDeliverableModal';
import LeaveReviewModal from '../components/LeaveReviewModal';
import './MicroGigs.css';

export default function GigDetailsPage() {
  const { gigId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { addNotification } = useNotifications();

  const [gig, setGig] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [showProposalModal, setShowProposalModal] = useState(false);
  const [showDeliverableModal, setShowDeliverableModal] = useState(false);
  const [reviewingProposal, setReviewingProposal] = useState(null);
  const [reviewModalTarget, setReviewModalTarget] = useState(null);

  const isRecruiter = user?.role === 'Recruiter' && Number(user?.id) === Number(gig?.recruiter_id);
  const isStudent = user?.role === 'Student';

  const loadData = useCallback(async () => {
    if (!gigId) return;
    setLoading(true);
    setError('');
    try {
      const gigData = await api.getGigById(gigId, user?.id);
      if (!gigData) {
        setError('Micro-gig not found.');
        return;
      }
      setGig(gigData);

      if (user?.role === 'Recruiter' && Number(user?.id) === Number(gigData.recruiter_id)) {
        const props = await api.getGigProposals(gigId, user.id);
        setProposals(Array.isArray(props) ? props : []);
      }
    } catch (err) {
      console.error('Error loading gig details:', err);
      setError(err.message || 'Could not load gig details.');
    } finally {
      setLoading(false);
    }
  }, [gigId, user]);

  useEffect(() => {
    loadData();
    const handleSync = () => { loadData(); };
    window.addEventListener('kairos_gigs_updated', handleSync);
    window.addEventListener('kairos_proposals_updated', handleSync);
    window.addEventListener('kairos_reviews_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('kairos_gigs_updated', handleSync);
      window.removeEventListener('kairos_proposals_updated', handleSync);
      window.removeEventListener('kairos_reviews_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [loadData]);

  const handleBack = () => {
    if (location.state?.from) {
      navigate(location.state.from, { state: { activePage: location.state.activePage } });
      return;
    }
    if (user?.role === 'Recruiter') {
      navigate('/recruiter?tab=recruiter-gigs');
    } else {
      navigate('/student?tab=gigs');
    }
  };

  const handleAcceptProposal = async (proposalId) => {
    try {
      await api.updateProposalStatus(proposalId, user.id, 'Accepted');
      const prop = proposals.find((p) => Number(p.id) === Number(proposalId));
      addNotification({
        title: 'Proposal accepted',
        body: `You accepted ${prop?.student_name}'s proposal for "${gig.title}".`,
        type: 'gig',
      });
      addNotification({
        title: 'Proposal Accepted! Start Working',
        body: `Congratulations! Your proposal for "${gig.title}" was accepted. You can now start working and submit deliverables when ready.`,
        type: 'gig',
        recipient: { role: 'Student', id: prop?.student_id },
      });
      loadData();
    } catch (err) {
      alert(err.message || 'Could not accept proposal.');
    }
  };

  const handleRejectProposal = async (proposalId) => {
    try {
      await api.updateProposalStatus(proposalId, user.id, 'Rejected');
      const prop = proposals.find((p) => Number(p.id) === Number(proposalId));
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

  const handleWithdrawProposal = async (proposalId) => {
    if (!window.confirm('Are you sure you want to withdraw your proposal?')) return;
    try {
      await api.withdrawGigProposal(proposalId, user.id);
      addNotification({
        title: 'Proposal withdrawn',
        body: `Your proposal for "${gig.title}" was withdrawn.`,
        type: 'gig',
      });
      loadData();
    } catch (err) {
      alert(err.message || 'Could not withdraw proposal.');
    }
  };

  if (loading) {
    return (
      <div className="dashboard-screen student-screen">
        <Navbar workspaceLabel="Micro-Gig details" />
        <main className="gig-details-container">
          <p style={{ color: 'var(--muted)', textAlign: 'center', marginTop: '60px' }}>Loading gig details...</p>
        </main>
      </div>
    );
  }

  if (error || !gig) {
    return (
      <div className="dashboard-screen student-screen">
        <Navbar workspaceLabel="Micro-Gig details" />
        <main className="gig-details-container">
          <div style={{ textAlign: 'center', marginTop: '40px' }}>
            <h2>Unavailable</h2>
            <p style={{ color: 'var(--muted)' }}>{error || 'Gig not found.'}</p>
            <button type="button" className="gig-action-btn secondary" onClick={handleBack}>
              Return to Marketplace
            </button>
          </div>
        </main>
      </div>
    );
  }

  const myProposal = gig.my_proposal;
  const reviews = gig.reviews || [];

  return (
    <div className="dashboard-screen student-screen">
      <Navbar workspaceLabel="Micro-Gig details" />

      <main className="gig-details-container">
        <button
          type="button"
          className="back-to-jobs"
          onClick={handleBack}
          style={{ background: 'none', border: 'none', cursor: 'pointer', font: 'inherit', padding: 0, marginBottom: '20px' }}
        >
          <ArrowLeft size={16} /> Back to {user?.role === 'Recruiter' ? 'my gigs' : 'marketplace'}
        </button>

        <article className="gig-details-card">
          <div className="gig-details-header">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span className="gig-card-category-tag">{gig.category}</span>
                <span className={`gig-status-badge ${(gig.status || 'open').toLowerCase().replace(' ', '-')}`}>
                  {gig.status}
                </span>
              </div>
              <h1 style={{ margin: '0 0 6px', fontSize: '26px', color: 'var(--ink)' }}>{gig.title}</h1>
              <div className="gig-card-company" style={{ fontSize: '14px' }}>
                <Briefcase size={16} />
                <span>{gig.company_name} · Posted by {gig.recruiter_name}</span>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div className="gig-budget-amount">
                <span>Fixed Budget</span>
                <strong style={{ fontSize: '24px' }}>₹{Number(gig.budget).toLocaleString()}</strong>
              </div>
              <small style={{ color: 'var(--muted)', display: 'block', marginTop: '4px' }}>
                Deadline: {gig.deadline}
              </small>
            </div>
          </div>

          {/* Quick Facts */}
          <div className="gig-details-facts">
            <div className="gig-fact-item">
              <span>Category</span>
              <strong>{gig.category}</strong>
            </div>
            <div className="gig-fact-item">
              <span>Open Vacancies</span>
              <strong>{gig.vacancies || 1} ({gig.accepted_count || 0} filled)</strong>
            </div>
            <div className="gig-fact-item">
              <span>Turnaround Deadline</span>
              <strong>{gig.deadline}</strong>
            </div>
            <div className="gig-fact-item">
              <span>Total Proposals</span>
              <strong>{gig.proposal_count || 0} submitted</strong>
            </div>
          </div>

          {/* Skills Required */}
          {gig.skills && gig.skills.length > 0 && (
            <div style={{ marginBottom: '24px' }}>
              <h3 style={{ fontSize: '14px', textTransform: 'uppercase', color: 'var(--muted)', margin: '0 0 8px' }}>
                Required Skills
              </h3>
              <div className="gig-card-skills" style={{ marginBottom: 0 }}>
                {gig.skills.map((skill) => (
                  <span key={skill} className="gig-skill-chip" style={{ fontSize: '12px', padding: '4px 10px' }}>
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Description */}
          <div style={{ marginBottom: '24px' }}>
            <h3 style={{ fontSize: '14px', textTransform: 'uppercase', color: 'var(--muted)', margin: '0 0 8px' }}>
              Task Description & Objectives
            </h3>
            <p style={{ fontSize: '14px', color: 'var(--ink)', lineHeight: 1.6, whiteSpace: 'pre-line', margin: 0 }}>
              {gig.description}
            </p>
          </div>

          {/* Expected Deliverables */}
          <div className="gig-deliverables-box">
            <h3><FileText size={16} /> Expected Deliverables</h3>
            <p>{gig.deliverables}</p>
          </div>

          {/* Student Status & Proposal Call to Action */}
          {isStudent && (
            <div style={{ borderTop: '1px solid var(--line)', paddingTop: '20px', marginTop: '20px' }}>
              {!myProposal ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '16px' }}>Ready to take on this task?</h3>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--muted)' }}>
                      Submit your pitch, proposed price, estimated delivery time, and portfolio links.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="gig-action-btn primary"
                    onClick={() => setShowProposalModal(true)}
                    disabled={gig.status !== 'Open'}
                    style={{ padding: '10px 20px', fontSize: '14px' }}
                  >
                    <Send size={15} /> Submit Proposal
                  </button>
                </div>
              ) : (
                <div style={{ background: 'var(--cream)', borderRadius: '12px', padding: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div>
                      <span className="small-heading">YOUR PROPOSAL STATUS</span>
                      <h3 style={{ margin: '2px 0 0', fontSize: '18px' }}>Status: {myProposal.status}</h3>
                    </div>
                    <span className={`gig-status-badge ${myProposal.status.toLowerCase().replace(' ', '-')}`}>
                      {myProposal.status}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', marginBottom: '16px' }}>
                    <div className="gig-fact-item">
                      <span>Proposed Price</span>
                      <strong>₹{myProposal.proposed_price}</strong>
                    </div>
                    <div className="gig-fact-item">
                      <span>Estimated Time</span>
                      <strong>{myProposal.estimated_time}</strong>
                    </div>
                    <div className="gig-fact-item">
                      <span>Agreed Payment</span>
                      <strong>₹{myProposal.agreed_amount || myProposal.proposed_price} ({myProposal.payment_status || 'Agreed'})</strong>
                    </div>
                  </div>

                  <div style={{ marginBottom: '16px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                      Your Pitch:
                    </span>
                    <p style={{ margin: 0, fontSize: '13px', color: 'var(--ink)', lineHeight: 1.5 }}>
                      {myProposal.pitch}
                    </p>
                  </div>

                  {myProposal.portfolio_links && (
                    <div style={{ marginBottom: '16px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                        Portfolio Links:
                      </span>
                      <a href={myProposal.portfolio_links.startsWith('http') ? myProposal.portfolio_links : `https://${myProposal.portfolio_links}`} target="_blank" rel="noreferrer" style={{ color: 'var(--green)', fontSize: '13px', fontWeight: 600 }}>
                        {myProposal.portfolio_links}
                      </a>
                    </div>
                  )}

                  {/* Revision Alert for Student */}
                  {myProposal.status === 'Revision Requested' && myProposal.deliverables?.revisions?.length > 0 && (
                    <div className="revision-alert-box">
                      <h4><RotateCcw size={15} /> Revision Requested by Recruiter:</h4>
                      <p>{myProposal.deliverables.revisions[myProposal.deliverables.revisions.length - 1].feedback}</p>
                    </div>
                  )}

                  {/* Deliverables Submitted Info */}
                  {myProposal.deliverables && (
                    <div style={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '10px', padding: '14px', marginBottom: '16px' }}>
                      <h4 style={{ margin: '0 0 8px', fontSize: '14px' }}>Submitted Deliverables</h4>
                      {myProposal.deliverables.links && (
                        <p style={{ margin: '0 0 6px', fontSize: '13px' }}>
                          <strong>Link:</strong>{' '}
                          <a href={myProposal.deliverables.links.startsWith('http') ? myProposal.deliverables.links : `https://${myProposal.deliverables.links}`} target="_blank" rel="noreferrer" style={{ color: 'var(--green)' }}>
                            {myProposal.deliverables.links}
                          </a>
                        </p>
                      )}
                      {myProposal.deliverables.notes && (
                        <p style={{ margin: 0, fontSize: '13px', color: 'var(--muted)' }}>
                          <strong>Notes:</strong> {myProposal.deliverables.notes}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Completed Payment Record */}
                  {myProposal.status === 'Completed' && (
                    <div className="payment-record-card">
                      <div className="payment-record-info">
                        <strong><CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: 'middle' }} /> Payment Released: ₹{myProposal.agreed_amount || myProposal.proposed_price}</strong>
                        <small>Reference: {myProposal.payment_reference || 'REF-GIG-PAID'} · Released upon milestone approval</small>
                      </div>
                      <button
                        type="button"
                        className="gig-action-btn primary"
                        onClick={() => setReviewModalTarget({ id: gig.recruiter_id, name: gig.company_name || gig.recruiter_name })}
                      >
                        <Star size={14} /> Leave Recruiter Review
                      </button>
                    </div>
                  )}

                  {/* Action Buttons for Student */}
                  <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                    {myProposal.status === 'Submitted' && (
                      <button
                        type="button"
                        className="gig-action-btn secondary"
                        onClick={() => handleWithdrawProposal(myProposal.id)}
                        style={{ color: 'var(--error)' }}
                      >
                        <XCircle size={14} /> Withdraw Proposal
                      </button>
                    )}

                    {(myProposal.status === 'Accepted' || myProposal.status === 'In Progress') && (
                      <button
                        type="button"
                        className="gig-action-btn primary"
                        onClick={() => setShowDeliverableModal(true)}
                      >
                        <Send size={14} /> Turn In Deliverables
                      </button>
                    )}

                    {myProposal.status === 'Revision Requested' && (
                      <button
                        type="button"
                        className="gig-action-btn primary"
                        onClick={() => setShowDeliverableModal(true)}
                        style={{ background: '#cf1322', borderColor: '#cf1322' }}
                      >
                        <RotateCcw size={14} /> Submit Updated Revisions
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Recruiter Management View: Proposals & Deliverable Review */}
          {isRecruiter && (
            <div style={{ borderTop: '1px solid var(--line)', paddingTop: '24px', marginTop: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <span className="small-heading">APPLICANT PROPOSALS</span>
                  <h3 style={{ margin: 0, fontSize: '18px' }}>
                    Received Proposals ({proposals.length})
                  </h3>
                </div>
                <span style={{ fontSize: '13px', color: 'var(--muted)' }}>
                  Vacancies: {gig.vacancies} ({gig.accepted_count || 0} accepted)
                </span>
              </div>

              {proposals.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 20px', color: 'var(--muted)', background: 'var(--cream)', borderRadius: '12px' }}>
                  <Users size={24} style={{ marginBottom: '6px' }} />
                  <p style={{ margin: 0 }}>No student proposals received yet. They will appear here once submitted.</p>
                </div>
              ) : (
                <div className="proposals-list">
                  {proposals.map((prop) => {
                    const hasSubmittedDeliverables = Boolean(prop.deliverables);

                    return (
                      <div key={prop.id} className="proposal-item-card">
                        <div className="proposal-item-header">
                          <div className="proposal-student-info">
                            <div className="proposal-avatar">
                              {(prop.student_name || 'S')[0].toUpperCase()}
                            </div>
                            <div>
                              <strong>{prop.student_name}</strong>
                              <small style={{ display: 'block', color: 'var(--muted)' }}>
                                {prop.student_course} · {prop.student_college}
                              </small>
                            </div>
                          </div>

                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <Link
                              to={`/students/${prop.student_id}`}
                              state={{ from: `/gigs/${gig.id}`, fromName: gig.title }}
                              className="view-applicant-portfolio"
                            >
                              View Portfolio
                            </Link>
                            <span className={`gig-status-badge ${prop.status.toLowerCase().replace(' ', '-')}`}>
                              {prop.status}
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '20px', fontSize: '12px', color: 'var(--muted)' }}>
                          <span>Proposed: <b style={{ color: 'var(--green)' }}>₹{prop.proposed_price}</b></span>
                          <span>Turnaround: <b>{prop.estimated_time}</b></span>
                          {prop.payment_reference && <span>Ref: <b>{prop.payment_reference}</b></span>}
                        </div>

                        <p className="proposal-pitch">
                          "{prop.pitch}"
                        </p>

                        {prop.portfolio_links && (
                          <div style={{ fontSize: '12px' }}>
                            <span style={{ fontWeight: 700, color: 'var(--muted)' }}>Portfolio / Demo Link: </span>
                            <a
                              href={prop.portfolio_links.startsWith('http') ? prop.portfolio_links : `https://${prop.portfolio_links}`}
                              target="_blank"
                              rel="noreferrer"
                              style={{ color: 'var(--green)', fontWeight: 600 }}
                            >
                              {prop.portfolio_links}
                            </a>
                          </div>
                        )}

                        {/* Deliverable Review Row */}
                        {hasSubmittedDeliverables && (
                          <div style={{ background: 'var(--cream)', borderRadius: '8px', padding: '12px', marginTop: '6px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                              <strong style={{ fontSize: '13px' }}>
                                Deliverables Submitted ({prop.status})
                              </strong>
                              {prop.status === 'Submitted' && (
                                <button
                                  type="button"
                                  className="gig-action-btn primary"
                                  onClick={() => setReviewingProposal(prop)}
                                  style={{ padding: '6px 12px', fontSize: '12px' }}
                                >
                                  Review Deliverable
                                </button>
                              )}
                            </div>
                            {prop.deliverables.links && (
                              <p style={{ margin: '0 0 4px', fontSize: '12px' }}>
                                Link:{' '}
                                <a
                                  href={prop.deliverables.links.startsWith('http') ? prop.deliverables.links : `https://${prop.deliverables.links}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  style={{ color: 'var(--green)' }}
                                >
                                  {prop.deliverables.links}
                                </a>
                              </p>
                            )}
                            {prop.deliverables.notes && (
                              <p style={{ margin: 0, fontSize: '12px', color: 'var(--muted)' }}>
                                Notes: {prop.deliverables.notes}
                              </p>
                            )}
                          </div>
                        )}

                        {/* Proposal Actions */}
                        <div className="proposal-item-meta">
                          <small style={{ color: 'var(--muted)' }}>
                            Submitted {new Date(prop.created_at).toLocaleDateString()}
                          </small>

                          <div style={{ display: 'flex', gap: '8px' }}>
                            {prop.status === 'Submitted' && (
                              <>
                                <button
                                  type="button"
                                  className="gig-action-btn primary"
                                  onClick={() => handleAcceptProposal(prop.id)}
                                  disabled={gig.accepted_count >= (gig.vacancies || 1)}
                                  title={gig.accepted_count >= (gig.vacancies || 1) ? 'All vacancies filled' : 'Accept proposal'}
                                >
                                  <CheckCircle2 size={13} /> Accept Proposal
                                </button>
                                <button
                                  type="button"
                                  className="gig-action-btn secondary"
                                  onClick={() => handleRejectProposal(prop.id)}
                                  style={{ color: 'var(--error)' }}
                                >
                                  <XCircle size={13} /> Reject
                                </button>
                              </>
                            )}

                            {prop.status === 'Completed' && (
                              <button
                                type="button"
                                className="gig-action-btn primary"
                                onClick={() => setReviewModalTarget({ id: prop.student_id, name: prop.student_name })}
                              >
                                <Star size={13} /> Review Student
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
          )}

          {/* Mutual Reviews Section */}
          <div className="reviews-section">
            <h3 style={{ fontSize: '16px', margin: '0 0 12px' }}>
              Reviews & Feedback ({reviews.length})
            </h3>
            {reviews.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: '13px' }}>
                No reviews left on this gig yet. Reviews become available once the task is approved and completed.
              </p>
            ) : (
              reviews.map((rev) => (
                <div key={rev.id} className="review-item">
                  <div className="review-item-header">
                    <div>
                      <strong>{rev.reviewer_name} ({rev.reviewer_role})</strong>
                    </div>
                    <div className="star-rating-row">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          size={14}
                          fill={s <= rev.rating ? '#faad14' : 'none'}
                          color={s <= rev.rating ? '#faad14' : 'var(--muted)'}
                        />
                      ))}
                    </div>
                  </div>
                  <p>{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </article>
      </main>

      {/* Modals */}
      {showProposalModal && (
        <SubmitProposalModal
          gig={gig}
          user={user}
          onClose={() => setShowProposalModal(false)}
          onSuccess={loadData}
        />
      )}

      {showDeliverableModal && myProposal && (
        <SubmitDeliverableModal
          proposal={myProposal}
          gig={gig}
          user={user}
          onClose={() => setShowDeliverableModal(false)}
          onSuccess={loadData}
        />
      )}

      {reviewingProposal && (
        <ReviewDeliverableModal
          proposal={reviewingProposal}
          gig={gig}
          user={user}
          onClose={() => setReviewingProposal(null)}
          onSuccess={loadData}
        />
      )}

      {reviewModalTarget && (
        <LeaveReviewModal
          gig={gig}
          reviewee={reviewModalTarget}
          user={user}
          onClose={() => setReviewModalTarget(null)}
          onSuccess={loadData}
        />
      )}
    </div>
  );
}
