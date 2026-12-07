import React, { useState } from 'react';
import { X, CheckCircle2, RotateCcw, ExternalLink } from 'lucide-react';
import { api } from '../services/api';
import { useNotifications } from '../context/NotificationContext';

export default function ReviewDeliverableModal({ proposal, gig, user, onClose, onSuccess }) {
  const { addNotification } = useNotifications();
  const [feedback, setFeedback] = useState('');
  const [activeTab, setActiveTab] = useState('review'); // 'review' | 'request-revision'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const deliverables = proposal?.deliverables || {};

  const handleApprove = async () => {
    setLoading(true);
    setError('');
    try {
      await api.reviewGigDeliverable(proposal.id, user.id, {
        action: 'Approve',
      });

      addNotification({
        title: 'Gig Completed & Approved',
        body: `You approved ${proposal.student_name}'s deliverables for "${gig?.title || proposal?.gig_title}". Agreed payment marked as released.`,
        type: 'gig',
      });

      addNotification({
        title: 'Deliverables Approved! Payment Released',
        body: `Congratulations! Your deliverables for "${gig?.title || proposal?.gig_title}" were approved by ${user?.name || 'the recruiter'}. Agreed payment of ₹${proposal.agreed_amount || gig?.budget} has been marked released.`,
        type: 'gig',
        recipient: { role: 'Student', id: proposal.student_id },
      });

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not approve deliverables.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestRevision = async (e) => {
    e.preventDefault();
    if (!feedback.trim()) {
      setError('Please provide specific feedback explaining what needs revision.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.reviewGigDeliverable(proposal.id, user.id, {
        action: 'Revision',
        feedbackNotes: feedback.trim(),
      });

      addNotification({
        title: 'Revision Requested',
        body: `You requested revisions from ${proposal.student_name} for "${gig?.title || proposal?.gig_title}".`,
        type: 'gig',
      });

      addNotification({
        title: 'Revision Requested on Micro-Gig',
        body: `${user?.name || 'The recruiter'} requested revisions on your work for "${gig?.title || proposal?.gig_title}": "${feedback.trim()}"`,
        type: 'gig',
        recipient: { role: 'Student', id: proposal.student_id },
      });

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not submit revision request.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="kairos-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="review-modal-title">
      <div className="kairos-modal" style={{ width: 'min(100%, 640px)' }} onClick={(e) => e.stopPropagation()}>
        <div className="kairos-modal-header">
          <div>
            <span className="small-heading">REVIEW DELIVERABLES</span>
            <h2 id="review-modal-title">{gig?.title || proposal?.gig_title}</h2>
          </div>
          <button type="button" className="kairos-modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{ marginBottom: '16px', padding: '10px 14px', background: '#fdf2f2', color: '#b43c36', borderRadius: '8px', fontSize: '13px' }}>
            {error}
          </div>
        )}

        <div style={{ background: 'var(--cream)', borderRadius: '12px', padding: '16px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <strong>Student: {proposal?.student_name}</strong>
            <small style={{ color: 'var(--muted)' }}>
              Submitted {deliverables.submitted_at ? new Date(deliverables.submitted_at).toLocaleDateString() : 'recently'}
            </small>
          </div>

          {deliverables.links && (
            <div style={{ marginBottom: '10px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                Deliverable Links:
              </span>
              <a
                href={deliverables.links.startsWith('http') ? deliverables.links : `https://${deliverables.links}`}
                target="_blank"
                rel="noreferrer"
                style={{ color: 'var(--green)', fontWeight: 700, fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '5px', wordBreak: 'break-all' }}
              >
                <ExternalLink size={14} /> {deliverables.links}
              </a>
            </div>
          )}

          {deliverables.files && deliverables.files.length > 0 && (
            <div style={{ marginBottom: '10px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                Files & Assets:
              </span>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {deliverables.files.map((file, idx) => (
                  <span key={idx} className="gig-skill-chip" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <FileText size={12} /> {file}
                  </span>
                ))}
              </div>
            </div>
          )}

          {deliverables.notes && (
            <div>
              <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', textTransform: 'uppercase', display: 'block', marginBottom: '4px' }}>
                Student Notes:
              </span>
              <p style={{ margin: 0, fontSize: '13px', color: 'var(--ink)', lineHeight: 1.5 }}>
                {deliverables.notes}
              </p>
            </div>
          )}
        </div>

        {activeTab === 'review' ? (
          <div>
            <p style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '20px' }}>
              Carefully review the submitted work against the gig requirements. You can approve and release the agreed payment (₹{proposal?.agreed_amount || gig?.budget}), or request revisions with detailed instructions.
            </p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="gig-action-btn secondary"
                onClick={() => setActiveTab('request-revision')}
                disabled={loading}
              >
                <RotateCcw size={14} /> Request Revision
              </button>
              <button
                type="button"
                className="gig-action-btn primary"
                onClick={handleApprove}
                disabled={loading}
              >
                <CheckCircle2 size={14} /> {loading ? 'Approving...' : 'Approve & Release Payment'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRequestRevision}>
            <div className="kairos-form-group">
              <label htmlFor="revisionFeedback">Specific Revision Instructions *</label>
              <textarea
                id="revisionFeedback"
                placeholder="Explain clearly what changes, improvements, or fixes are needed..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                rows={4}
                required
              />
              <small style={{ color: 'var(--muted)', fontSize: '11px' }}>The student will be notified and can submit an updated deliverable.</small>
            </div>

            <div className="kairos-modal-footer">
              <button
                type="button"
                className="gig-action-btn secondary"
                onClick={() => setActiveTab('review')}
                disabled={loading}
              >
                Back to Review
              </button>
              <button
                type="submit"
                className="gig-action-btn primary"
                style={{ background: '#cf1322', borderColor: '#cf1322' }}
                disabled={loading}
              >
                {loading ? 'Sending...' : 'Send Revision Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
