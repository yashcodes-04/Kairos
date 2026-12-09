import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, RefreshCw, X } from 'lucide-react';
import {
  addConstellationEvidence,
  addConstellationSkill,
  loadSkillConstellation,
  removeConstellationEvidence,
  removeConstellationSkill,
} from '../store/constellationSlice';
import { useNotifications } from '../context/NotificationContext';
import { api } from '../services/api';
import ConstellationGraph from '../components/constellation/ConstellationGraph';
import SkillCard from '../components/constellation/SkillCard';
import { deleteExperienceFiles, getExperienceFile, saveExperienceFile } from '../utils/experienceFileDb';
import './SkillConstellationPage.css';

const DEFAULT_CATEGORIES = [
  { id: 'Development', label: 'Development' },
  { id: 'Design', label: 'Design' },
  { id: 'Communication', label: 'Communication' },
  { id: 'Collaboration', label: 'Collaboration' },
  { id: 'Data & Analytics', label: 'Data & Analytics' },
];

function formatFileSize(bytes) {
  const num = Number(bytes) || 0;
  if (num < 1024) return `${Math.max(1, num)} B`;
  if (num < 1024 * 1024) return `${Math.round(num / 1024)} KB`;
  return `${(num / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Minimized Skill Constellation view preserving node/edge graph interactions,
 * inline skill creation (+), per-skill experience uploads & links, and skill deletion.
 */
export default function SkillConstellationPage({ user }) {
  const dispatch = useDispatch();
  const { addNotification } = useNotifications();
  const constellation = useSelector((state) => state.constellation.data);
  const status = useSelector((state) => state.constellation.status);
  const error = useSelector((state) => state.constellation.error);

  const [selectedSkillId, setSelectedSkillId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('Development');
  const [newSkillStatus, setNewSkillStatus] = useState('discovered');
  const [addingSkill, setAddingSkill] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [portfolioProjects, setPortfolioProjects] = useState([]);
  const [actionError, setActionError] = useState('');
  const [fileUrlsById, setFileUrlsById] = useState({});
  const [fileRevision, setFileRevision] = useState(0);

  const newSkillInputRef = useRef(null);

  const userId = user?.id;
  const refreshConstellation = useCallback(() => {
    if (!userId) return;
    dispatch(loadSkillConstellation(userId));
    api.getAvailableEvidenceSources(userId)
      .then((sources) => {
        setPortfolioProjects(Array.isArray(sources?.projects) ? sources.projects : []);
      })
      .catch(() => {});
  }, [dispatch, userId]);

  useEffect(() => {
    refreshConstellation();
    const handleSync = () => refreshConstellation();
    window.addEventListener('kairos_constellation_updated', handleSync);
    window.addEventListener('kairos_sessions_updated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('kairos_constellation_updated', handleSync);
      window.removeEventListener('kairos_sessions_updated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, [refreshConstellation]);

  const allSkills = useMemo(() => constellation?.skills || [], [constellation?.skills]);
  const categories = constellation?.categories?.length ? constellation.categories : DEFAULT_CATEGORIES;

  const activeSelectedId = useMemo(() => {
    if (selectedSkillId && allSkills.some((s) => Number(s.skill_id) === Number(selectedSkillId))) {
      return selectedSkillId;
    }
    return allSkills[0]?.skill_id || null;
  }, [selectedSkillId, allSkills]);

  const selectedSkill = useMemo(
    () => allSkills.find((s) => Number(s.skill_id) === Number(activeSelectedId)) || null,
    [allSkills, activeSelectedId]
  );

  // Focus the skill name input whenever the inline + form opens.
  useEffect(() => {
    if (showAddForm) {
      newSkillInputRef.current?.focus();
    }
  }, [showAddForm]);

  // Load persisted uploaded File/Blob URLs for the selected skill's experience cards.
  useEffect(() => {
    let active = true;
    const createdUrls = [];
    const items = selectedSkill?.evidence || [];

    Promise.all(
      items.map(async (item) => {
        const record = await getExperienceFile(item.id).catch(() => null);
        if (!record?.file) return [item.id, null];
        const canCreateUrl = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
        const url = canCreateUrl ? URL.createObjectURL(record.file) : `#file-${item.id}`;
        if (canCreateUrl) createdUrls.push(url);
        return [item.id, { url, name: record.name, size: record.size, type: record.type }];
      })
    ).then((entries) => {
      if (!active) {
        if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
          createdUrls.forEach((url) => URL.revokeObjectURL(url));
        }
        return;
      }
      const nextMap = {};
      entries.forEach(([id, entry]) => {
        if (entry) nextMap[id] = entry;
      });
      setFileUrlsById(nextMap);
    });

    return () => {
      active = false;
      if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        createdUrls.forEach((url) => URL.revokeObjectURL(url));
      }
    };
  }, [selectedSkill?.skill_id, selectedSkill?.evidence, fileRevision]);

  const handleSelectSkill = (skillId) => {
    setSelectedSkillId(skillId);
    setActionError('');
  };

  const handleAddSkillSubmit = async (e) => {
    e.preventDefault();
    const trimmed = newSkillName.trim();
    if (!trimmed) {
      setActionError('Please write a skill name to add.');
      return;
    }

    setActionError('');
    setAddingSkill(true);
    try {
      const created = await dispatch(
        addConstellationSkill({
          studentId: user.id,
          actor: user,
          customName: trimmed,
          category: newSkillCategory,
          status: newSkillStatus,
          selfNote: '',
        })
      ).unwrap();

      setSelectedSkillId(created.skill_id);
      setNewSkillName('');
      setShowAddForm(false);
      window.dispatchEvent(new Event('kairos_constellation_updated'));
      addNotification({
        title: 'Skill added',
        body: `${created.name} (${created.category}) added to your constellation. Upload an experience anytime.`,
        type: 'portfolio',
      });
    } catch (err) {
      setActionError(err?.message || 'Could not add skill.');
    } finally {
      setAddingSkill(false);
    }
  };

  const handleUploadExperience = async (skillId, file) => {
    if (!file || !skillId || !user?.id) return;

    const targetSkillName =
      allSkills.find((s) => Number(s.skill_id) === Number(skillId))?.name || 'Skill';
    setActionError('');
    setUploading(true);
    try {
      // Simulate upload latency until a backend file storage endpoint is connected.
      await new Promise((resolve) => setTimeout(resolve, 650));

      const createdEvidence = await dispatch(
        addConstellationEvidence({
          studentId: user.id,
          skillId,
          actor: user,
          title: file.name,
          evidenceType: 'Certificate',
          description: `Uploaded experience file (${formatFileSize(file.size)})`,
          requestVerification: false,
        })
      ).unwrap();

      await saveExperienceFile(createdEvidence.id, file);
      setFileRevision((v) => v + 1);
      window.dispatchEvent(new Event('kairos_constellation_updated'));
      addNotification({
        title: 'Experience uploaded',
        body: `"${file.name}" saved under ${targetSkillName}.`,
        type: 'portfolio',
      });
    } catch (err) {
      const msg = err?.message || 'Could not upload experience file.';
      setActionError(msg);
      addNotification({
        title: 'Upload failed',
        body: msg,
        type: 'system',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleAddPortfolioProject = async (skillId, project) => {
    if (!skillId || !project || !user?.id) return false;
    const targetSkillName =
      allSkills.find((s) => Number(s.skill_id) === Number(skillId))?.name || 'Skill';
    setActionError('');
    setSavingProject(true);
    try {
      await dispatch(
        addConstellationEvidence({
          studentId: user.id,
          skillId,
          actor: user,
          title: project.title,
          evidenceType: 'Project',
          sourceId: project.source_id,
          description: project.description || '',
          referenceUrl: project.reference_url || '',
          requestVerification: false,
        })
      ).unwrap();

      window.dispatchEvent(new Event('kairos_constellation_updated'));
      addNotification({
        title: 'Portfolio project added',
        body: `"${project.title}" linked to ${targetSkillName}.`,
        type: 'portfolio',
      });
      return true;
    } catch (err) {
      setActionError(err?.message || 'Could not add portfolio project.');
      return false;
    } finally {
      setSavingProject(false);
    }
  };

  const handleRemoveEvidence = async (evidenceId) => {
    if (!user?.id) return;
    setActionError('');
    try {
      await dispatch(
        removeConstellationEvidence({
          evidenceId,
          studentId: user.id,
          actor: user,
        })
      ).unwrap();
      await deleteExperienceFiles(evidenceId).catch(() => {});
      window.dispatchEvent(new Event('kairos_constellation_updated'));
      addNotification({
        title: 'Experience removed',
        body: 'The experience card was removed.',
        type: 'portfolio',
      });
    } catch (err) {
      setActionError(err?.message || 'Could not remove experience.');
    }
  };

  const handleDeleteSkill = async (removedSkillId, removedSkillName, evidenceIds) => {
    if (!removedSkillId || !user?.id) return;
    setActionError('');

    try {
      await dispatch(
        removeConstellationSkill({
          studentId: user.id,
          skillId: removedSkillId,
          actor: user,
        })
      ).unwrap();
      await deleteExperienceFiles(evidenceIds).catch(() => {});
      setSelectedSkillId(null);
      window.dispatchEvent(new Event('kairos_constellation_updated'));
      addNotification({
        title: 'Skill deleted',
        body: `${removedSkillName} was removed from your Skill Constellation.`,
        type: 'portfolio',
      });
    } catch (err) {
      setActionError(err?.message || 'Could not delete skill.');
    }
  };

  const loading = status === 'loading' && !constellation;
  const activeError = actionError || error;

  return (
    <main className="student-workspace-content constellation-page constellation-minimal-page">
      <section className="constellation-hero-banner" aria-label="Skill Constellation overview">
        <div className="constellation-hero-copy">
          <p className="small-heading">SKILL CONSTELLATION</p>
          <h1>Your skill graph</h1>
          <p>
            Use + to write a new skill, click any node to upload experiences or add links, or delete skills anytime.
          </p>
        </div>

        <div className="constellation-hero-actions">
          <button
            type="button"
            className={`constellation-btn ${showAddForm ? 'hero-active' : 'hero-light'}`}
            onClick={() => {
              setShowAddForm((open) => !open);
              setActionError('');
            }}
            aria-expanded={showAddForm}
          >
            {showAddForm ? <X size={15} /> : <Plus size={15} />}
            {showAddForm ? 'Close' : 'Add Skill'}
          </button>
        </div>
      </section>

      <section className="constellation-minimal-shell" aria-label="Skill Constellation">
        {showAddForm && (
          <form className="constellation-inline-add-form" onSubmit={handleAddSkillSubmit}>
            <input
              ref={newSkillInputRef}
              type="text"
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="Write new skill name (e.g. TypeScript, Docker, Figma)..."
              aria-label="New skill name"
            />
            <select
              value={newSkillCategory}
              onChange={(e) => setNewSkillCategory(e.target.value)}
              aria-label="Skill category"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
            <select
              value={newSkillStatus}
              onChange={(e) => setNewSkillStatus(e.target.value)}
              aria-label="Initial skill status"
            >
              <option value="discovered">Discovered</option>
              <option value="developing">Developing</option>
            </select>
            <button type="submit" className="constellation-btn primary" disabled={addingSkill}>
              <Plus size={14} /> {addingSkill ? 'Adding...' : 'Save Skill'}
            </button>
          </form>
        )}

        {activeError && (
          <div className="constellation-error-banner" role="alert">
            <span>{activeError}</span>
            <button
              type="button"
              onClick={() => {
                setActionError('');
                refreshConstellation();
              }}
              className="constellation-btn secondary"
            >
              <RefreshCw size={14} /> Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <div className="constellation-loading-state">
            <RefreshCw size={24} className="spin-icon" style={{ marginBottom: '10px' }} />
            <p>Loading your Skill Constellation...</p>
          </div>
        ) : (
          <div className="constellation-graph-only">
            <ConstellationGraph
              skills={allSkills}
              relationships={constellation?.relationships || []}
              selectedSkillId={activeSelectedId}
              onSelectSkill={handleSelectSkill}
              activeCategory="All"
              searchQuery=""
            />

            {selectedSkill ? (
              <SkillCard
                key={selectedSkill.skill_id}
                skill={selectedSkill}
                fileUrlsById={fileUrlsById}
                portfolioProjects={portfolioProjects}
                uploading={uploading}
                savingProject={savingProject}
                onUploadExperience={handleUploadExperience}
                onAddPortfolioProject={handleAddPortfolioProject}
                onRemoveEvidence={handleRemoveEvidence}
                onDeleteSkill={handleDeleteSkill}
                onClearError={() => setActionError('')}
              />
            ) : (
              <div className="constellation-empty-exp">
                No skills in your constellation yet. Click <strong>+ Add Skill</strong> above to write one and start uploading experiences.
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
