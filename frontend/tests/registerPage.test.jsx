// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext';
import { api } from '../src/services/api';
import RegisterPage from '../src/pages/RegisterPage';

function renderRegister() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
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

test('renders RegisterPage animations, switches role copy dynamically, and preserves validation & submission', async () => {
  api.resetToDemoData();
  const { container } = renderRegister();

  // 1. Background constellation canvas + initial Student welcome copy
  const canvas = container.querySelector('canvas.register-constellation-canvas');
  expect(canvas).toBeTruthy();
  expect(screen.getByText('THE RIGHT MOMENT FOR WORK')).toBeTruthy();
  expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('More than a job.');
  expect(screen.getByText('ONE PLACE. THE RIGHT CONNECTION.')).toBeTruthy();

  const studentBtn = screen.getByRole('button', { name: /I'm a student/i });
  const recruiterBtn = screen.getByRole('button', { name: /I'm a recruiter/i });
  expect(studentBtn.getAttribute('aria-pressed')).toBe('true');
  expect(recruiterBtn.getAttribute('aria-pressed')).toBe('false');

  // 2. Switching role updates sliding active state, left headline, and right form fields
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
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('More than a job.');
  });

  const submitBtn = screen.getByRole('button', { name: /Create account/i });
  fireEvent.click(submitBtn);
  expect(screen.getByText('Please complete all required fields.')).toBeTruthy();

  // 3. Complete valid Student signup and verify submission & redirect still work
  fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: 'Aarav Patel' } });
  fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'aarav.patel@example.com' } });
  fireEvent.change(screen.getByLabelText(/College or university/i), { target: { value: 'Delhi University' } });
  fireEvent.change(screen.getByLabelText(/Course \/ degree/i), { target: { value: 'B.Tech' } });
  fireEvent.change(screen.getByLabelText(/Availability/i), { target: { value: 'Weekdays' } });
  fireEvent.change(screen.getByLabelText(/Create password/i), { target: { value: 'Kairos@2026!' } });
  fireEvent.click(screen.getByRole('checkbox'));

  const registerSpy = vi.spyOn(api, 'register');
  fireEvent.click(screen.getByRole('button', { name: /Create account/i }));

  expect(screen.getByText('Creating account...')).toBeTruthy();
  await waitFor(() => {
    expect(registerSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Account created! Opening your workspace...')).toBeTruthy();
  });
  await waitFor(() => {
    expect(screen.getByText('Student Workspace')).toBeTruthy();
  }, { timeout: 2500 });
  registerSpy.mockRestore();
}, 15000);
