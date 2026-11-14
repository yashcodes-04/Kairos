import React, { useState } from 'react';
import { X, Send } from 'lucide-react';
import { api } from '../services/api';
import { useNotifications } from '../context/NotificationContext';

export default function SubmitProposalModal({ gig, user, onClose, onSuccess }) {
  const { addNotification } = useNotifications();
  const [pitch, setPitch] = useState('');
  const [proposedPrice, setProposedPrice] = useState(gig?.budget || '');
  const [estimatedTime, setEstimatedTime] = useState('');
  const [portfolioLinks, setPortfolioLinks] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!pitch.trim()) {
      setError('Please provide your pitch or approach for this gig.');
      return;
    }
    const priceNum = Number(proposedPrice);
    if (!priceNum || priceNum < 50) {
      setError('Please enter a valid proposed price (minimum ₹50).');
      return;
    }
    if (!estimatedTime.trim()) {
      setError('Please indicate your estimated turnaround time (e.g., 2 days, 1 week).');
      return;
    }

    setLoading(true);
    try {
      await api.submitGigProposal({
        gigId: gig.id,
        studentId: user.id,
        pitch: pitch.trim(),
        proposedPrice: priceNum,
        estimatedTime: estimatedTime.trim(),
        portfolioLinks: portfolioLinks.trim(),
      });

      addNotification({
        title: 'Proposal submitted',
        body: `Your proposal for "${gig.title}" has been sent to the recruiter.`,
        type: 'gig',
      });

      addNotification({
        title: 'New gig proposal',
        body: `${user.name || 'A student'} submitted a proposal for "${gig.title}".`,
        type: 'gig',
        recipient: { role: 'Recruiter', id: gig.recruiter_id },
      });

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to submit proposal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="kairos-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="proposal-modal-title">
      <div className="kairos-modal" onClick={(e) => e.stopPropagation()}>
        <div className="kairos-modal-header">
          <div>
            <span className="small-heading">SUBMIT PROPOSAL</span>
            <h2 id="proposal-modal-title">{gig.title}</h2>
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

        <form onSubmit={handleSubmit}>
          <div className="kairos-form-group">
            <label htmlFor="proposalPitch">Your Pitch / Approach *</label>
            <textarea
              id="proposalPitch"
              placeholder="Explain how you will complete this gig, your relevant experience, and tools you will use..."
              value={pitch}
              onChange={(e) => setPitch(e.target.value)}
              rows={4}
              required
            />
          </div>

          <div className="kairos-form-row">
            <div className="kairos-form-group">
              <label htmlFor="proposalPrice">Proposed Price (₹) *</label>
              <div style={{ position: 'relative' }}>
                <input
                  id="proposalPrice"
                  type="number"
                  min="50"
                  max="100000"
                  value={proposedPrice}
                  onChange={(e) => setProposedPrice(e.target.value)}
                  placeholder={`Gig budget: ₹${gig.budget}`}
                  required
                />
              </div>
              <small style={{ color: 'var(--muted)', fontSize: '11px' }}>Recruiter's budget: ₹{gig.budget}</small>
            </div>

            <div className="kairos-form-group">
              <label htmlFor="proposalTime">Estimated Delivery Time *</label>
              <input
                id="proposalTime"
                type="text"
                placeholder="e.g. 2 days, 3 days, 1 week"
                value={estimatedTime}
                onChange={(e) => setEstimatedTime(e.target.value)}
                required
              />
              <small style={{ color: 'var(--muted)', fontSize: '11px' }}>Deadline: {gig.deadline}</small>
            </div>
          </div>

          <div className="kairos-form-group">
            <label htmlFor="proposalPortfolio">Portfolio / Proof of Work Links</label>
            <input
              id="proposalPortfolio"
              type="text"
              placeholder="e.g. GitHub link, Figma preview, Google Drive portfolio, live project"
              value={portfolioLinks}
              onChange={(e) => setPortfolioLinks(e.target.value)}
            />
            <small style={{ color: 'var(--muted)', fontSize: '11px' }}>Links to past samples demonstrating relevant skills</small>
          </div>

          <div className="kairos-modal-footer">
            <button type="button" className="gig-action-btn secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="gig-action-btn primary" disabled={loading}>
              {loading ? 'Submitting...' : 'Send Proposal'} <Send size={14} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
