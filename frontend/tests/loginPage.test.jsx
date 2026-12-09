// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext';
import { api } from '../src/services/api';
import LoginPage from '../src/pages/LoginPage';

function renderLogin() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/login']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/student" element={<div>Student Workspace</div>} />
          <Route path="/recruiter" element={<div>Recruiter Workspace</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  api.resetToDemoData();
});

test('renders LoginPage animations, switches role copy dynamically, and preserves validation, demo fill, and sign in', async () => {
  api.resetToDemoData();
  const { container } = renderLogin();

  // 1. Background constellation canvas + initial Student welcome copy
  const canvas = container.querySelector('canvas.register-constellation-canvas');
  expect(canvas).toBeTruthy();
  expect(screen.getByText('THE RIGHT MOMENT FOR WORK')).toBeTruthy();
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Work that fits');
  expect(screen.getByText('HOW KAIROS WORKS')).toBeTruthy();

  const studentBtn = screen.getByRole('button', { name: /I'm a student/i });
  const recruiterBtn = screen.getByRole('button', { name: /I'm a recruiter/i });
  expect(studentBtn.getAttribute('aria-pressed')).toBe('true');
  expect(recruiterBtn.getAttribute('aria-pressed')).toBe('false');

  // 2. Switching role updates sliding active state, left headline, and right company field
  fireEvent.click(recruiterBtn);
  expect(recruiterBtn.getAttribute('aria-pressed')).toBe('true');
  expect(studentBtn.getAttribute('aria-pressed')).toBe('false');

  await waitFor(() => {
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Hire top student talent.');
  });
  expect(screen.getByLabelText(/Company name/i)).toBeTruthy();

  // Switch back to Student and verify validation still prevents incomplete submit
  fireEvent.click(studentBtn);
  await waitFor(() => {
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Work that fits');
  });

  fireEvent.click(screen.getByRole('button', { name: /Sign in/i }));
  expect(screen.getByText('Please enter all required login details.')).toBeTruthy();

  // 3. Forgot password modal still opens cleanly
  fireEvent.click(screen.getByRole('button', { name: /Forgot password\?/i }));
  expect(screen.getByRole('heading', { name: /Reset Password/i })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /Close/i }));

  // 4. Demo account menu switches role & fills credentials, then signs in cleanly
  fireEvent.click(screen.getByRole('button', { name: /Demo accounts/i }));
  fireEvent.click(screen.getByRole('button', { name: /Spy Tech/i }));
  await waitFor(() => {
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Hire top student talent.');
  });

  // Switch via Demo menu to Rahul Student and submit login
  fireEvent.click(screen.getByRole('button', { name: /Demo accounts/i }));
  fireEvent.click(screen.getByRole('button', { name: /Rahul/i }));
  await waitFor(() => {
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Work that fits');
  });

  const loginSpy = vi.spyOn(api, 'login');
  fireEvent.click(screen.getByRole('button', { name: /Sign in/i }));

  expect(screen.getByText('Signing in...')).toBeTruthy();
  await waitFor(() => {
    expect(loginSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Welcome back,/i)).toBeTruthy();
  });
  await waitFor(() => {
    expect(screen.getByText('Student Workspace')).toBeTruthy();
  }, { timeout: 2000 });
  loginSpy.mockRestore();
}, 15000);
