import React, { useState } from 'react';
import { X, ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import { useNotifications } from '../context/NotificationContext';

const CATEGORIES = [
  'Development',
  'Design',
  'Writing',
  'Video & Media',
  'Marketing',
  'Data & AI',
];

export default function CreateGigModal({ user, onClose, onSuccess }) {
  const { addNotification } = useNotifications();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [skills, setSkills] = useState('');
  const [budget, setBudget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [deliverables, setDeliverables] = useState('');
  const [vacancies, setVacancies] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !description.trim() || !category || !budget || !deadline || !deliverables.trim()) {
      setError('Please fill in all required gig details.');
      return;
    }

    const budgetNum = Number(budget);
    if (!budgetNum || budgetNum < 100) {
      setError('Minimum budget is ₹100.');
      return;
    }

    const vacNum = Number(vacancies);
    if (!vacNum || vacNum < 1) {
      setError('Vacancies must be at least 1.');
      return;
    }

    setLoading(true);
    try {
      const skillsArray = skills
        ? skills.split(',').map((s) => s.trim()).filter(Boolean)
        : [];

      await api.createGig({
        recruiterId: user.id,
        title: title.trim(),
        description: description.trim(),
        category,
        skills: skillsArray,
        budget: budgetNum,
        deadline,
        deliverables: deliverables.trim(),
        vacancies: vacNum,
      });

      addNotification({
        title: 'Micro-Gig Published',
        body: `"${title.trim()}" is now live in the marketplace for students to explore.`,
        type: 'gig',
      });

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not publish gig.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="kairos-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="create-gig-modal-title">
      <div className="kairos-modal" style={{ width: 'min(100%, 640px)' }} onClick={(e) => e.stopPropagation()}>
        <div className="kairos-modal-header">
          <div>
            <span className="small-heading">NEW MICRO-GIG</span>
            <h2 id="create-gig-modal-title">Post a Small Task or Project</h2>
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
            <label htmlFor="gigTitle">Gig Title *</label>
            <input
              id="gigTitle"
              type="text"
              placeholder="e.g. Redesign Mobile Checkout Flow in Figma"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="kairos-form-row">
            <div className="kairos-form-group">
              <label htmlFor="gigCategory">Category *</label>
              <select id="gigCategory" value={category} onChange={(e) => setCategory(e.target.value)} required>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="kairos-form-group">
              <label htmlFor="gigSkills">Required Skills (comma separated) *</label>
              <input
                id="gigSkills"
                type="text"
                placeholder="e.g. Figma, UI/UX, Prototyping"
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="kairos-form-row">
            <div className="kairos-form-group">
              <label htmlFor="gigBudget">Budget (₹) *</label>
              <input
                id="gigBudget"
                type="number"
                min="100"
                step="50"
                placeholder="e.g. 2500"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                required
              />
            </div>

            <div className="kairos-form-group">
              <label htmlFor="gigDeadline">Target Deadline *</label>
              <input
                id="gigDeadline"
                type="date"
                value={deadline}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setDeadline(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="kairos-form-group">
            <label htmlFor="gigVacancies">Vacancies (Students needed) *</label>
            <input
              id="gigVacancies"
              type="number"
              min="1"
              max="10"
              value={vacancies}
              onChange={(e) => setVacancies(e.target.value)}
              required
            />
            <small style={{ color: 'var(--muted)', fontSize: '11px' }}>Number of students who can be accepted to complete this task</small>
          </div>

          <div className="kairos-form-group">
            <label htmlFor="gigDescription">Description & Scope *</label>
            <textarea
              id="gigDescription"
              placeholder="Outline the task details, context, expectations, and any reference materials..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              required
            />
          </div>

          <div className="kairos-form-group">
            <label htmlFor="gigDeliverables">Expected Deliverables *</label>
            <textarea
              id="gigDeliverables"
              placeholder="Clearly state what must be turned in (e.g., Figma link with 3 frames, GitHub repo with tests, 1080p MP4 file)..."
              value={deliverables}
              onChange={(e) => setDeliverables(e.target.value)}
              rows={2}
              required
            />
          </div>

          <div className="kairos-modal-footer">
            <button type="button" className="gig-action-btn secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="gig-action-btn primary" disabled={loading}>
              {loading ? 'Publishing...' : 'Publish Micro-Gig'} <ArrowRight size={14} />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
