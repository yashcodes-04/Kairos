import React, { useState } from 'react';
import { X, Send } from 'lucide-react';
import { api } from '../services/api';
import { useNotifications } from '../context/NotificationContext';

export default function SubmitDeliverableModal({ proposal, gig, user, onClose, onSuccess }) {
  const { addNotification } = useNotifications();
  const [links, setLinks] = useState('');
  const [notes, setNotes] = useState('');
  const [filesText, setFilesText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isRevision = proposal?.status === 'Revision Requested';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!links.trim() && !notes.trim() && !filesText.trim()) {
      setError('Please provide at least a link, file reference, or summary of your deliverable.');
      return;
    }

    setLoading(true);
    try {
      const filesArray = filesText
        ? filesText.split(',').map((f) => f.trim()).filter(Boolean)
        : [];

      await api.submitGigDeliverable(proposal.id, user.id, {
        notes: notes.trim(),
        links: links.trim(),
        files: filesArray,
      });

      addNotification({
        title: isRevision ? 'Revisions Submitted' : 'Deliverables Submitted',
        body: `Your deliverables for "${gig?.title || proposal?.gig_title}" have been submitted for review.`,
        type: 'gig',
      });

      addNotification({
        title: isRevision ? 'Deliverable Revisions Ready' : 'New Deliverable Submitted',
        body: `${user.name || 'Student'} submitted ${isRevision ? 'updated revisions' : 'deliverables'} for "${gig?.title || proposal?.gig_title}". Please review.`,
        type: 'gig',
        recipient: { role: 'Recruiter', id: gig?.recruiter_id },
      });

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to submit deliverables.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="kairos-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="deliverable-modal-title">
      <div className="kairos-modal" style={{ width: 'min(100%, 600px)' }} onClick={(e) => e.stopPropagation()}>
        <div className="kairos-modal-header">
          <div>
            <span className="small-heading">{isRevision ? 'RESUBMIT WORK' : 'TURN IN DELIVERABLES'}</span>
            <h2 id="deliverable-modal-title">{gig?.title || proposal?.gig_title}</h2>
          </div>
          <button type="button" className="kairos-modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {isRevision && proposal?.deliverables?.revisions?.length > 0 && (
          <div className="revision-alert-box" style={{ marginBottom: '18px' }}>
            <h4>Feedback from Recruiter:</h4>
            <p>{proposal.deliverables.revisions[proposal.deliverables.revisions.length - 1].feedback}</p>
          </div>
        )}

        {gig?.deliverables && (
          <div className="gig-deliverables-box" style={{ marginBottom: '18px' }}>
            <h3>Required Deliverables:</h3>
            <p>{gig.deliverables}</p>
          </div>
        )}

        {error && (
          <div style={{ marginBottom: '16px', padding: '10px 14px', background: '#fdf2f2', color: '#b43c36', borderRadius: '8px', fontSize: '13px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="kairos-form-group">
            <label htmlFor="deliverableLinks">Deliverable Links (GitHub, Figma, Google Drive, Loom, Live URL) *</label>
            <input
              id="deliverableLinks"
              type="text"
              placeholder="e.g. https://www.figma.com/file/... or https://github.com/..."
              value={links}
              onChange={(e) => setLinks(e.target.value)}
              required
            />
            <small style={{ color: 'var(--muted)', fontSize: '11px' }}>Ensure view/edit access is enabled for the recruiter</small>
          </div>

          <div className="kairos-form-group">
            <label htmlFor="deliverableFiles">Files or Asset References</label>
            <input
              id="deliverableFiles"
              type="text"
              placeholder="e.g. mobile_screens.fig, report.pdf, final_video.mp4"
              value={filesText}
              onChange={(e) => setFilesText(e.target.value)}
            />
            <small style={{ color: 'var(--muted)', fontSize: '11px' }}>Filenames or package references included with your submission</small>
          </div>

          <div className="kairos-form-group">
            <label htmlFor="deliverableNotes">Notes & Implementation Summary</label>
            <textarea
              id="deliverableNotes"
              placeholder="Explain how you completed the task, how to run/test the deliverables, or key highlights..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          <div className="kairos-modal-footer">
            <button type="button" className="gig-action-btn secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="gig-action-btn primary" disabled={loading}>
              {loading ? 'Submitting...' : isRevision ? 'Resubmit Deliverables' : 'Submit for Review'} <Send size={14} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
