import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Compass,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  addConstellationEvidence,
  addConstellationSkill,
  loadSkillConstellation,
  removeConstellationEvidence,
  removeConstellationSkill,
  updateConstellationSkill,
} from '../store/constellationSlice';
import { useNotifications } from '../context/NotificationContext';
import ConstellationGraph from '../components/constellation/ConstellationGraph';
import { deleteExperienceFiles, getExperienceFile, saveExperienceFile } from '../utils/experienceFileDb';
import './SkillConstellationPage.css';

const DEFAULT_CATEGORIES = [
  { id: 'Development', label: 'Development' },
  { id: 'Design', label: 'Design' },
  { id: 'Communication', label: 'Communication' },
  { id: 'Collaboration', label: 'Collaboration' },
  { id: 'Data & Analytics', label: 'Data & Analytics' },
];

function normalizeDisplayStatus(status) {
  return status === 'developing' || status === 'verified' ? 'developing' : 'discovered';
}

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
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [savingLink, setSavingLink] = useState(false);
  const [confirmDeleteSkill, setConfirmDeleteSkill] = useState(false);
  const [actionError, setActionError] = useState('');
  const [fileUrlsById, setFileUrlsById] = useState({});
  const [fileRevision, setFileRevision] = useState(0);

  const fileInputRef = useRef(null);
  const newSkillInputRef = useRef(null);
  const linkTitleInputRef = useRef(null);

  const userId = user?.id;
  const refreshConstellation = useCallback(() => {
    if (!userId) return;
    dispatch(loadSkillConstellation(userId));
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

  useEffect(() => {
    if (showLinkForm) {
      linkTitleInputRef.current?.focus();
    }
  }, [showLinkForm]);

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
    setConfirmDeleteSkill(false);
    setShowLinkForm(false);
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
      setConfirmDeleteSkill(false);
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

  const handleExperienceClick = () => {
    if (uploading || !selectedSkill?.skill_id) return;
    fileInputRef.current?.click();
  };

  const handleExperienceFileChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file || !selectedSkill?.skill_id || !user?.id) return;

    const targetSkillId = selectedSkill.skill_id;
    const targetSkillName = selectedSkill.name;
    setActionError('');
    setUploading(true);
    try {
      // Simulate upload latency until a backend file storage endpoint is connected.
      await new Promise((resolve) => setTimeout(resolve, 650));

      const createdEvidence = await dispatch(
        addConstellationEvidence({
          studentId: user.id,
          skillId: targetSkillId,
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
      event.target.value = '';
    }
  };

  const handleAddLinkSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSkill?.skill_id || !user?.id) return;

    const trimmedTitle = linkTitle.trim();
    const rawUrl = linkUrl.trim();
    if (!trimmedTitle || !rawUrl) {
      setActionError('Please enter both a link title and URL.');
      return;
    }

    const normalizedUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    setActionError('');
    setSavingLink(true);
    try {
      await dispatch(
        addConstellationEvidence({
          studentId: user.id,
          skillId: selectedSkill.skill_id,
          actor: user,
          title: trimmedTitle,
          evidenceType: 'Project',
          description: 'Reference link',
          referenceUrl: normalizedUrl,
          requestVerification: false,
        })
      ).unwrap();

      setLinkTitle('');
      setLinkUrl('');
      setShowLinkForm(false);
      window.dispatchEvent(new Event('kairos_constellation_updated'));
      addNotification({
        title: 'Experience link added',
        body: `"${trimmedTitle}" attached to ${selectedSkill.name}.`,
        type: 'portfolio',
      });
    } catch (err) {
      setActionError(err?.message || 'Could not save experience link.');
    } finally {
      setSavingLink(false);
    }
  };

  const handleUpdateStatus = async (nextStatus) => {
    if (!selectedSkill || !user?.id) return;
    setActionError('');
    try {
      await dispatch(
        updateConstellationSkill({
          studentId: user.id,
          skillId: selectedSkill.skill_id,
          actor: user,
          status: nextStatus,
        })
      ).unwrap();
      window.dispatchEvent(new Event('kairos_constellation_updated'));
    } catch (err) {
      setActionError(err?.message || 'Could not update skill status.');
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

  const handleDeleteSkill = async () => {
    if (!selectedSkill || !user?.id) return;
    setActionError('');
    const removedSkillId = selectedSkill.skill_id;
    const removedSkillName = selectedSkill.name;
    const evidenceIds = (selectedSkill.evidence || []).map((ev) => ev.id);

    try {
      await dispatch(
        removeConstellationSkill({
          studentId: user.id,
          skillId: removedSkillId,
          actor: user,
        })
      ).unwrap();
      await deleteExperienceFiles(evidenceIds).catch(() => {});
      setConfirmDeleteSkill(false);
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
  const selectedDisplayStatus = selectedSkill ? normalizeDisplayStatus(selectedSkill.status) : 'discovered';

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
              <section
                className="constellation-experience-card"
                aria-label={`Selected skill ${selectedSkill.name}`}
              >
                <div className="constellation-experience-top">
                  <div>
                    <div className="constellation-experience-meta">
                      <span className="constellation-node-cat">{selectedSkill.category}</span>
                      <span className={`skill-status-pill ${selectedDisplayStatus}`}>
                        {selectedDisplayStatus === 'developing' ? (
                          <Sparkles size={12} />
                        ) : (
                          <Compass size={12} />
                        )}
                        {selectedDisplayStatus}
                      </span>
                    </div>
                    <h2>{selectedSkill.name}</h2>
                    <small>
                      Upload PDFs, images, text files, or add project links specifically for {selectedSkill.name}.
                    </small>
                  </div>

                  <div className="constellation-experience-controls">
                    <div className="skill-status-toggle-row" role="group" aria-label="Skill status">
                      <button
                        type="button"
                        className={`skill-status-btn ${selectedDisplayStatus === 'discovered' ? 'active' : ''}`}
                        onClick={() => handleUpdateStatus('discovered')}
                      >
                        Discovered
                      </button>
                      <button
                        type="button"
                        className={`skill-status-btn ${selectedDisplayStatus === 'developing' ? 'active' : ''}`}
                        onClick={() => handleUpdateStatus('developing')}
                      >
                        Developing
                      </button>
                    </div>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf, .png, .jpg, .jpeg, .txt"
                      onChange={handleExperienceFileChange}
                      style={{ display: 'none' }}
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      className="constellation-btn primary constellation-card-upload-btn"
                      onClick={handleExperienceClick}
                      disabled={uploading}
                    >
                      <Upload size={15} /> {uploading ? 'Uploading...' : 'Add Experience'}
                    </button>

                    <button
                      type="button"
                      className={`constellation-btn ${showLinkForm ? 'primary' : 'secondary'}`}
                      onClick={() => {
                        setShowLinkForm((open) => !open);
                        setActionError('');
                      }}
                      aria-expanded={showLinkForm}
                    >
                      {showLinkForm ? <X size={14} /> : <Link2 size={14} />}
                      {showLinkForm ? 'Close Link' : 'Add Link'}
                    </button>

                    {!confirmDeleteSkill ? (
                      <button
                        type="button"
                        className="constellation-btn danger"
                        onClick={() => setConfirmDeleteSkill(true)}
                      >
                        <Trash2 size={13} /> Delete Skill
                      </button>
                    ) : (
                      <div className="constellation-delete-confirm">
                        <button
                          type="button"
                          className="constellation-btn danger-solid"
                          onClick={handleDeleteSkill}
                        >
                          <Trash2 size={13} /> Confirm Delete
                        </button>
                        <button
                          type="button"
                          className="constellation-btn secondary"
                          onClick={() => setConfirmDeleteSkill(false)}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {showLinkForm && (
                  <form className="constellation-inline-link-form" onSubmit={handleAddLinkSubmit} noValidate>
                    <input
                      ref={linkTitleInputRef}
                      type="text"
                      value={linkTitle}
                      onChange={(e) => setLinkTitle(e.target.value)}
                      placeholder="Link title (e.g. Portfolio Demo, GitHub Repo)..."
                      aria-label="Experience link title"
                    />
                    <input
                      type="url"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://example.com/project"
                      aria-label="Experience link URL"
                    />
                    <button type="submit" className="constellation-btn primary" disabled={savingLink}>
                      <Link2 size={14} /> {savingLink ? 'Saving...' : 'Save Link'}
                    </button>
                  </form>
                )}

                <div className="constellation-experiences-subbar">
                  <strong>
                    <FileText size={14} /> Uploaded Experiences for {selectedSkill.name} ({selectedSkill.evidence.length})
                  </strong>
                  <small>Accepts PDF, PNG, JPG, TXT files or reference links</small>
                </div>

                {selectedSkill.evidence.length === 0 ? (
                  <div className="constellation-empty-exp">
                    No experiences added for <strong>{selectedSkill.name}</strong> yet. Click{' '}
                    <strong>Add Experience</strong> above to upload a file or <strong>Add Link</strong> to attach a URL.
                  </div>
                ) : (
                  <div className="constellation-exp-grid">
                    {selectedSkill.evidence.map((ev) => {
                      const uploadedFile = fileUrlsById[ev.id];

                      return (
                        <article key={ev.id} className="constellation-exp-item">
                          <div className="evidence-item-top">
                            <div className="constellation-exp-title">
                              <span className="evidence-type-badge">{ev.evidence_type}</span>
                              <strong>{ev.title}</strong>
                            </div>
                          </div>

                          {ev.description && <p className="constellation-exp-desc">{ev.description}</p>}

                          <div className="constellation-exp-footer">
                            <small>
                              Added {new Date(ev.submitted_at).toLocaleDateString()}
                            </small>
                            <div className="constellation-exp-actions">
                              {uploadedFile && (
                                <>
                                  <a
                                    href={uploadedFile.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="constellation-btn secondary"
                                  >
                                    <Eye size={12} /> View file
                                  </a>
                                  <a
                                    href={uploadedFile.url}
                                    download={uploadedFile.name}
                                    className="constellation-btn secondary"
                                  >
                                    <Download size={12} /> Download
                                  </a>
                                </>
                              )}

                              {!uploadedFile && ev.reference_url && (
                                <a
                                  href={ev.reference_url.startsWith('http') ? ev.reference_url : `https://${ev.reference_url}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="constellation-btn secondary"
                                >
                                  <ExternalLink size={12} /> View reference
                                </a>
                              )}

                              <button
                                type="button"
                                className="constellation-btn danger"
                                onClick={() => handleRemoveEvidence(ev.id)}
                                aria-label={`Remove ${ev.title}`}
                              >
                                <Trash2 size={11} /> Remove
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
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
