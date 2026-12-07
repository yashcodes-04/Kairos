import React from 'react';
import { ArrowRight, CheckCircle2, Compass, Plus } from 'lucide-react';

export default function ExploreNextSection({
  recommendations,
  pathways,
  onAddRecommendedSkill,
  onSelectSkill,
}) {
  return (
    <section className="constellation-panel-card" aria-label="Skill pathways and Explore Next recommendations">
      <span className="small-heading">RULE-BASED PATHWAYS</span>
      <h2>Explore Next</h2>
      <p style={{ margin: '0 0 12px', fontSize: '13px', color: 'var(--muted)' }}>
        Suggestions derived transparently from your current skills and predefined pathway connections.
      </p>

      {/* Recommended Next Skills */}
      {recommendations && recommendations.length > 0 ? (
        <div className="explore-next-grid">
          {recommendations.map((rec) => (
            <article key={rec.skill_id} className="explore-next-card">
              <div>
                <span className="constellation-node-cat">{rec.category}</span>
                <h3 style={{ margin: '4px 0', fontSize: '15px', color: 'var(--ink)' }}>{rec.name}</h3>
                <p style={{ margin: 0, fontSize: '11px', color: 'var(--muted)', lineHeight: 1.45 }}>
                  {rec.reasons[0]}
                </p>
              </div>
              <button
                type="button"
                className="constellation-btn secondary"
                onClick={() => onAddRecommendedSkill(rec)}
                style={{ width: '100%', padding: '6px 10px', fontSize: '11px' }}
              >
                <Plus size={13} /> Add as Discovered
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div style={{ padding: '14px', borderRadius: '10px', background: 'var(--cream)', border: '1px dashed var(--line)', fontSize: '12px', color: 'var(--muted)' }}>
          <Compass size={15} style={{ verticalAlign: 'middle', marginRight: '6px' }} />
          Add foundational skills (such as JavaScript, Figma, Python, or Teamwork) to unlock connected skill recommendations.
        </div>
      )}

      {/* Predefined Pathways */}
      <div style={{ marginTop: '22px' }}>
        <span className="small-heading">CURATED PATHWAYS</span>
        {(pathways || []).map((pathway) => {
          const pct = pathway.total_steps > 0
            ? Math.round((pathway.added_count / pathway.total_steps) * 100)
            : 0;
          return (
            <div key={pathway.id} className="pathway-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                <strong style={{ fontSize: '14px', color: 'var(--ink)' }}>{pathway.name}</strong>
                <small style={{ color: 'var(--muted)', fontSize: '11px', fontWeight: 700 }}>
                  {pathway.added_count}/{pathway.total_steps} added · {pathway.verified_count} verified
                </small>
              </div>
              <p style={{ margin: '3px 0 0', fontSize: '11px', color: 'var(--muted)' }}>
                {pathway.description}
              </p>

              <div className="pathway-progress-bar" aria-hidden="true">
                <div className="pathway-progress-fill" style={{ width: `${pct}%` }} />
              </div>

              <div className="pathway-steps-row">
                {pathway.steps.map((step, index) => (
                  <React.Fragment key={step.name}>
                    <button
                      type="button"
                      className={`pathway-step-pill ${step.verified ? 'verified' : step.owned ? 'owned' : ''}`}
                      onClick={() => {
                        if (step.owned && step.skill_id) {
                          onSelectSkill(step.skill_id);
                        } else if (step.skill_id) {
                          onAddRecommendedSkill({ skill_id: step.skill_id, name: step.name });
                        }
                      }}
                      style={{ cursor: step.skill_id ? 'pointer' : 'default' }}
                      title={step.owned ? `Inspect ${step.name}` : `Add ${step.name} to constellation`}
                    >
                      {step.verified ? <CheckCircle2 size={11} /> : step.owned ? null : <Plus size={11} />}
                      {step.name}
                    </button>
                    {index < pathway.steps.length - 1 && (
                      <ArrowRight size={11} color="var(--muted)" style={{ alignSelf: 'center' }} />
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
