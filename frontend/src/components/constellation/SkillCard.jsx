import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Link2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

/**
 * Interactive skill card rendered below the Skill Constellation graph when a node is selected.
 * Displays skill name, category, static status pill, per-skill file/link uploads, uploaded experiences,
 * and skill deletion.
 */
export default function SkillCard({
  skill,
  fileUrlsById,
  uploading,
  savingLink,
  onUploadExperience,
  onAddLink,
  onRemoveEvidence,
  onDeleteSkill,
  onClearError,
}) {
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [confirmDeleteSkill, setConfirmDeleteSkill] = useState(false);

  const fileInputRef = useRef(null);
  const linkTitleInputRef = useRef(null);

  const displayStatus =
    skill.status === 'developing' || skill.status === 'verified' ? 'developing' : 'discovered';

  useEffect(() => {
    if (showLinkForm) {
      linkTitleInputRef.current?.focus();
    }
  }, [showLinkForm]);

  const handleUploadClick = () => {
    if (uploading) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    onUploadExperience(skill.skill_id, file);
    event.target.value = '';
  };

  const handleLinkFormSubmit = async (event) => {
    event.preventDefault();
    const saved = await onAddLink(skill.skill_id, { title: linkTitle, url: linkUrl });
    if (saved) {
      setLinkTitle('');
      setLinkUrl('');
      setShowLinkForm(false);
    }
  };

  return (
    <section
      className="constellation-experience-card"
      aria-label={`Selected skill ${skill.name}`}
    >
      <div className="constellation-experience-top">
        <div>
          <div className="constellation-experience-meta">
            <span className="constellation-node-cat">{skill.category}</span>
            <span className={`skill-status-pill ${displayStatus}`}>
              {displayStatus === 'developing' ? <Sparkles size={12} /> : <Check size={12} />}
              {displayStatus}
            </span>
          </div>
          <h2>{skill.name}</h2>
          <small>
            Upload PDFs, images, text files, or add project links specifically for {skill.name}.
          </small>
        </div>

        <div className="constellation-experience-controls">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf, .png, .jpg, .jpeg, .txt"
            onChange={handleFileChange}
            style={{ display: 'none' }}
            aria-hidden="true"
          />
          <button
            type="button"
            className="constellation-btn primary constellation-card-upload-btn"
            onClick={handleUploadClick}
            disabled={uploading}
          >
            <Upload size={15} /> {uploading ? 'Uploading...' : 'Add Experience'}
          </button>

          <button
            type="button"
            className={`constellation-btn ${showLinkForm ? 'primary' : 'secondary'}`}
            onClick={() => {
              setShowLinkForm((open) => !open);
              onClearError();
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
                onClick={() => {
                  setConfirmDeleteSkill(false);
                  onDeleteSkill(
                    skill.skill_id,
                    skill.name,
                    (skill.evidence || []).map((ev) => ev.id)
                  );
                }}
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
        <form className="constellation-inline-link-form" onSubmit={handleLinkFormSubmit} noValidate>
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
          <FileText size={14} /> Uploaded Experiences for {skill.name} ({skill.evidence.length})
        </strong>
        <small>Accepts PDF, PNG, JPG, TXT files or reference links</small>
      </div>

      {skill.evidence.length === 0 ? (
        <div className="constellation-empty-exp">
          No experiences added for <strong>{skill.name}</strong> yet. Click{' '}
          <strong>Add Experience</strong> above to upload a file or <strong>Add Link</strong> to attach a URL.
        </div>
      ) : (
        <div className="constellation-exp-grid">
          {skill.evidence.map((ev) => {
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
                  <small>Added {new Date(ev.submitted_at).toLocaleDateString()}</small>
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
                      onClick={() => onRemoveEvidence(ev.id)}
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
  );
}
