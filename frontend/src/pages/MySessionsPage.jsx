import React, { useEffect, useMemo, useState } from 'react';
import { Edit3, Link2, PlusCircle, Send, Trash2, UsersRound, Video, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import SessionForm from '../components/SessionForm';
import { api } from '../services/api';
import { useDispatch, useSelector } from 'react-redux';
import { createSkillSession, deleteSkillSession, loadSkillSessions, setSkillSessionMeetingLink, updateSkillSession } from '../store/sessionsSlice';
import { useNotifications } from '../context/NotificationContext';
import './MySessionsPage.css';

export default function MySessionsPage({ user }) {
  const dispatch = useDispatch();
  const { addNotification } = useNotifications();
  const allSessions = useSelector((state) => state.sessions.items);
  const sessionStatus = useSelector((state) => state.sessions.status);

  const sessions = useMemo(
    () => allSessions.filter((item) => Number(item.student_id) === Number(user.id)),
    [allSessions, user.id]
  );

  const [attendees, setAttendees] = useState({});
  const [selected, setSelected] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  // Meeting Link Modal State
  const [linkModalSession, setLinkModalSession] = useState(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkSaving, setLinkSaving] = useState(false);
  const [linkError, setLinkError] = useState('');
  const [learnersModalSession, setLearnersModalSession] = useState(null);

  const load = async () => {
    try {
      const items = await dispatch(loadSkillSessions()).unwrap();
      const ownSessions = items.filter((item) => Number(item.student_id) === Number(user.id));
      const entries = await Promise.all(
        ownSessions.map(async (session) => [session.id, await api.getSkillSessionBookings(session.id, user.id)])
      );
      setAttendees(Object.fromEntries(entries));
    } catch (error) {
      setMessage(error.message || 'Could not load your sessions.');
    }
  };

  useEffect(() => {
    load();
    const handleUpdate = () => load();
    window.addEventListener('kairos_sessions_updated', handleUpdate);
    return () => window.removeEventListener('kairos_sessions_updated', handleUpdate);
  }, [dispatch, user.id]);

  const updateSession = async (form) => {
    setSaving(true);
    setMessage('');
    try {
      await dispatch(updateSkillSession({ sessionId: selected.id, studentId: user.id, updates: form })).unwrap();
      setSelected(null);
      addNotification({ title: 'Session updated', body: `${form.title} has been updated.`, type: 'session' });
    } catch (error) {
      setMessage(error.message || 'Could not update the session.');
    } finally {
      setSaving(false);
    }
  };

  const createSession = async (form) => {
    setSaving(true);
    setMessage('');
    try {
      await dispatch(createSkillSession({ ...form, studentId: user.id, teacher: user.name })).unwrap();
      setCreateOpen(false);
      addNotification({ title: 'Session published', body: `${form.title} is now live in Skill Exchange.`, type: 'session' });
    } catch (error) {
      setMessage(error.message || 'Could not create the session.');
    } finally {
      setSaving(false);
    }
  };

  const removeSession = async (session) => {
    if (!window.confirm(`Delete “${session.title}”?`)) return;
    try {
      await dispatch(deleteSkillSession({ sessionId: session.id, studentId: user.id })).unwrap();
      if (selected?.id === session.id) setSelected(null);
      if (linkModalSession?.id === session.id) setLinkModalSession(null);
      if (learnersModalSession?.id === session.id) setLearnersModalSession(null);
      setMessage('');
      addNotification({ title: 'Session deleted', body: `${session.title} has been deleted.`, type: 'session' });
    } catch (error) {
      setMessage(error.message);
    }
  };

  const openProvideLink = (session) => {
    setLinkModalSession(session);
    setLinkUrl(session.meetingLink || '');
    setLinkError('');
  };

  const handlePushMeetingLink = async (e) => {
    e.preventDefault();
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      setLinkError('Please enter a valid meeting URL (Google Meet, Zoom, MS Teams, etc.).');
      return;
    }

    setLinkSaving(true);
    setLinkError('');
    try {
      await dispatch(
        setSkillSessionMeetingLink({
          sessionId: linkModalSession.id,
          studentId: user.id,
          meetingLink: trimmed,
        })
      ).unwrap();

      let sessionAttendees = attendees[linkModalSession.id];
      if (!sessionAttendees || !sessionAttendees.length) {
        try {
          sessionAttendees = await api.getSkillSessionBookings(linkModalSession.id, user.id);
        } catch {
          sessionAttendees = [];
        }
      }

      // 1. Push notification only to booked learners (not to the host providing the link)
      sessionAttendees
        .filter((attendee) => Number(attendee.studentId) !== Number(user.id))
        .forEach((attendee) => {
          addNotification({
            title: 'Meeting link is provided, join fast!',
            body: `Meeting link is provided for "${linkModalSession.title}". Join fast!`,
            type: 'session',
            meetingLink: trimmed,
            recipient: { role: 'Student', id: attendee.studentId },
          });
        });

      window.dispatchEvent(new Event('kairos_sessions_updated'));
      setMessage('');
      addNotification({
        title: 'Meeting link published',
        body: `Meeting link pushed to ${sessionAttendees.length} booked learner${sessionAttendees.length === 1 ? '' : 's'}.`,
        type: 'session',
      });
      setLinkModalSession(null);
    } catch (err) {
      setLinkError(err.message || 'Could not publish meeting link.');
    } finally {
      setLinkSaving(false);
    }
  };

  return (
    <main className="student-workspace-content session-page">
      <section className="session-page-header">
        <div>
          <p className="small-heading">YOUR TEACHING SPACE</p>
          <h1>My skill sessions</h1>
          <p>Update your sessions and provide meeting links to enrolled students. Only booked learners can access your link.</p>
        </div>
        <button type="button" className="new-session-button" onClick={() => setCreateOpen(true)}>
          <PlusCircle size={16} /> New session
        </button>
      </section>

      <section className="my-sessions-panel">
        {message && <p className="session-form-message">{message}</p>}
        {sessionStatus === 'idle' || sessionStatus === 'loading' ? (
          <p className="session-loading">Loading your sessions...</p>
        ) : !sessions.length ? (
          <div className="my-sessions-empty">
            <h2>No sessions yet</h2>
            <p>Your first practical session could help another student make progress.</p>
            <button type="button" className="session-save-button" onClick={() => setCreateOpen(true)}>
              Create a session
            </button>
          </div>
        ) : (
          <div className="my-sessions-list">
            {sessions.map((session) => {
              const sessionLearners = attendees[session.id] || [];
              const hasLink = Boolean(session.meetingLink);

              return (
                <article
                  className={selected?.id === session.id ? 'my-session-row selected' : 'my-session-row'}
                  key={session.id}
                >
                  <div className={`session-avatar ${session.color}`}>
                    {session.teacher.split(' ').map((name) => name[0]).join('')}
                  </div>

                  <div className="my-session-content">
                    <span>{session.topic} · {session.level}</span>
                    <h3>{session.title}</h3>
                    <p>{session.time} · {session.duration} · {session.seats} seats</p>

                    {/* Meeting Link Status Display */}
                    {hasLink ? (
                      <div className="session-active-link-indicator">
                        <Video size={13} />
                        <span>Meeting link shared:</span>
                        <a
                          href={session.meetingLink.startsWith('http') ? session.meetingLink : `https://${session.meetingLink}`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {session.meetingLink}
                        </a>
                      </div>
                    ) : (
                      <div className="session-pending-link-indicator">
                        <Link2 size={13} />
                        <span>No link is provided yet</span>
                      </div>
                    )}
                  </div>

                  <div className="my-session-actions">
                      <button
                        type="button"
                        className="view-learners-button"
                        onClick={() => setLearnersModalSession(session)}
                        title="View all booked learners"
                      >
                        <UsersRound size={14} /> Learners ({sessionLearners.length})
                      </button>
                      <button
                        type="button"
                        className="provide-link-button"
                        onClick={() => openProvideLink(session)}
                        title="Provide meeting link to booked students"
                      >
                        <Video size={14} /> {hasLink ? 'Update link' : 'Provide link'}
                      </button>
                      <button
                        type="button"
                        className="icon-action-button"
                        onClick={() => setSelected(session)}
                        title="Edit session"
                        aria-label="Edit session"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-action-button delete-session-button"
                        onClick={() => removeSession(session)}
                        title="Delete session"
                        aria-label="Delete session"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
              );
            })}
          </div>
        )}
      </section>

      {createOpen && (
        <div className="create-session-modal-overlay" onClick={() => !saving && setCreateOpen(false)}>
          <section className="create-session-modal-card" role="dialog" aria-modal="true" aria-labelledby="createSessionTitle" onClick={(event) => event.stopPropagation()}>
            <div className="create-session-modal-header">
              <div><p className="small-heading">TEACH WHAT YOU KNOW</p><h2 id="createSessionTitle">Create a skill session</h2></div>
              <button type="button" className="close-modal-btn" onClick={() => setCreateOpen(false)} disabled={saving} aria-label="Close"><X size={18} /></button>
            </div>
            <p className="form-intro">Share a focused, practical lesson with other Kairos students.</p>
            <SessionForm submitLabel="Publish session" onSubmit={createSession} onCancel={() => setCreateOpen(false)} saving={saving} />
          </section>
        </div>
      )}

      {/* Edit Session Panel */}
      {selected && (
        <section className="session-form-panel edit-session-panel">
          <p className="small-heading">EDIT SESSION</p>
          <h2>Update “{selected.title}”</h2>
          <SessionForm
            initialSession={selected}
            submitLabel="Save changes"
            onSubmit={updateSession}
            onCancel={() => setSelected(null)}
            saving={saving}
          />
        </section>
      )}

      {/* Provide Meeting Link Modal */}
      {linkModalSession && (
        <div className="provide-link-modal-overlay" onClick={() => setLinkModalSession(null)}>
          <div className="provide-link-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="provide-link-modal-header">
              <h2>Provide link</h2>
              <button
                type="button"
                className="close-modal-btn"
                onClick={() => setLinkModalSession(null)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handlePushMeetingLink} className="provide-link-form">
              <label>
                Meeting URL (Google Meet, Zoom, MS Teams, etc.)
                <input
                  type="text"
                  placeholder="e.g. https://meet.google.com/abc-defg-hij"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  required
                  autoFocus
                />
              </label>

              {linkError && <p className="provide-link-error">{linkError}</p>}

              <div className="provide-link-modal-actions">
                <button
                  type="button"
                  className="session-cancel-button"
                  onClick={() => setLinkModalSession(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="session-save-button push-link-btn"
                  disabled={linkSaving}
                >
                  <Send size={15} /> {linkSaving ? 'Sending...' : 'Send link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Booked Learners Modal */}
      {learnersModalSession && (() => {
        const modalLearners = attendees[learnersModalSession.id] || [];
        return (
          <div className="create-session-modal-overlay" onClick={() => setLearnersModalSession(null)}>
            <section
              className="learners-modal-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="bookedLearnersTitle"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="create-session-modal-header">
                <div>
                  <p className="small-heading">BOOKED LEARNERS ({modalLearners.length})</p>
                  <h2 id="bookedLearnersTitle">{learnersModalSession.title}</h2>
                </div>
                <button
                  type="button"
                  className="close-modal-btn"
                  onClick={() => setLearnersModalSession(null)}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              {modalLearners.length === 0 ? (
                <div className="learners-modal-empty">
                  <UsersRound size={26} />
                  <p>No students have booked this session yet.</p>
                </div>
              ) : (
                <div className="learners-modal-list">
                  {modalLearners.map((attendee) => (
                    <Link
                      key={attendee.bookingId}
                      to={`/students/${attendee.studentId}`}
                      state={{ from: '/student?tab=my-sessions', fromName: 'My sessions', activePage: 'my-sessions' }}
                      className="learners-modal-item"
                      onClick={() => setLearnersModalSession(null)}
                    >
                      <div className="learner-avatar">
                        {attendee.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="learner-info">
                        <strong>{attendee.name}</strong>
                        <small>{[attendee.course, attendee.college].filter(Boolean).join(' · ') || 'Kairos Student'}</small>
                      </div>
                      <span className="learner-portfolio-link">View portfolio →</span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        );
      })()}
    </main>
  );
}
