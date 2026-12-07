import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase, IndianRupee, CheckCircle2, RotateCcw,
  Eye, Send, Star, XCircle, Layers
} from 'lucide-react';
import { api } from '../services/api';
import SubmitDeliverableModal from '../components/SubmitDeliverableModal';
import LeaveReviewModal from '../components/LeaveReviewModal';
import './MicroGigs.css';

const TABS = [
  { id: 'all', label: 'All Proposals' },
  { id: 'active', label: 'In Progress' },
  { id: 'revisions', label: 'Revisions Needed' },
  { id: 'submitted', label: 'Under Review' },
  { id: 'completed', label: 'Completed & Paid' },
];

export default function MyGigsStudentPage({ user, onNavigate }) {
  const navigate = useNavigate();
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('all');

  // Modals
  const [activeDeliverableProposal, setActiveDeliverableProposal] = useState(null);
  const [activeReviewGig, setActiveReviewGig] = useState(null);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const data = await api.getStudentProposals(user.id);
      setProposals(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error loading student proposals:', err);
      setError('Could not load your gig proposals.');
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
      all: proposals.length,
      active: proposals.filter((p) => p.status === 'Accepted' || p.status === 'In Progress').length,
      revisions: proposals.filter((p) => p.status === 'Revision Requested').length,
      submitted: proposals.filter((p) => p.status === 'Submitted').length,
      completed: proposals.filter((p) => p.status === 'Completed').length,
    };
  }, [proposals]);

  const visibleProposals = useMemo(() => {
    return proposals.filter((p) => {
      if (activeTab === 'all') return true;
      if (activeTab === 'active') return p.status === 'Accepted' || p.status === 'In Progress';
      if (activeTab === 'revisions') return p.status === 'Revision Requested';
      if (activeTab === 'submitted') return p.status === 'Submitted';
      if (activeTab === 'completed') return p.status === 'Completed';
      return true;
    });
  }, [proposals, activeTab]);

  const totalEarned = useMemo(() => {
    return proposals
      .filter((p) => p.status === 'Completed')
      .reduce((acc, p) => acc + (Number(p.agreed_amount) || Number(p.proposed_price) || 0), 0);
  }, [proposals]);

  const handleWithdraw = async (proposalId, gigTitle) => {
    if (!window.confirm(`Withdraw your proposal for "${gigTitle}"?`)) return;
    try {
      await api.withdrawGigProposal(proposalId, user.id);
      loadData();
    } catch (err) {
      alert(err.message || 'Could not withdraw proposal.');
    }
  };

  return (
    <main className="student-workspace-content micro-gigs-page">
      <section className="gigs-hero">
        <div>
          <span className="small-heading">MY GIG WORK & PROPOSALS</span>
          <h1>My Micro-Gigs</h1>
          <p>Track your submitted proposals, active gig milestones, deliverable submissions, and payment receipts.</p>
        </div>

        <div className="gigs-hero-stats">
          <div className="gigs-stat-pill">
            <CheckCircle2 size={16} color="var(--green)" />
            <span><b>{counts.completed}</b> completed</span>
          </div>
          <div className="gigs-stat-pill">
            <IndianRupee size={16} color="var(--green)" />
            <span><b>₹{totalEarned.toLocaleString()}</b> earned</span>
          </div>
          <button
            type="button"
            className="gig-action-btn primary"
            onClick={() => {
              if (onNavigate) onNavigate('gigs');
              else navigate('/student?tab=gigs');
            }}
            style={{ padding: '8px 16px', borderRadius: '20px' }}
          >
            <Layers size={14} /> Browse Gigs
          </button>
        </div>
      </section>

      {/* Tabs */}
      <div className="tab-pills-group" style={{ marginBottom: '24px' }}>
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

      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--muted)' }}>
          <p>Loading your micro-gigs...</p>
        </div>
      ) : error ? (
        <div style={{ padding: '16px 20px', background: '#fdf2f2', color: '#b43c36', borderRadius: '10px', textAlign: 'center' }}>
          {error}
        </div>
      ) : visibleProposals.length === 0 ? (
        <div className="student-empty" style={{ margin: '40px auto' }}>
          <span><Briefcase size={24} /></span>
          <h3>No micro-gigs in this view</h3>
          <p>
            {activeTab === 'all'
              ? 'You have not submitted any proposals yet. Check out the Micro-Gigs marketplace to find small paid tasks.'
              : `You have no gigs under "${TABS.find((t) => t.id === activeTab)?.label}".`}
          </p>
          {activeTab === 'all' && (
            <button
              type="button"
              className="gig-action-btn primary"
              onClick={() => {
                if (onNavigate) onNavigate('gigs');
                else navigate('/student?tab=gigs');
              }}
              style={{ marginTop: '16px', width: 'auto', padding: '8px 18px' }}
            >
              Explore Open Gigs
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {visibleProposals.map((prop) => {
            const gig = prop.gig || {};
            const isAccepted = prop.status === 'Accepted' || prop.status === 'In Progress';
            const isRevision = prop.status === 'Revision Requested';
            const isCompleted = prop.status === 'Completed';

            return (
              <div key={prop.id} className="proposal-item-card" style={{ padding: '22px' }}>
                <div className="proposal-item-header">
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span className="gig-card-category-tag">{gig.category || 'Gig'}</span>
                      <span className={`gig-status-badge ${prop.status.toLowerCase().replace(' ', '-')}`}>
                        {prop.status}
                      </span>
                    </div>
                    <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--ink)' }}>
                      {gig.title || prop.gig_title}
                    </h3>
                    <div className="gig-card-company" style={{ margin: '4px 0 0' }}>
                      <Briefcase size={14} />
                      <span>{gig.company_name}</span>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div className="gig-budget-amount">
                      <span>Agreed Payment</span>
                      <strong>₹{prop.agreed_amount || prop.proposed_price}</strong>
                    </div>
                    <small style={{ color: 'var(--muted)', display: 'block', marginTop: '4px' }}>
                      Status: {prop.payment_status || 'Agreed'}
                    </small>
                  </div>
                </div>

                {/* Pitch */}
                <p className="proposal-pitch">
                  <strong>Your Pitch:</strong> "{prop.pitch}"
                </p>

                {/* Revision alert */}
                {isRevision && prop.deliverables?.revisions?.length > 0 && (
                  <div className="revision-alert-box">
                    <h4><RotateCcw size={15} /> Revision Requested by Recruiter:</h4>
                    <p>{prop.deliverables.revisions[prop.deliverables.revisions.length - 1].feedback}</p>
                  </div>
                )}

                {/* Deliverables summary */}
                {prop.deliverables && (
                  <div style={{ background: 'var(--cream)', borderRadius: '8px', padding: '12px', fontSize: '13px' }}>
                    <strong>Submitted Work:</strong>{' '}
                    {prop.deliverables.links && (
                      <a href={prop.deliverables.links.startsWith('http') ? prop.deliverables.links : `https://${prop.deliverables.links}`} target="_blank" rel="noreferrer" style={{ color: 'var(--green)', fontWeight: 600 }}>
                        {prop.deliverables.links}
                      </a>
                    )}
                    {prop.deliverables.notes && (
                      <p style={{ margin: '4px 0 0', color: 'var(--muted)' }}>
                        {prop.deliverables.notes}
                      </p>
                    )}
                  </div>
                )}

                {/* Completed Payment Record */}
                {isCompleted && (
                  <div className="payment-record-card">
                    <div className="payment-record-info">
                      <strong><CheckCircle2 size={16} style={{ display: 'inline', verticalAlign: 'middle' }} /> Agreed Payment Released: ₹{prop.agreed_amount || prop.proposed_price}</strong>
                      <small>Ref: {prop.payment_reference || 'REF-GIG'} · Transferred upon recruiter approval</small>
                    </div>
                    <button
                      type="button"
                      className="gig-action-btn primary"
                      onClick={() => setActiveReviewGig({ gig, prop })}
                      style={{ padding: '6px 14px' }}
                    >
                      <Star size={14} /> Review Recruiter
                    </button>
                  </div>
                )}

                {/* Actions */}
                <div className="proposal-item-meta" style={{ marginTop: '8px' }}>
                  <small style={{ color: 'var(--muted)' }}>
                    Est. delivery: {prop.estimated_time} · Deadline: {gig.deadline}
                  </small>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="gig-action-btn secondary"
                      onClick={() => navigate(`/gigs/${prop.gig_id}`)}
                    >
                      <Eye size={13} /> View Gig Details
                    </button>

                    {isAccepted && (
                      <button
                        type="button"
                        className="gig-action-btn primary"
                        onClick={() => setActiveDeliverableProposal({ prop, gig })}
                      >
                        <Send size={13} /> Submit Deliverables
                      </button>
                    )}

                    {isRevision && (
                      <button
                        type="button"
                        className="gig-action-btn primary"
                        onClick={() => setActiveDeliverableProposal({ prop, gig })}
                        style={{ background: '#cf1322', borderColor: '#cf1322' }}
                      >
                        <RotateCcw size={13} /> Resubmit Deliverables
                      </button>
                    )}

                    {prop.status === 'Submitted' && (
                      <button
                        type="button"
                        className="gig-action-btn secondary"
                        onClick={() => handleWithdraw(prop.id, gig.title || prop.gig_title)}
                        style={{ color: 'var(--error)' }}
                      >
                        <XCircle size={13} /> Withdraw Proposal
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Deliverable Modal */}
      {activeDeliverableProposal && (
        <SubmitDeliverableModal
          proposal={activeDeliverableProposal.prop}
          gig={activeDeliverableProposal.gig}
          user={user}
          onClose={() => setActiveDeliverableProposal(null)}
          onSuccess={loadData}
        />
      )}

      {/* Leave Review Modal */}
      {activeReviewGig && (
        <LeaveReviewModal
          gig={activeReviewGig.gig}
          reviewee={{ id: activeReviewGig.gig.recruiter_id, name: activeReviewGig.gig.company_name || activeReviewGig.gig.recruiter_name }}
          user={user}
          onClose={() => setActiveReviewGig(null)}
          onSuccess={loadData}
        />
      )}
    </main>
  );
}
