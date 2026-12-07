import React, { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  Link2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';

export default function SkillDetailPanel({
  skill,
  pathways,
  onUpdateSkill,
  onRemoveSkill,
  onOpenAddEvidence,
  onRequestVerification,
  onRemoveEvidence,
  onSelectRelatedSkill,
  onAddRelatedSkill,
}) {
  const [note, setNote] = useState(skill?.self_note || '');
  const [savingNote, setSavingNote] = useState(false);

  if (!skill) {
    return (
      <aside className="skill-detail-panel" aria-label="Selected skill details">
        <div style={{ textAlign: 'center', padding: '40px 14px', color: 'var(--muted)' }}>
          <Compass size={28} style={{ marginBottom: '10px', color: 'var(--green)' }} />
          <h2 style={{ margin: '0 0 6px', fontSize: '18px', color: 'var(--ink)' }}>Select a skill node</h2>
          <p style={{ margin: 0, fontSize: '13px', lineHeight: 1.5 }}>
            Click any skill in your constellation to inspect its category, development status, linked projects or Micro-Gigs, and connected pathways.
          </p>
        </div>
      </aside>
    );
  }

  const hasVerifiedEvidence = skill.evidence.some((e) => e.verification_status === 'Verified');
  const matchingPathways = (pathways || []).filter((p) =>
    p.steps.some((step) => Number(step.skill_id) === Number(skill.skill_id))
  );

  const handleSaveNote = async (e) => {
    e.preventDefault();
    setSavingNote(true);
    try {
      await onUpdateSkill(skill.skill_id, { selfNote: note });
    } finally {
      setSavingNote(false);
    }
  };

  return (
    <aside className="skill-detail-panel" aria-label={`Details for ${skill.name}`}>
      <div className="skill-detail-header">
        <div>
          <span className="small-heading">{skill.category}</span>
          <h2>{skill.name}</h2>
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--muted)', lineHeight: 1.45 }}>
            {skill.description}
          </p>
        </div>
        <span className={`skill-status-pill ${skill.status}`}>
          {skill.status === 'verified' ? <CheckCircle2 size={12} /> : skill.status === 'developing' ? <Sparkles size={12} /> : <Compass size={12} />}
          {skill.status}
        </span>
      </div>

      {/* Development Status Controls */}
      <div className="skill-detail-section">
        <h3>Development Status</h3>
        <div className="skill-status-toggle-row">
          <button
            type="button"
            className={`skill-status-btn ${skill.status === 'discovered' ? 'active' : ''}`}
            disabled={hasVerifiedEvidence}
            onClick={() => onUpdateSkill(skill.skill_id, { status: 'discovered' })}
          >
            Discovered
          </button>
          <button
            type="button"
            className={`skill-status-btn ${skill.status === 'developing' ? 'active' : ''}`}
            disabled={hasVerifiedEvidence}
            onClick={() => onUpdateSkill(skill.skill_id, { status: 'developing' })}
          >
            Developing
          </button>
          <button
            type="button"
            className={`skill-status-btn ${skill.status === 'verified' ? 'active' : ''}`}
            disabled
            title="Earned automatically once at least one evidence item is verified"
          >
            Verified {hasVerifiedEvidence ? '✓' : '(needs verified evidence)'}
          </button>
        </div>
        <small style={{ color: 'var(--muted)', fontSize: '11px' }}>
          {hasVerifiedEvidence
            ? 'Verified status is backed by recruiter-verified evidence.'
            : 'Link an approved Micro-Gig or get project evidence verified by a recruiter to reach Verified.'}
        </small>
      </div>

      {/* Student Reflection Note */}
      <form className="skill-detail-section" onSubmit={handleSaveNote}>
        <h3>Personal Focus Note</h3>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What are you currently practicing with this skill?"
            style={{
              flex: 1,
              padding: '8px 10px',
              borderRadius: '8px',
              border: '1px solid var(--line)',
              background: 'var(--cream)',
              color: 'var(--ink)',
              fontSize: '12px',
              fontFamily: 'inherit',
            }}
          />
          <button
            type="submit"
            className="constellation-btn secondary"
            disabled={savingNote || note === (skill.self_note || '')}
          >
            {savingNote ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>

      {/* Evidence Section */}
      <div className="skill-detail-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>Supporting Evidence ({skill.evidence.length})</h3>
          <button
            type="button"
            className="constellation-btn primary"
            onClick={() => onOpenAddEvidence(skill)}
            style={{ padding: '5px 10px', fontSize: '11px' }}
          >
            <Plus size={13} /> Add Evidence
          </button>
        </div>

        {skill.evidence.length === 0 ? (
          <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--cream)', border: '1px dashed var(--line)', fontSize: '12px', color: 'var(--muted)' }}>
            No evidence attached yet. Link an existing project, approved Micro-Gig, Skill Exchange workshop, or external certificate.
          </div>
        ) : (
          <div className="evidence-list">
            {skill.evidence.map((item) => {
              const badgeClass = item.verification_status.toLowerCase().replace(' ', '-');
              return (
                <div key={item.id} className="evidence-item-card">
                  <div className="evidence-item-top">
                    <div>
                      <span className="evidence-type-badge" style={{ marginRight: '6px' }}>{item.evidence_type}</span>
                      <strong>{item.title}</strong>
                    </div>
                    <span className={`verification-badge ${badgeClass}`}>
                      {item.verification_status}
                    </span>
                  </div>

                  {item.description && (
                    <p style={{ margin: 0, fontSize: '12px', color: 'var(--muted)', lineHeight: 1.45 }}>
                      {item.description}
                    </p>
                  )}

                  {item.reference_url && (
                    <a
                      href={item.reference_url.startsWith('http') ? item.reference_url : `https://${item.reference_url}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: '11px', color: 'var(--green)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none' }}
                    >
                      <ExternalLink size={12} /> View reference
                    </a>
                  )}

                  {item.reviewer_note && (
                    <p style={{ margin: 0, fontSize: '11px', color: item.verification_status === 'Rejected' ? 'var(--error)' : 'var(--green)' }}>
                      <strong>Reviewer ({item.reviewer_name}):</strong> {item.reviewer_note}
                    </p>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px', gap: '8px', flexWrap: 'wrap' }}>
                    <small style={{ color: 'var(--muted)', fontSize: '10px' }}>
                      Submitted {new Date(item.submitted_at).toLocaleDateString()}
                    </small>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {(item.verification_status === 'Self-submitted' || item.verification_status === 'Rejected') && (
                        <button
                          type="button"
                          className="constellation-btn secondary"
                          onClick={() => onRequestVerification(item.id)}
                          style={{ padding: '4px 8px', fontSize: '10px' }}
                        >
                          <ShieldCheck size={12} /> Request Verification
                        </button>
                      )}
                      <button
                        type="button"
                        className="constellation-btn danger"
                        onClick={() => onRemoveEvidence(item.id)}
                        style={{ padding: '4px 8px', fontSize: '10px' }}
                      >
                        <Trash2 size={11} /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Connected / Related Skills */}
      <div className="skill-detail-section">
        <h3>Related Skills ({skill.related_skills.length})</h3>
        {skill.related_skills.length === 0 ? (
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--muted)' }}>
            No predefined links mapped for this custom skill yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
            {skill.related_skills.map((rel) => (
              rel.is_owned ? (
                <button
                  key={`${rel.direction}-${rel.id}`}
                  type="button"
                  className="related-skill-chip owned"
                  onClick={() => onSelectRelatedSkill(rel.id)}
                  title={`${rel.direction === 'leads_to' ? 'Leads to' : 'Builds on'} · ${rel.label}`}
                >
                  <Link2 size={11} /> {rel.name}
                </button>
              ) : (
                <button
                  key={`${rel.direction}-${rel.id}`}
                  type="button"
                  className="related-skill-chip"
                  onClick={() => onAddRelatedSkill(rel)}
                  title={`Click to add ${rel.name} (${rel.label})`}
                >
                  <Plus size={11} /> {rel.name}
                </button>
              )
            ))}
          </div>
        )}
      </div>

      {/* Relevant Pathways */}
      {matchingPathways.length > 0 && (
        <div className="skill-detail-section">
          <h3>Connected Pathways</h3>
          {matchingPathways.map((pathway) => (
            <div
              key={pathway.id}
              style={{ padding: '10px 12px', borderRadius: '9px', background: 'var(--cream)', border: '1px solid var(--line)', fontSize: '12px' }}
            >
              <strong>{pathway.name}</strong>
              <span style={{ color: 'var(--muted)', display: 'block', fontSize: '11px', marginTop: '2px' }}>
                {pathway.added_count} of {pathway.total_steps} pathway skills added ({pathway.verified_count} verified)
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Remove Skill */}
      <div style={{ borderTop: '1px solid var(--line)', paddingTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <small style={{ color: 'var(--muted)', fontSize: '11px' }}>
          Updates sync with your public portfolio.
        </small>
        <button
          type="button"
          className="constellation-btn danger"
          onClick={() => onRemoveSkill(skill)}
        >
          <Trash2 size={13} /> Remove Skill
        </button>
      </div>
    </aside>
  );
}
