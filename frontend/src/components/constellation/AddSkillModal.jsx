import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';

export default function AddSkillModal({
  masterSkills,
  ownedSkills,
  categories,
  onAddSkill,
  onClose,
}) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedMasterId, setSelectedMasterId] = useState(null);
  const [customMode, setCustomMode] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState(categories?.[0]?.id || 'Development');
  const [status, setStatus] = useState('discovered');
  const [selfNote, setSelfNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const ownedSkillIdSet = useMemo(
    () => new Set((ownedSkills || []).map((s) => Number(s.skill_id))),
    [ownedSkills]
  );

  const filteredMasterSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (masterSkills || []).filter((skill) => {
      const matchesCat = selectedCategory === 'All' || skill.category === selectedCategory;
      const matchesQuery = !q || `${skill.name} ${skill.category} ${skill.description || ''}`.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [masterSkills, selectedCategory, search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (customMode) {
      if (!customName.trim()) {
        setError('Please enter a skill name.');
        return;
      }
    } else if (!selectedMasterId) {
      setError('Please choose a skill from the catalog or switch to custom skill entry.');
      return;
    }

    setLoading(true);
    try {
      await onAddSkill({
        skillId: customMode ? null : selectedMasterId,
        customName: customMode ? customName.trim() : '',
        category: customMode ? customCategory : undefined,
        status,
        selfNote: selfNote.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Could not add skill.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="kairos-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="add-skill-title">
      <div className="kairos-modal" style={{ width: 'min(100%, 620px)' }} onClick={(e) => e.stopPropagation()}>
        <div className="kairos-modal-header">
          <div>
            <span className="small-heading">SKILL CONSTELLATION</span>
            <h2 id="add-skill-title">Add a skill to your constellation</h2>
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

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <button
              type="button"
              className={`constellation-btn ${!customMode ? 'primary' : 'secondary'}`}
              onClick={() => setCustomMode(false)}
            >
              Choose from Master Catalog
            </button>
            <button
              type="button"
              className={`constellation-btn ${customMode ? 'primary' : 'secondary'}`}
              onClick={() => setCustomMode(true)}
            >
              <Plus size={14} /> Add Custom Skill
            </button>
          </div>

          {!customMode ? (
            <>
              <div className="kairos-form-row" style={{ marginBottom: '12px' }}>
                <div className="constellation-search-wrap" style={{ minWidth: 'unset' }}>
                  <Search size={15} />
                  <input
                    type="search"
                    placeholder="Search master skill catalog..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className="constellation-filter-select"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  <option value="All">All Categories</option>
                  {(categories || []).map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                  ))}
                </select>
              </div>

              <div
                style={{
                  maxHeight: '210px',
                  overflowY: 'auto',
                  border: '1px solid var(--line)',
                  borderRadius: '10px',
                  padding: '8px',
                  background: 'var(--cream)',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
                  gap: '8px',
                  marginBottom: '16px',
                }}
              >
                {filteredMasterSkills.length === 0 ? (
                  <p style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--muted)', fontSize: '12px', margin: '12px 0' }}>
                    No matching catalog skills. Try switching to “Add Custom Skill”.
                  </p>
                ) : (
                  filteredMasterSkills.map((skill) => {
                    const alreadyOwned = ownedSkillIdSet.has(Number(skill.id));
                    const isSelected = Number(selectedMasterId) === Number(skill.id);
                    return (
                      <button
                        key={skill.id}
                        type="button"
                        disabled={alreadyOwned}
                        onClick={() => setSelectedMasterId(skill.id)}
                        style={{
                          padding: '9px 10px',
                          borderRadius: '9px',
                          border: `1.5px solid ${isSelected ? 'var(--green)' : 'var(--line)'}`,
                          background: alreadyOwned ? 'var(--cream)' : isSelected ? 'var(--light-green)' : 'var(--surface)',
                          color: 'var(--ink)',
                          textAlign: 'left',
                          cursor: alreadyOwned ? 'not-allowed' : 'pointer',
                          opacity: alreadyOwned ? 0.55 : 1,
                          fontFamily: 'inherit',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                          <strong style={{ fontSize: '12px' }}>{skill.name}</strong>
                          {alreadyOwned && <Check size={13} color="var(--green)" />}
                        </div>
                        <small style={{ fontSize: '10px', color: 'var(--muted)', display: 'block', marginTop: '2px' }}>
                          {skill.category} {alreadyOwned ? '· Added' : ''}
                        </small>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="kairos-form-row">
              <div className="kairos-form-group">
                <label htmlFor="customSkillName">Skill Name *</label>
                <input
                  id="customSkillName"
                  type="text"
                  placeholder="e.g. TypeScript, PostgreSQL, Motion Graphics"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                />
              </div>
              <div className="kairos-form-group">
                <label htmlFor="customSkillCategory">Category *</label>
                <select
                  id="customSkillCategory"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value)}
                >
                  {(categories || []).map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.label}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="kairos-form-row">
            <div className="kairos-form-group">
              <label htmlFor="initialSkillStatus">Initial Status</label>
              <select id="initialSkillStatus" value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="discovered">Discovered (just starting)</option>
                <option value="developing">Developing (actively practicing)</option>
              </select>
              <small style={{ color: 'var(--muted)', fontSize: '11px' }}>
                Verified status requires verified evidence.
              </small>
            </div>

            <div className="kairos-form-group">
              <label htmlFor="skillSelfNote">Focus Note (optional)</label>
              <input
                id="skillSelfNote"
                type="text"
                placeholder="e.g. Building responsive portfolio components"
                value={selfNote}
                onChange={(e) => setSelfNote(e.target.value)}
              />
            </div>
          </div>

          <div className="kairos-modal-footer">
            <button type="button" className="constellation-btn secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="constellation-btn primary" disabled={loading}>
              {loading ? 'Adding...' : 'Add to Constellation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
