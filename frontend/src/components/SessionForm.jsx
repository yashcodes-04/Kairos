import React, { useEffect, useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import './SessionForm.css';
import { validateSessionForm } from '../services/sessionValidation';

const blankSession = { title: '', topic: '', level: '', time: '', durationHours: '0', durationMinutes: '0', seats: '', fee: '99', description: '' };

const parseDuration = (duration = '') => {
  const value = String(duration).trim();
  const hours = Number(value.match(/(\d+)\s*(?:h|hour|hours)/i)?.[1] || 0);
  const minutes = Number(value.match(/(\d+)\s*(?:m|min|mins|minute|minutes)/i)?.[1] || 0);
  const totalMinutes = hours * 60 + minutes;
  if (!totalMinutes) return { durationHours: '0', durationMinutes: '0' };
  return { durationHours: String(Math.floor(totalMinutes / 60)), durationMinutes: String(totalMinutes % 60) };
};

function Field({ label, id, error, children }) {
  return <div className="session-form-field"><label htmlFor={id}>{label}</label>{children}{error && <small className="field-error">{error}</small>}</div>;
}

export default function SessionForm({ initialSession, submitLabel, onSubmit, onCancel, saving }) {
  const [form, setForm] = useState(blankSession);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setForm(initialSession ? { title: initialSession.title, topic: initialSession.topic, level: initialSession.level, time: initialSession.time, ...parseDuration(initialSession.duration), seats: String(initialSession.seats), fee: String(initialSession.fee ?? 99), description: initialSession.description } : blankSession);
    setErrors({});
  }, [initialSession]);

  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validateSessionForm(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length === 0) {
      const { durationHours, durationMinutes, ...session } = form;
      onSubmit({ ...session, seats: Number(form.seats), fee: Number(form.fee), title: form.title.trim(), time: form.time.trim(), duration: `${Number(durationHours)} hours ${Number(durationMinutes)} minutes`, description: form.description.trim() });
    }
  };

  return <form className="session-form" onSubmit={handleSubmit} noValidate>
    <Field label="Session title" id="sessionTitle" error={errors.title}><input id="sessionTitle" value={form.title} onChange={update('title')} placeholder="Example: React components for beginners" /></Field>
    <div className="session-form-row">
      <Field label="Topic" id="sessionTopic" error={errors.topic}><select id="sessionTopic" value={form.topic} onChange={update('topic')}><option value="">Choose topic</option><option>Development</option><option>Design</option><option>Career</option></select></Field>
      <Field label="Level" id="sessionLevel" error={errors.level}><select id="sessionLevel" value={form.level} onChange={update('level')}><option value="">Choose level</option><option>Beginner</option><option>Intermediate</option><option>All levels</option></select></Field>
    </div>
    <div className="session-form-row session-form-row-details">
      <Field label="Day and time" id="sessionTime" error={errors.time}><input id="sessionTime" value={form.time} onChange={update('time')} placeholder="Saturday · 2:00 PM" /></Field>
      <Field label="Duration" id="sessionDurationHours" error={errors.duration}><div className="session-duration-control"><span><input id="sessionDurationHours" aria-label="Hours" aria-invalid={Boolean(errors.duration)} type="number" min="0" max="12" value={form.durationHours} onChange={update('durationHours')} /> Hours</span><span><input id="sessionDurationMinutes" aria-label="Minutes" aria-invalid={Boolean(errors.duration)} type="number" min="0" max="59" value={form.durationMinutes} onChange={update('durationMinutes')} /> Minutes</span></div></Field>
      <Field label="Seats" id="sessionSeats" error={errors.seats}><input id="sessionSeats" type="number" min="1" max="20" value={form.seats} onChange={update('seats')} placeholder="5" /></Field>
      <Field label="Session fee" id="sessionFee" error={errors.fee}><div className="session-fee-control"><input id="sessionFee" type="range" min="9" max="299" step="1" value={form.fee} onChange={update('fee')} aria-label="Session fee in rupees" aria-valuetext={`₹${form.fee}`} aria-describedby="sessionFeeValue" style={{ '--fee-progress': `${((Number(form.fee) - 9) / 290) * 100}%` }} /><output id="sessionFeeValue">₹{form.fee}</output></div></Field>
    </div>
    <Field label="What will students learn?" id="sessionDescription" error={errors.description}><textarea id="sessionDescription" value={form.description} onChange={update('description')} placeholder="Explain the hands-on outcome of this session." /></Field>
    <div className="session-form-actions"><button type="button" className="session-cancel-button" onClick={onCancel}><ArrowLeft size={16} /> Cancel</button><button type="submit" className="session-save-button" disabled={saving}>{saving ? 'Saving...' : <><Save size={16} /> {submitLabel}</>}</button></div>
  </form>;
}
