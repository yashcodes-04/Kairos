import React, { useEffect, useState } from 'react';
import { ArrowLeft, Camera, ExternalLink, FileUp, GitBranch, Plus, RefreshCw, Save, Trash2, X } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { fetchGithubProfile } from '../services/githubApi';
import { useNotifications } from '../context/NotificationContext';
import { compressProfileImage } from '../utils/portfolioDb';

export default function EditPortfolioPage() {
  const { user } = useAuth();
  const { addNotification } = useNotifications();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ bio: '', skills: '', resumeLabel: '', githubUsername: '', projects: [] });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [profileImage, setProfileImage] = useState(undefined);
  const [previewUrl, setPreviewUrl] = useState('');
  const [githubData, setGithubData] = useState(null);
  const [githubLoading, setGithubLoading] = useState(false);
  const [githubError, setGithubError] = useState('');

  useEffect(() => {
    api.getStudentPortfolio(user.id)
      .then((data) => {
        setForm({
          bio: data.bio,
          skills: data.skills.join(', '),
          resumeLabel: data.resumeLabel,
          githubUsername: data.githubUsername || '',
          projects: data.projects,
        });
        setProfileImage(data.profileImage || null);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [user.id]);

  useEffect(() => {
    if (!profileImage) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(profileImage);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [profileImage]);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const updateProject = (index, field, value) => setForm((current) => ({
    ...current,
    projects: current.projects.map((project, projectIndex) => (projectIndex === index ? { ...project, [field]: value } : project)),
  }));
  const addProject = () => setForm((current) => ({
    ...current,
    projects: [...current.projects, { title: '', stack: '', description: '', repoUrl: '', liveUrl: '' }],
  }));
  const removeProject = (index) => setForm((current) => ({
    ...current,
    projects: current.projects.filter((_, projectIndex) => projectIndex !== index),
  }));

  const choosePhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid image file (PNG, JPG, or WebP).');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Profile picture must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }
    setError('');
    try {
      const compressed = await compressProfileImage(file, 400);
      setProfileImage(compressed);
    } catch (err) {
      setError(err.message || 'Could not process the selected image.');
    }
  };

  const removePhoto = () => {
    setProfileImage(null);
  };

  const handleFetchGithub = async (usernameOverride) => {
    const targetUsername = typeof usernameOverride === 'string' ? usernameOverride : form.githubUsername;
    setGithubError('');
    setGithubLoading(true);
    try {
      const result = await fetchGithubProfile(targetUsername);
      setGithubData(result);
      update('githubUsername', result.profile.login);
    } catch (err) {
      setGithubData(null);
      setGithubError(err.message || 'Could not fetch GitHub profile.');
    } finally {
      setGithubLoading(false);
    }
  };

  const importGithubRepo = (repo) => {
    const alreadyAdded = form.projects.some(
      (p) => p.title.trim().toLowerCase() === repo.name.trim().toLowerCase()
    );
    if (alreadyAdded) return;
    setForm((current) => ({
      ...current,
      projects: [
        ...current.projects,
        {
          title: repo.name,
          stack: repo.language || 'Code',
          description: repo.description || 'Repository imported from GitHub.',
          repoUrl: repo.htmlUrl || '',
          liveUrl: repo.homepage || '',
        },
      ],
    }));
  };

  const chooseResume = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Resume must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }
    setError('');
    setResumeFile(file);
    update('resumeLabel', file.name);
  };

  const save = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    const skills = form.skills.split(',').map((skill) => skill.trim()).filter(Boolean);
    if (form.bio.trim() && form.bio.trim().length < 20) {
      return setError('Your bio should be at least 20 characters, or leave it blank for now.');
    }
    if (form.projects.some((project) => !project.title.trim() || !project.stack.trim() || !project.description.trim())) {
      return setError('Complete the title, stack, and description for every project, or remove the unfinished project.');
    }
    setSaving(true);
    try {
      await api.updateStudentPortfolio(user.id, {
        ...form,
        bio: form.bio.trim() || 'This student has not added a bio yet.',
        skills,
        resumeLabel: form.resumeLabel.trim() || 'Resume available on request',
        profileImage,
      });
      if (resumeFile) await api.uploadStudentResume(user.id, resumeFile);
      setMessage('Portfolio updated successfully.');
      addNotification({
        title: 'Portfolio updated',
        body: 'Your latest photo, skills, and projects are now visible in your portfolio.',
        type: 'portfolio',
      });
      setResumeFile(null);
    } catch (err) {
      setError(err.message || 'Could not update portfolio.');
    } finally {
      setSaving(false);
    }
  };

  const initials = (user?.name || 'Student')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'ST';

  return (
    <div className="dashboard-screen">
      <Navbar workspaceLabel="Edit portfolio" />
      <main className="portfolio-edit-page">
        <Link className="back-to-jobs" to="/profile" state={location.state}>
          <ArrowLeft size={16} /> Back to portfolio
        </Link>
        <section className="portfolio-edit-header">
          <p className="small-heading">STUDENT PORTFOLIO</p>
          <h1>Edit your portfolio</h1>
          <p>Start small—add a profile picture, skills, projects, and a resume whenever you are ready.</p>
        </section>

        {loading ? (
          <p className="session-loading">Loading portfolio...</p>
        ) : (
          <form className="portfolio-edit-form" onSubmit={save}>
            <section className="profile-photo-section">
              <h2>Profile picture <small>Optional</small></h2>
              <p>Visible to recruiters and fellow students viewing your portfolio. Stored locally in IndexedDB.</p>
              <div className="profile-photo-row">
                <div className="profile-photo-preview">
                  {previewUrl ? <img src={previewUrl} alt={`${user?.name || 'Student'} preview`} /> : <span>{initials}</span>}
                </div>
                <div className="profile-photo-actions">
                  <label className="resume-upload-control profile-photo-upload-label">
                    <Camera size={16} />
                    <span>{previewUrl ? 'Change photo' : 'Upload photo'}</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={choosePhoto} />
                  </label>
                  {previewUrl && (
                    <button type="button" className="remove-photo-button" onClick={removePhoto}>
                      <X size={14} /> Remove photo
                    </button>
                  )}
                </div>
              </div>
            </section>

            <label>
              About you <small>Optional</small>
              <textarea
                value={form.bio}
                onChange={(event) => update('bio', event.target.value)}
                placeholder="Share what you are learning or hoping to build."
              />
            </label>

            <label>
              Skills <small>Optional — separate skills with commas</small>
              <input
                value={form.skills}
                onChange={(event) => update('skills', event.target.value)}
                placeholder="React, JavaScript, CSS"
              />
            </label>

            <section className="resume-upload-section">
              <h2>Resume <small>Optional</small></h2>
              <p>Upload a PDF, DOC, or DOCX file up to 5 MB. Saved in your browser via IndexedDB.</p>
              <label className="resume-upload-control">
                <FileUp size={17} />
                <span>{resumeFile ? resumeFile.name : 'Choose resume file'}</span>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={chooseResume}
                />
              </label>
              <small>{resumeFile ? 'Ready to upload when you save.' : `Current label: ${form.resumeLabel || 'No resume added yet'}`}</small>
            </section>

            <section className="github-fetch-section">
              <h2><GitBranch size={17} /> GitHub Profile <small>Optional — REST API</small></h2>
              <p>Fetch your public GitHub profile and import repositories straight into your portfolio projects.</p>
              <div className="github-fetch-row">
                <input
                  type="text"
                  value={form.githubUsername}
                  onChange={(event) => update('githubUsername', event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      handleFetchGithub();
                    }
                  }}
                  placeholder="Enter GitHub username (e.g. octocat)"
                  aria-label="GitHub username"
                />
                <button
                  type="button"
                  className="add-project-button"
                  onClick={() => handleFetchGithub()}
                  disabled={githubLoading}
                >
                  {githubLoading ? <RefreshCw size={14} className="spin-icon" /> : <GitBranch size={14} />}
                  {githubLoading ? 'Fetching...' : 'Fetch GitHub'}
                </button>
              </div>

              {githubError && (
                <div className="github-fetch-error" role="alert">
                  <span>{githubError}</span>
                  <button type="button" onClick={() => handleFetchGithub()}>
                    <RefreshCw size={12} /> Retry
                  </button>
                </div>
              )}

              {githubData && (
                <div className="github-fetch-preview">
                  <div className="github-preview-head">
                    {githubData.profile.avatarUrl && (
                      <img src={githubData.profile.avatarUrl} alt={githubData.profile.login} />
                    )}
                    <div>
                      <strong>{githubData.profile.name} (@{githubData.profile.login})</strong>
                      <small>{githubData.profile.publicRepos} public repos · {githubData.profile.followers} followers</small>
                    </div>
                    <a href={githubData.profile.htmlUrl} target="_blank" rel="noreferrer">
                      <ExternalLink size={13} /> Profile
                    </a>
                  </div>

                  {githubData.repos.length > 0 && (
                    <div className="github-repos-list">
                      {githubData.repos.map((repo) => {
                        const imported = form.projects.some(
                          (p) => p.title.trim().toLowerCase() === repo.name.trim().toLowerCase()
                        );
                        return (
                          <div key={repo.id} className="github-repo-item">
                            <div>
                              <strong>{repo.name}</strong>
                              <small>{repo.language} · ★ {repo.stars}</small>
                            </div>
                            <button
                              type="button"
                              className="add-project-button"
                              disabled={imported}
                              onClick={() => importGithubRepo(repo)}
                            >
                              {imported ? 'Imported' : 'Import'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>

            <section>
              <div className="project-form-heading">
                <div>
                  <h2>Projects <small>Optional</small></h2>
                  <p>Add projects when you have something to show—your portfolio works without them too.</p>
                </div>
                <button type="button" className="add-project-button" onClick={addProject}>
                  <Plus size={15} /> Add project
                </button>
              </div>
              {form.projects.length ? (
                form.projects.map((project, index) => (
                  <div className="portfolio-edit-project" key={index}>
                    <div className="project-form-top">
                      <strong>Project {index + 1}</strong>
                      <button type="button" onClick={() => removeProject(index)}>
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                    <input
                      value={project.title}
                      onChange={(event) => updateProject(index, 'title', event.target.value)}
                      placeholder="Project title"
                    />
                    <input
                      value={project.stack}
                      onChange={(event) => updateProject(index, 'stack', event.target.value)}
                      placeholder="Tech stack"
                    />
                    <textarea
                      value={project.description}
                      onChange={(event) => updateProject(index, 'description', event.target.value)}
                      placeholder="Project description"
                    />
                    <div className="project-link-fields">
                      <input
                        type="url"
                        value={project.repoUrl || ''}
                        onChange={(event) => updateProject(index, 'repoUrl', event.target.value)}
                        placeholder="GitHub repository URL (optional)"
                      />
                      <input
                        type="url"
                        value={project.liveUrl || ''}
                        onChange={(event) => updateProject(index, 'liveUrl', event.target.value)}
                        placeholder="Live website URL (optional)"
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="newbie-empty-form">
                  <p>No projects yet. That is completely fine—add one whenever you are ready.</p>
                </div>
              )}
            </section>

            {error && <p className="portfolio-edit-message error">{error}</p>}
            {message && <p className="portfolio-edit-message">{message}</p>}

            <div>
              <button className="session-save-button" disabled={saving}>
                <Save size={16} /> {saving ? 'Saving...' : 'Save portfolio'}
              </button>
              <button
                type="button"
                className="session-cancel-button"
                onClick={() => navigate('/profile', { state: location.state })}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
