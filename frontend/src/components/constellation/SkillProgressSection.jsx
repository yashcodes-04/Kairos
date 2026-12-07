import React from 'react';
import { Clock, FileCheck2 } from 'lucide-react';

export default function SkillProgressSection({ stats, recentEvidence, history, skills }) {
  const skillNameById = new Map((skills || []).map((s) => [Number(s.skill_id), s.name]));

  const recentlyUpdated = [...(skills || [])]
    .sort((a, b) => new Date(b.updated_at || b.added_at) - new Date(a.updated_at || a.added_at))
    .slice(0, 4);

  return (
    <section className="constellation-panel-card" aria-label="Skill progress and development history">
      <span className="small-heading">PROGRESS & EVIDENCE LOG</span>
      <h2>Development History</h2>
      <p style={{ margin: '0 0 14px', fontSize: '13px', color: 'var(--muted)' }}>
        Every metric below is calculated directly from your added skills and submitted evidence.
      </p>

      {/* Explainable Progress Ratios */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '10px', marginBottom: '18px' }}>
        <div className="pathway-card" style={{ marginTop: 0 }}>
          <small style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 700 }}>Evidence Verification</small>
          <strong style={{ display: 'block', fontSize: '17px', marginTop: '3px', color: 'var(--ink)' }}>
            {stats?.verifiedEvidence || 0} / {stats?.totalEvidence || 0} verified
          </strong>
          <small style={{ fontSize: '11px', color: 'var(--muted)' }}>
            {stats?.pendingVerificationEvidence || 0} awaiting recruiter review
          </small>
        </div>

        <div className="pathway-card" style={{ marginTop: 0 }}>
          <small style={{ fontSize: '11px', color: 'var(--muted)', fontWeight: 700 }}>Recently Updated Skills</small>
          {recentlyUpdated.length === 0 ? (
            <p style={{ margin: '4px 0 0', fontSize: '12px', color: 'var(--muted)' }}>No skills added yet.</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '6px' }}>
              {recentlyUpdated.map((s) => (
                <span key={s.skill_id} className="evidence-type-badge" style={{ color: 'var(--ink)' }}>
                  {s.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Evidence Submissions */}
      <div style={{ marginBottom: '18px' }}>
        <h3 style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--muted)', margin: '0 0 8px' }}>
          <FileCheck2 size={13} style={{ verticalAlign: 'middle', marginRight: '5px' }} />
          Recent Evidence Submissions
        </h3>
        {!recentEvidence || recentEvidence.length === 0 ? (
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--muted)' }}>No evidence submitted yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {recentEvidence.slice(0, 4).map((ev) => (
              <div key={ev.id} className="history-item" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ fontSize: '12px', color: 'var(--ink)', display: 'block' }}>{ev.title}</strong>
                  <small style={{ fontSize: '11px', color: 'var(--muted)' }}>
                    {skillNameById.get(Number(ev.skill_id)) || 'Skill'} · {ev.evidence_type} · {new Date(ev.submitted_at).toLocaleDateString()}
                  </small>
                </div>
                <span className={`verification-badge ${ev.verification_status.toLowerCase().replace(' ', '-')}`}>
                  {ev.verification_status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Timeline */}
      <div>
        <h3 style={{ fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--muted)', margin: '0 0 8px' }}>
          <Clock size={13} style={{ verticalAlign: 'middle', marginRight: '5px' }} />
          Skill Development Timeline
        </h3>
        {!history || history.length === 0 ? (
          <p style={{ margin: 0, fontSize: '12px', color: 'var(--muted)' }}>Your skill activity timeline will appear here as you add skills and evidence.</p>
        ) : (
          <div className="history-timeline">
            {history.slice(0, 6).map((item) => (
              <div key={item.id} className="history-item">
                <span className="history-dot" />
                <div>
                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--ink)' }}>{item.summary}</p>
                  <small style={{ fontSize: '10px', color: 'var(--muted)' }}>
                    {new Date(item.created_at).toLocaleDateString()}
                  </small>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
