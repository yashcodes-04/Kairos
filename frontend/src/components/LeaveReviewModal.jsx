import React, { useState } from 'react';
import { X, Star, Send } from 'lucide-react';
import { api } from '../services/api';
import { useNotifications } from '../context/NotificationContext';

export default function LeaveReviewModal({ gig, reviewee, user, onClose, onSuccess }) {
  const { addNotification } = useNotifications();
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isStudent = user.role === 'Student';
  const targetRole = isStudent ? 'Recruiter' : 'Student';
  const targetName = reviewee?.name || (isStudent ? gig?.company_name || gig?.recruiter_name : reviewee?.student_name);
  const targetId = reviewee?.id || (isStudent ? gig?.recruiter_id : reviewee?.student_id);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) {
      setError('Please provide a brief review comment.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await api.submitGigReview({
        gigId: gig.id,
        reviewerId: user.id,
        reviewerRole: user.role,
        revieweeId: targetId,
        revieweeRole: targetRole,
        rating,
        comment: comment.trim(),
      });

      addNotification({
        title: 'Review submitted',
        body: `Your review for ${targetName} on "${gig.title}" has been published.`,
        type: 'gig',
      });

      addNotification({
        title: 'New review received',
        body: `${user.name || 'A user'} gave you a ${rating}-star review for "${gig.title}".`,
        type: 'gig',
        recipient: { role: targetRole, id: targetId },
      });

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not submit review.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="kairos-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="review-modal-title">
      <div className="kairos-modal" style={{ width: 'min(100%, 500px)' }} onClick={(e) => e.stopPropagation()}>
        <div className="kairos-modal-header">
          <div>
            <span className="small-heading">MUTUAL REVIEW</span>
            <h2 id="review-modal-title">Review {targetName}</h2>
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
          <div className="kairos-form-group" style={{ textAlign: 'center', marginBottom: '20px' }}>
            <label style={{ marginBottom: '10px', display: 'block' }}>Rating</label>
            <div className="star-rating-row" style={{ justifyContent: 'center' }}>
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = (hoverRating || rating) >= star;
                return (
                  <button
                    key={star}
                    type="button"
                    className={`star-rating-btn ${filled ? 'filled' : ''}`}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    aria-label={`${star} star`}
                  >
                    <Star size={28} fill={filled ? '#faad14' : 'none'} color={filled ? '#faad14' : 'var(--muted)'} />
                  </button>
                );
              })}
            </div>
            <small style={{ color: 'var(--muted)', display: 'block', marginTop: '6px' }}>
              {rating === 5 ? '5 Stars - Exceptional' : rating === 4 ? '4 Stars - Great' : rating === 3 ? '3 Stars - Average' : rating === 2 ? '2 Stars - Needs Improvement' : '1 Star - Poor'}
            </small>
          </div>

          <div className="kairos-form-group">
            <label htmlFor="reviewComment">Your Feedback *</label>
            <textarea
              id="reviewComment"
              placeholder={`Share how it was collaborating with ${targetName}...`}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              required
            />
          </div>

          <div className="kairos-modal-footer">
            <button type="button" className="gig-action-btn secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="gig-action-btn primary" disabled={loading}>
              {loading ? 'Submitting...' : 'Publish Review'} <Send size={14} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
