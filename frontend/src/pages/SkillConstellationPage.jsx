import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Compass, PlusCircle, RefreshCw, Search, UserRound } from 'lucide-react';
import {
  addConstellationEvidence,
  addConstellationSkill,
  loadSkillConstellation,
  removeConstellationEvidence,
  removeConstellationSkill,
  requestConstellationVerification,
  updateConstellationSkill,
} from '../store/constellationSlice';
import { useNotifications } from '../context/NotificationContext';
import ConstellationGraph from '../components/constellation/ConstellationGraph';
import SkillDetailPanel from '../components/constellation/SkillDetailPanel';
import AddSkillModal from '../components/constellation/AddSkillModal';
import AddEvidenceModal from '../components/constellation/AddEvidenceModal';
import ExploreNextSection from '../components/constellation/ExploreNextSection';
import SkillProgressSection from '../components/constellation/SkillProgressSection';
import './SkillConstellationPage.css';

export default function SkillConstellationPage({ user }) {
  const dispatch = useDispatch();
  const { addNotification } = useNotifications();
  const constellation = useSelector((state) => state.constellation.data);
  const status = useSelector((state) => state.constellation.status);
  const error = useSelector((state) => state.constellation.error);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedSkillId, setSelectedSkillId] = useState(null);

  const [showAddSkillModal, setShowAddSkillModal] = useState(false);
  const [evidenceModalSkill, setEvidenceModalSkill] = useState(null);

  const userId = user?.id;
  const refreshConstellation = useCallback(() => {
    if (!userId) return;
    dispatch(loadSkillConstellation(userId));
  }, [dispatch, userId]);

  useEffect(() => {
    refreshConstellation();
    const handleSync = () => refreshConstellation();
    window.addEventListener('kairos_constellation_updated', handleSync);
    window.addEventListener('kairos_gigs_updated', handleSync);
    window.addEventListener('kairos_sessions_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('kairos_constellation_updated', handleSync);
      window.removeEventListener('kairos_gigs_updated', handleSync);
      window.removeEventListener('kairos_sessions_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [refreshConstellation]);

  const allSkills = useMemo(() => constellation?.skills || [], [constellation?.skills]);

  const filteredSkills = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSkills.filter((skill) => {
      const matchesCat = activeCategory === 'All' || skill.category === activeCategory;
      const matchesStatus = statusFilter === 'All' || skill.status === statusFilter;
      const matchesQuery =
        !q ||
        `${skill.name} ${skill.category} ${skill.self_note || ''} ${skill.description || ''}`
          .toLowerCase()
          .includes(q);
      return matchesCat && matchesStatus && matchesQuery;
    });
  }, [allSkills, activeCategory, statusFilter, searchQuery]);

  const activeSelectedId = useMemo(() => {
    if (selectedSkillId && allSkills.some((s) => Number(s.skill_id) === Number(selectedSkillId))) {
      return selectedSkillId;
    }
    return filteredSkills[0]?.skill_id || allSkills[0]?.skill_id || null;
  }, [selectedSkillId, allSkills, filteredSkills]);

  const selectedSkill = useMemo(
    () => allSkills.find((s) => Number(s.skill_id) === Number(activeSelectedId)) || null,
    [allSkills, activeSelectedId]
  );

  const handleAddSkill = async ({ skillId, customName, category, status: initialStatus, selfNote }) => {
    const created = await dispatch(
      addConstellationSkill({
        studentId: user.id,
        actor: user,
        skillId,
        customName,
        category,
        status: initialStatus,
        selfNote,
      })
    ).unwrap();
    setSelectedSkillId(created.skill_id);
    addNotification({
      title: 'Skill added to constellation',
      body: `${created.name} (${created.category}) has been added.`,
      type: 'portfolio',
    });
  };

  const handleAddQuickSkill = async (skillRef) => {
    try {
      await handleAddSkill({
        skillId: skillRef.skill_id || skillRef.id,
        status: 'discovered',
        selfNote: '',
      });
    } catch (err) {
      addNotification({
        title: 'Could not add skill',
        body: err.message || 'Skill is already in your constellation.',
        type: 'system',
      });
    }
  };

  const handleUpdateSkill = async (skillId, updates) => {
    try {
      await dispatch(
        updateConstellationSkill({
          studentId: user.id,
          skillId,
          actor: user,
          ...updates,
        })
      ).unwrap();
      addNotification({
        title: 'Skill updated',
        body: 'Your Skill Constellation details have been saved.',
        type: 'portfolio',
      });
    } catch (err) {
      addNotification({
        title: 'Update failed',
        body: err.message || 'Could not update skill.',
        type: 'system',
      });
    }
  };

  const handleRemoveSkill = async (skill) => {
    if (!window.confirm(`Remove "${skill.name}" and its linked evidence from your constellation?`)) return;
    try {
      await dispatch(
        removeConstellationSkill({
          studentId: user.id,
          skillId: skill.skill_id,
          actor: user,
        })
      ).unwrap();
      if (Number(selectedSkillId) === Number(skill.skill_id)) {
        setSelectedSkillId(null);
      }
      addNotification({
        title: 'Skill removed',
        body: `${skill.name} was removed from your constellation.`,
        type: 'portfolio',
      });
    } catch (err) {
      addNotification({
        title: 'Could not remove skill',
        body: err.message || 'Please try again.',
        type: 'system',
      });
    }
  };

  const handleAddEvidence = async (payload) => {
    const created = await dispatch(
      addConstellationEvidence({
        studentId: user.id,
        actor: user,
        ...payload,
      })
    ).unwrap();
    addNotification({
      title: 'Evidence attached',
      body: `"${created.title}" (${created.verification_status}) added to your constellation.`,
      type: 'portfolio',
    });
  };

  const handleRequestVerification = async (evidenceId) => {
    try {
      await dispatch(
        requestConstellationVerification({
          evidenceId,
          studentId: user.id,
          actor: user,
        })
      ).unwrap();
      addNotification({
        title: 'Verification requested',
        body: 'Evidence marked as Pending review for recruiters viewing your portfolio.',
        type: 'portfolio',
      });
    } catch (err) {
      addNotification({
        title: 'Request failed',
        body: err.message || 'Could not request verification.',
        type: 'system',
      });
    }
  };

  const handleRemoveEvidence = async (evidenceId) => {
    if (!window.confirm('Remove this evidence record?')) return;
    try {
      await dispatch(
        removeConstellationEvidence({
          evidenceId,
          studentId: user.id,
          actor: user,
        })
      ).unwrap();
      addNotification({
        title: 'Evidence removed',
        body: 'The evidence record was removed and skill status updated.',
        type: 'portfolio',
      });
    } catch (err) {
      addNotification({
        title: 'Could not remove evidence',
        body: err.message || 'Please try again.',
        type: 'system',
      });
    }
  };

  const stats = constellation?.stats || {
    totalSkills: 0,
    verifiedSkills: 0,
    developingSkills: 0,
    discoveredSkills: 0,
    pendingVerificationEvidence: 0,
  };

  const loading = status === 'loading' && !constellation;

  return (
    <main className="student-workspace-content constellation-page">
      {/* Hero */}
      <section className="constellation-hero">
        <div>
          <span className="small-heading">CONNECTED ABILITIES & EVIDENCE</span>
          <h1>Skill Constellation</h1>
          <p>
            Map your skills by category, connect related abilities, attach real Kairos projects or approved Micro-Gigs as evidence, and explore your next pathway step.
          </p>
        </div>

        <div className="constellation-hero-actions">
          <Link to="/profile" state={{ from: '/student?tab=constellation', fromName: 'Skill Constellation', activePage: 'constellation' }} className="constellation-btn secondary">
            <UserRound size={15} /> View Portfolio
          </Link>
          <button
            type="button"
            className="constellation-btn primary"
            onClick={() => setShowAddSkillModal(true)}
          >
            <PlusCircle size={15} /> Add Skill
          </button>
        </div>
      </section>

      {/* Summary Metrics */}
      <section className="constellation-summary-strip" aria-label="Skill Constellation progress metrics">
        <div className="constellation-stat-card">
          <span>Total Skills</span>
          <strong>{stats.totalSkills}</strong>
          <small>{stats.discoveredSkills} discovered · {stats.developingSkills} developing</small>
        </div>
        <div className="constellation-stat-card">
          <span>Verified Skills</span>
          <strong style={{ color: 'var(--green)' }}>{stats.verifiedSkills}</strong>
          <small>Backed by verified evidence</small>
        </div>
        <div className="constellation-stat-card">
          <span>Awaiting Verification</span>
          <strong style={{ color: 'var(--accent-gold-text)' }}>{stats.pendingVerificationEvidence}</strong>
          <small>Evidence items in Pending review</small>
        </div>
        <div className="constellation-stat-card">
          <span>Total Evidence</span>
          <strong>{stats.totalEvidence || 0}</strong>
          <small>{stats.verifiedEvidence || 0} verified submissions</small>
        </div>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="constellation-toolbar" aria-label="Search and filter skills">
        <div className="constellation-toolbar-top">
          <div className="constellation-search-wrap">
            <Search size={15} />
            <input
              type="search"
              placeholder="Search skills in your constellation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search skills"
            />
          </div>

          <select
            className="constellation-filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by development status"
          >
            <option value="All">All Statuses</option>
            <option value="discovered">Discovered</option>
            <option value="developing">Developing</option>
            <option value="verified">Verified</option>
          </select>
        </div>

        <div className="constellation-category-pills">
          <button
            type="button"
            className={`category-pill-btn ${activeCategory === 'All' ? 'active' : ''}`}
            onClick={() => setActiveCategory('All')}
          >
            All Categories
          </button>
          {(constellation?.categories || []).map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`category-pill-btn ${activeCategory === cat.id ? 'active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div style={{ marginBottom: '20px', padding: '12px 16px', background: '#fdf2f2', color: '#b43c36', borderRadius: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>{error}</span>
          <button type="button" onClick={refreshConstellation} className="constellation-btn secondary">
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--muted)' }}>
          <RefreshCw size={24} className="spin-icon" style={{ marginBottom: '10px' }} />
          <p>Loading your Skill Constellation...</p>
        </div>
      ) : allSkills.length === 0 ? (
        <div className="student-empty" style={{ margin: '30px auto' }}>
          <span><Compass size={26} /></span>
          <h3>Your Skill Constellation is ready</h3>
          <p>
            Start by adding a few skills you know or are currently learning. You can link projects, workshops, and completed Micro-Gigs as evidence.
          </p>
          <button
            type="button"
            className="constellation-btn primary"
            onClick={() => setShowAddSkillModal(true)}
            style={{ marginTop: '14px' }}
          >
            <PlusCircle size={15} /> Add your first skill
          </button>
        </div>
      ) : (
        <section className="constellation-workspace-grid">
          <ConstellationGraph
            skills={filteredSkills}
            relationships={constellation?.relationships || []}
            selectedSkillId={activeSelectedId}
            onSelectSkill={setSelectedSkillId}
            activeCategory={activeCategory}
            searchQuery={searchQuery}
          />

          <SkillDetailPanel
            key={`${selectedSkill?.skill_id || 'empty'}-${selectedSkill?.self_note || ''}`}
            skill={selectedSkill}
            pathways={constellation?.pathways || []}
            onUpdateSkill={handleUpdateSkill}
            onRemoveSkill={handleRemoveSkill}
            onOpenAddEvidence={(skill) => setEvidenceModalSkill(skill)}
            onRequestVerification={handleRequestVerification}
            onRemoveEvidence={handleRemoveEvidence}
            onSelectRelatedSkill={(id) => setSelectedSkillId(id)}
            onAddRelatedSkill={handleAddQuickSkill}
          />
        </section>
      )}

      {/* Lower Grid: Explore Next Pathways + Development History */}
      {!loading && constellation && (
        <section className="constellation-lower-grid">
          <ExploreNextSection
            recommendations={constellation.recommendations}
            pathways={constellation.pathways}
            onAddRecommendedSkill={handleAddQuickSkill}
            onSelectSkill={(id) => setSelectedSkillId(id)}
          />

          <SkillProgressSection
            stats={stats}
            recentEvidence={constellation.recentEvidence}
            history={constellation.history}
            skills={allSkills}
          />
        </section>
      )}

      {showAddSkillModal && (
        <AddSkillModal
          masterSkills={constellation?.masterSkills || []}
          ownedSkills={allSkills}
          categories={constellation?.categories || []}
          onAddSkill={handleAddSkill}
          onClose={() => setShowAddSkillModal(false)}
        />
      )}

      {evidenceModalSkill && (
        <AddEvidenceModal
          studentId={user.id}
          skill={evidenceModalSkill}
          onSubmitEvidence={handleAddEvidence}
          onClose={() => setEvidenceModalSkill(null)}
        />
      )}
    </main>
  );
}
