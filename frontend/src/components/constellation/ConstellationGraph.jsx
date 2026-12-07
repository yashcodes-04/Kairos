import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Compass, Maximize2, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';

const CLUSTER_ZONES = [
  { id: 'Development', label: 'Development', left: 32, top: 45, width: 515, height: 410 },
  { id: 'Design', label: 'Design', left: 558, top: 45, width: 390, height: 225 },
  { id: 'Communication', label: 'Communication', left: 595, top: 292, width: 365, height: 215 },
  { id: 'Collaboration', label: 'Collaboration', left: 465, top: 405, width: 390, height: 195 },
  { id: 'Data & Analytics', label: 'Data & Analytics', left: 42, top: 465, width: 345, height: 125 },
];

export default function ConstellationGraph({
  skills,
  relationships,
  selectedSkillId,
  onSelectSkill,
  activeCategory,
  searchQuery,
}) {
  const viewportRef = useRef(null);
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 0.72 });
  const [dragging, setDragging] = useState(false);
  const dragOrigin = useRef({ x: 0, y: 0, startX: 0, startY: 0, moved: false });

  const fitToView = () => {
    const width = viewportRef.current?.clientWidth || 720;
    const height = viewportRef.current?.clientHeight || 540;
    const scaleX = (width - 24) / 1000;
    const scaleY = (height - 24) / 620;
    const nextScale = Math.max(0.42, Math.min(1.05, Math.min(scaleX, scaleY)));
    const offsetX = Math.max(8, (width - 1000 * nextScale) / 2);
    const offsetY = Math.max(8, (height - 620 * nextScale) / 2);
    setTransform({ x: offsetX, y: offsetY, scale: nextScale });
  };

  useEffect(() => {
    fitToView();
    const handleResize = () => fitToView();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const skillById = useMemo(
    () => new Map(skills.map((skill) => [Number(skill.skill_id), skill])),
    [skills]
  );

  const visibleSkillIds = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return new Set(
      skills
        .filter((s) => {
          const matchesCat = activeCategory === 'All' || s.category === activeCategory;
          const matchesQuery = !q || `${s.name} ${s.category} ${s.self_note || ''}`.toLowerCase().includes(q);
          return matchesCat && matchesQuery;
        })
        .map((s) => Number(s.skill_id))
    );
  }, [skills, activeCategory, searchQuery]);

  const connectedToSelected = useMemo(() => {
    if (!selectedSkillId) return new Set();
    const set = new Set([Number(selectedSkillId)]);
    relationships.forEach((rel) => {
      if (Number(rel.from_skill_id) === Number(selectedSkillId)) set.add(Number(rel.to_skill_id));
      if (Number(rel.to_skill_id) === Number(selectedSkillId)) set.add(Number(rel.from_skill_id));
    });
    return set;
  }, [relationships, selectedSkillId]);

  const visibleEdges = useMemo(() => {
    return relationships.filter(
      (rel) => skillById.has(Number(rel.from_skill_id)) && skillById.has(Number(rel.to_skill_id))
    );
  }, [relationships, skillById]);

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    setDragging(true);
    dragOrigin.current = {
      x: e.clientX,
      y: e.clientY,
      startX: transform.x,
      startY: transform.y,
      moved: false,
    };
  };

  const handlePointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragOrigin.current.x;
    const dy = e.clientY - dragOrigin.current.y;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) dragOrigin.current.moved = true;
    setTransform((prev) => ({
      ...prev,
      x: dragOrigin.current.startX + dx,
      y: dragOrigin.current.startY + dy,
    }));
  };

  const handlePointerUp = () => {
    setDragging(false);
  };

  const adjustZoom = (delta) => {
    setTransform((prev) => {
      const nextScale = Math.max(0.4, Math.min(1.65, Number((prev.scale + delta).toFixed(2))));
      return { ...prev, scale: nextScale };
    });
  };

  return (
    <section className="constellation-graph-card" aria-label="Interactive Skill Constellation graph">
      <div className="constellation-graph-topbar">
        <div className="constellation-legend" aria-label="Skill status legend">
          <span className="legend-item">
            <i className="legend-dot discovered" /> Discovered
          </span>
          <span className="legend-item">
            <i className="legend-dot developing" /> Developing
          </span>
          <span className="legend-item">
            <i className="legend-dot verified" /> Verified
          </span>
        </div>

        <div className="constellation-zoom-controls">
          <button
            type="button"
            className="zoom-ctrl-btn"
            onClick={() => adjustZoom(-0.15)}
            aria-label="Zoom out"
          >
            <ZoomOut size={14} />
          </button>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--muted)', minWidth: '40px', textAlign: 'center' }}>
            {Math.round(transform.scale * 100)}%
          </span>
          <button
            type="button"
            className="zoom-ctrl-btn"
            onClick={() => adjustZoom(0.15)}
            aria-label="Zoom in"
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            className="zoom-ctrl-btn"
            onClick={fitToView}
            aria-label="Reset graph view"
          >
            <Maximize2 size={13} /> Reset
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        className={`constellation-canvas-viewport ${dragging ? 'dragging' : ''}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <div
          className="constellation-stage"
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
          }}
        >
          {/* Category cluster backdrops */}
          {CLUSTER_ZONES.map((zone) => (
            <div
              key={zone.id}
              className="constellation-cluster-zone"
              style={{
                left: zone.left,
                top: zone.top,
                width: zone.width,
                height: zone.height,
                opacity: activeCategory === 'All' || activeCategory === zone.id ? 1 : 0.3,
              }}
            >
              <span className="constellation-cluster-label">{zone.label}</span>
            </div>
          ))}

          {/* SVG edges between related skills */}
          <svg className="constellation-edges-svg" viewBox="0 0 1000 620" aria-hidden="true">
            <defs>
              <marker id="kairos-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                <path d="M0,1 L7,4 L0,7 Z" fill="var(--green)" opacity="0.65" />
              </marker>
            </defs>
            {visibleEdges.map((rel) => {
              const from = skillById.get(Number(rel.from_skill_id));
              const to = skillById.get(Number(rel.to_skill_id));
              if (!from || !to) return null;

              const midX = (from.x + to.x) / 2;
              const midY = (from.y + to.y) / 2 - 18;
              const pathD = `M ${from.x} ${from.y} Q ${midX} ${midY} ${to.x} ${to.y}`;

              const isHighlighted =
                selectedSkillId &&
                (Number(rel.from_skill_id) === Number(selectedSkillId) ||
                  Number(rel.to_skill_id) === Number(selectedSkillId));
              const isDimmed =
                (selectedSkillId && !isHighlighted) ||
                (!visibleSkillIds.has(Number(from.skill_id)) && !visibleSkillIds.has(Number(to.skill_id)));

              return (
                <path
                  key={rel.id}
                  d={pathD}
                  className={`constellation-edge owned-link ${isHighlighted ? 'highlighted' : ''} ${isDimmed ? 'dimmed' : ''}`}
                  markerEnd={isHighlighted ? 'url(#kairos-arrow)' : undefined}
                />
              );
            })}
          </svg>

          {/* Skill Nodes */}
          {skills.map((skill) => {
            const isSelected = Number(selectedSkillId) === Number(skill.skill_id);
            const isRelated = Boolean(selectedSkillId) && connectedToSelected.has(Number(skill.skill_id)) && !isSelected;
            const matchesFilter = visibleSkillIds.has(Number(skill.skill_id));
            const isDimmed = !matchesFilter || (Boolean(selectedSkillId) && !connectedToSelected.has(Number(skill.skill_id)));

            return (
              <button
                key={skill.skill_id}
                type="button"
                className={`constellation-node status-${skill.status} ${isSelected ? 'selected' : ''} ${isRelated ? 'related-highlight' : ''} ${isDimmed ? 'dimmed' : ''}`}
                style={{ left: skill.x, top: skill.y }}
                onClick={() => onSelectSkill(skill.skill_id)}
                aria-pressed={isSelected}
              >
                <div className="constellation-node-top">
                  <span className="constellation-node-cat">{skill.category}</span>
                  {skill.status === 'verified' ? (
                    <CheckCircle2 size={13} color="var(--green)" />
                  ) : skill.status === 'developing' ? (
                    <Sparkles size={12} color="var(--accent-gold-text)" />
                  ) : (
                    <Compass size={12} color="var(--muted)" />
                  )}
                </div>
                <span className="constellation-node-title">{skill.name}</span>
                <span className="constellation-node-meta">
                  <span>{skill.evidence.length} evidence</span>
                  {skill.verified_count > 0 && <span>· {skill.verified_count} verified</span>}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Accessible quick-select list & mobile-friendly strip */}
      <div className="constellation-list-fallback" aria-label="Quick select skill nodes">
        {skills
          .filter((s) => visibleSkillIds.has(Number(s.skill_id)))
          .map((skill) => (
            <button
              key={skill.skill_id}
              type="button"
              className={`related-skill-chip ${Number(selectedSkillId) === Number(skill.skill_id) ? 'owned' : ''}`}
              onClick={() => onSelectSkill(skill.skill_id)}
            >
              {skill.name}
            </button>
          ))}
      </div>
    </section>
  );
}
