import React, { useState } from 'react';
import {
  BriefcaseBusiness, Building2, ChevronDown, ChevronRight,
  Lock, LogOut, Moon, Settings, Sun, UserCheck, UserRound, Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import SignOutOverlay from './SignOutOverlay';

export default function RecruiterSidebar({
  activePage,
  onChange,
  pendingCount = 0,
  workersCount = 0,
  aboutSubmitted = true,
}) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const signOut = () => { logout(); navigate('/login'); };

  const locked = !aboutSubmitted;

  return (
    <aside className="recruiter-sidebar" aria-label="Recruiter workspace navigation">
      <p className="recruiter-sidebar-label">WORKSPACE</p>

      <nav>
        <button
          type="button"
          className={activePage === 'listings' || activePage === 'jobs' || activePage === 'post-job' ? 'active' : ''}
          onClick={() => !locked && onChange('listings')}
          disabled={locked}
          style={locked ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
          title={locked ? 'Complete About Us first' : undefined}
        >
          <BriefcaseBusiness size={18} />
          <span>My listings</span>
          {locked ? <Lock size={13} style={{ opacity: 0.7 }} /> : <ChevronRight size={15} />}
        </button>
        <button
          type="button"
          className={activePage === 'applicants' ? 'active' : ''}
          onClick={() => !locked && onChange('applicants')}
          disabled={locked}
          style={locked ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
          title={locked ? 'Complete About Us first' : undefined}
        >
          <Users size={18} />
          <span>Applicants</span>
          {pendingCount > 0 && !locked && (
            <span style={{ marginLeft: 'auto', marginRight: '6px', fontSize: '11px', background: 'var(--accent-gold)', color: '#163d36', padding: '1px 7px', borderRadius: '10px', fontWeight: 800 }}>
              {pendingCount}
            </span>
          )}
          {locked ? <Lock size={13} style={{ opacity: 0.7 }} /> : <ChevronRight size={15} />}
        </button>
        <button
          type="button"
          className={activePage === 'workers' ? 'active' : ''}
          onClick={() => !locked && onChange('workers')}
          disabled={locked}
          style={locked ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
          title={locked ? 'Complete About Us first' : undefined}
        >
          <UserCheck size={18} />
          <span>Recruited workers</span>
          {workersCount > 0 && !locked && (
            <span style={{ marginLeft: 'auto', marginRight: '6px', fontSize: '11px', background: 'var(--light-green)', color: 'var(--green)', padding: '1px 7px', borderRadius: '10px', fontWeight: 800 }}>
              {workersCount}
            </span>
          )}
          {locked ? <Lock size={13} style={{ opacity: 0.7 }} /> : <ChevronRight size={15} />}
        </button>
        <button
          type="button"
          className={activePage === 'about' ? 'active' : ''}
          onClick={() => onChange('about')}
        >
          <Building2 size={18} />
          <span>About us</span>
          {locked && (
            <span style={{ marginLeft: 'auto', marginRight: '6px', fontSize: '10px', background: 'var(--accent-gold)', color: '#163d36', padding: '1px 7px', borderRadius: '10px', fontWeight: 800 }}>
              Required
            </span>
          )}
          <ChevronRight size={15} />
        </button>
      </nav>

      {/* Settings */}
      <div className="student-sidebar-settings">
        <button
          type="button"
          className={settingsOpen ? 'sidebar-settings-trigger active' : 'sidebar-settings-trigger'}
          onClick={() => setSettingsOpen((o) => !o)}
          aria-expanded={settingsOpen}
        >
          <Settings size={18} />
          <span>Settings</span>
          <ChevronDown size={15} />
        </button>
        {settingsOpen && (
          <div className="sidebar-settings-menu">
            <button type="button" onClick={() => navigate('/settings')}>
              <UserRound size={15} /> Edit profile
            </button>
            <div className="sidebar-theme-row">
              <button type="button" className={`sidebar-theme-option${theme === 'light' ? ' active' : ''}`} onClick={() => setTheme('light')} aria-pressed={theme === 'light'}><Sun size={13} /> Light</button>
              <button type="button" className={`sidebar-theme-option${theme === 'dark' ? ' active' : ''}`} onClick={() => setTheme('dark')} aria-pressed={theme === 'dark'}><Moon size={13} /> Dark</button>
            </div>
            <button type="button" className="sidebar-logout" onClick={signOut}>
              <LogOut size={15} /> Log out <small>Ctrl + B</small>
            </button>
          </div>
        )}
      </div>
      <SignOutOverlay name={user?.name} onConfirm={signOut} />
    </aside>
  );
}
