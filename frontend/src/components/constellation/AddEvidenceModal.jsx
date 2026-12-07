import React, { useEffect, useState } from 'react';
import { Award, Briefcase, CheckCircle2, FileText, FolderKanban, X } from 'lucide-react';
import { api } from '../../services/api';

export default function AddEvidenceModal({
  studentId,
  skill,
  onSubmitEvidence,
  onClose,
}) {
  const [mode, setMode] = useState('existing'); // 'existing' | 'manual'
  const [sources, setSources] = useState({ projects: [], microGigs: [], workshops: [], jobs: [] });
  const [loadingSources, setLoadingSources] = useState(true);
  const [selectedSource, setSelectedSource] = useState(null);

  // Manual entry fields
  const [title, setTitle] = useState('');
  const [evidenceType, setEvidenceType] = useState('Certificate');
  const [description, setDescription] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [requestVerification, setRequestVerification] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.getAvailableEvidenceSources(studentId)
      .then((data) => {
        if (active) setSources(data || { projects: [], microGigs: [], workshops: [], jobs: [] });
      })
      .catch(() => {
        if (active) setSources({ projects: [], microGigs: [], workshops: [], jobs: [] });
      })
      .finally(() => {
        if (active) setLoadingSources(false);
      });
    return () => { active = false; };
  }, [studentId]);

  const existingItems = [
    ...sources.microGigs.map((item) => ({ ...item, group: 'Approved Micro-Gigs', icon: Briefcase })),
    ...sources.projects.map((item) => ({ ...item, group: 'Portfolio Projects', icon: FolderKanban })),
    ...sources.workshops.map((item) => ({ ...item, group: 'Skill Exchange Workshops', icon: FileText })),
    ...sources.jobs.map((item) => ({ ...item, group: 'Accepted Roles', icon: Award })),
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    let payload;
    if (mode === 'existing') {
      if (!selectedSource) {
        setError('Please select a Kairos project, Micro-Gig, or workshop, or switch to manual submission.');
        return;
      }
      payload = {
        skillId: skill.skill_id,
        title: selectedSource.title,
        evidenceType: selectedSource.evidence_type,
        sourceId: selectedSource.source_id,
        description: selectedSource.description,
        referenceUrl: selectedSource.reference_url,
        requestVerification: selectedSource.auto_verified ? false : requestVerification,
      };
    } else {
      if (!title.trim()) {
        setError('Please enter an evidence title.');
        return;
      }
      payload = {
        skillId: skill.skill_id,
        title: title.trim(),
        evidenceType,
        sourceId: '',
        description: description.trim(),
        referenceUrl: referenceUrl.trim(),
        requestVerification,
      };
    }

    setSubmitting(true);
    try {
      await onSubmitEvidence(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not attach evidence.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="kairos-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="add-evidence-title">
      <div className="kairos-modal" style={{ width: 'min(100%, 620px)' }} onClick={(e) => e.stopPropagation()}>
        <div className="kairos-modal-header">
          <div>
            <span className="small-heading">SUPPORTING EVIDENCE · {skill.name}</span>
            <h2 id="add-evidence-title">Attach Evidence for {skill.name}</h2>
          </div>
          <button type="button" className="kairos-modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={20} />
          </button>
        </div>

        {error && (
          <div style={{ marginBottom: '14px', padding: '10px 14px', background: '#fdf2f2', color: '#b43c36', borderRadius: '8px', fontSize: '13px' }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button
            type="button"
            className={`constellation-btn ${mode === 'existing' ? 'primary' : 'secondary'}`}
            onClick={() => setMode('existing')}
          >
            Link Existing Kairos Activity
          </button>
          <button
            type="button"
            className={`constellation-btn ${mode === 'manual' ? 'primary' : 'secondary'}`}
            onClick={() => setMode('manual')}
          >
            Submit Certificate / External Work
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'existing' ? (
            <div style={{ marginBottom: '16px' }}>
              {loadingSources ? (
                <p style={{ color: 'var(--muted)', fontSize: '13px' }}>Loading your Kairos projects, Micro-Gigs, and workshops...</p>
              ) : existingItems.length === 0 ? (
                <div style={{ padding: '18px', borderRadius: '10px', background: 'var(--cream)', border: '1px dashed var(--line)', fontSize: '13px', color: 'var(--muted)' }}>
                  No projects, completed Micro-Gigs, or workshops found yet. Complete a task or switch to “Submit Certificate / External Work”.
                </div>
              ) : (
                <div style={{ maxHeight: '240px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {existingItems.map((item) => {
                    const isSelected = selectedSource?.source_id === item.source_id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.source_id}
                        type="button"
                        onClick={() => setSelectedSource(item)}
                        style={{
                          textAlign: 'left',
                          padding: '11px 13px',
                          borderRadius: '10px',
                          border: `1.5px solid ${isSelected ? 'var(--green)' : 'var(--line)'}`,
                          background: isSelected ? 'var(--light-green)' : 'var(--cream)',
                          color: 'var(--ink)',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700, fontSize: '13px' }}>
                            <Icon size={14} color="var(--green)" /> {item.title}
                          </span>
                          {item.auto_verified ? (
                            <span className="verification-badge verified">
                              <CheckCircle2 size={10} style={{ display: 'inline', verticalAlign: 'middle' }} /> Approved Gig
                            </span>
                          ) : (
                            <span className="evidence-type-badge">{item.evidence_type}</span>
                          )}
                        </div>
                        {item.description && (
                          <p style={{ margin: '4px 0 0', fontSize: '11px', color: 'var(--muted)' }}>
                            {item.description}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="kairos-form-row">
                <div className="kairos-form-group">
                  <label htmlFor="evidenceTitle">Evidence Title *</label>
                  <input
                    id="evidenceTitle"
                    type="text"
                    placeholder="e.g. Meta React Basics Certificate, Open-source PR"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                  />
                </div>
                <div className="kairos-form-group">
                  <label htmlFor="evidenceType">Evidence Type *</label>
                  <select id="evidenceType" value={evidenceType} onChange={(e) => setEvidenceType(e.target.value)}>
                    <option value="Certificate">Certificate</option>
                    <option value="External Link">External Link</option>
                    <option value="Project">External Project</option>
                  </select>
                </div>
              </div>

              <div className="kairos-form-group">
                <label htmlFor="evidenceUrl">Reference Link (GitHub, Certificate URL, Live Demo)</label>
                <input
                  id="evidenceUrl"
                  type="text"
                  placeholder="https://..."
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                />
              </div>

              <div className="kairos-form-group">
                <label htmlFor="evidenceDesc">Description</label>
                <textarea
                  id="evidenceDesc"
                  rows={3}
                  placeholder="Briefly describe what you built, delivered, or learned..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </>
          )}

          {!(mode === 'existing' && selectedSource?.auto_verified) && (
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--ink)', cursor: 'pointer', marginTop: '6px' }}>
              <input
                type="checkbox"
                checked={requestVerification}
                onChange={(e) => setRequestVerification(e.target.checked)}
              />
              <span>
                <strong>Request recruiter verification</strong> (marks evidence as Pending review for employers viewing your portfolio)
              </span>
            </label>
          )}

          <div className="kairos-modal-footer">
            <button type="button" className="constellation-btn secondary" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="constellation-btn primary" disabled={submitting}>
              {submitting ? 'Saving...' : 'Save Evidence'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
