// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, test } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../src/context/AuthContext';
import { ThemeProvider } from '../src/context/ThemeContext';
import { NotificationProvider } from '../src/context/NotificationContext';
import { api } from '../src/services/api';
import CompanyProfilePage from '../src/pages/CompanyProfilePage';

function renderCompanyProfile(recruiterId) {
  return render(
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <MemoryRouter initialEntries={[`/companies/${recruiterId}`]}>
            <Routes>
              <Route path="/companies/:recruiterId" element={<CompanyProfilePage />} />
            </Routes>
          </MemoryRouter>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  api.resetToDemoData();
});

test('student CompanyProfilePage displays saved recruiter About Us data without hardcoded placeholders and remains read-only', async () => {
  const recruiter = await api.register({
    name: 'Neha Verma',
    email: 'neha@northstar.example',
    password: 'Password@123',
    role: 'Recruiter',
    company: 'Northstar Labs',
    jobTitle: 'Founder',
    industry: 'Technology',
  });

  await api.saveRecruiterAboutUs(recruiter.id, {
    companyName: 'Northstar Labs Pvt Ltd',
    companyAddress: 'Plot 18, IT Park, Chandigarh',
    companyEmail: 'hr@northstarlabs.example',
    instagramHandle: '@northstar.labs',
    about: 'Northstar Labs mentors college students on real-world React and API engineering projects.',
    managers: [{ name: 'Arjun Kapoor', email: 'arjun.manager@northstarlabs.example' }],
  });

  await api.postJob({
    recruiterId: recruiter.id,
    title: 'Part-time UI Intern',
    type: 'Hybrid',
    location: 'Chandigarh',
    hours: '10–15 hours',
    pay: '300',
    vacancies: 2,
    description: 'Assist the frontend team with component polish.',
  });

  const { container, unmount } = renderCompanyProfile(recruiter.id);

  await waitFor(() => {
    expect(screen.getByRole('heading', { level: 1, name: 'Northstar Labs Pvt Ltd' })).toBeTruthy();
  });

  expect(screen.getByText('Northstar Labs mentors college students on real-world React and API engineering projects.')).toBeTruthy();
  expect(screen.getByText('Plot 18, IT Park, Chandigarh')).toBeTruthy();
  expect(screen.getByText('hr@northstarlabs.example')).toBeTruthy();
  expect(screen.getByText('Arjun Kapoor')).toBeTruthy();
  expect(screen.getByText('arjun.manager@northstarlabs.example')).toBeTruthy();
  expect(screen.getByText(/@northstar\.labs/)).toBeTruthy();
  expect(screen.getByText('Part-time UI Intern')).toBeTruthy();

  // No hardcoded placeholder text
  expect(screen.queryByText(/Roles made for student schedules/i)).toBeNull();
  expect(screen.queryByText(/is hiring students for flexible, practical work/i)).toBeNull();
  expect(screen.queryByText(/Dr Tea Cafe/i)).toBeNull();

  // Students cannot edit company information
  expect(container.querySelectorAll('input, textarea, select, form').length).toBe(0);
  expect(screen.queryByRole('button', { name: /save|edit|submit/i })).toBeNull();

  // Recruiter updates manager and Instagram (existing edit permission after submission)
  await api.saveRecruiterAboutUs(recruiter.id, {
    instagramHandle: '@northstar.india',
    managers: [{ name: 'Riya Malhotra', email: 'riya.lead@northstarlabs.example' }],
  });

  // Simulate student page refresh (unmount and remount fresh from persisted localStorage)
  unmount();
  renderCompanyProfile(recruiter.id);

  await waitFor(() => {
    expect(screen.getByText('Riya Malhotra')).toBeTruthy();
  });
  expect(screen.getByText('riya.lead@northstarlabs.example')).toBeTruthy();
  expect(screen.getByText(/@northstar\.india/)).toBeTruthy();
  expect(screen.getByText('Northstar Labs mentors college students on real-world React and API engineering projects.')).toBeTruthy();
  expect(screen.getByText('Plot 18, IT Park, Chandigarh')).toBeTruthy();
});

test('getJobById and getActiveJobs prefer saved About Us company name without hardcoded Dr Tea Cafe fallback', async () => {
  const recruiter = await api.register({
    name: 'Karan Bedi',
    email: 'karan@verde.example',
    password: 'Password@123',
    role: 'Recruiter',
    company: 'Verde Studio',
    jobTitle: 'Manager',
    industry: '',
  });

  await api.saveRecruiterAboutUs(recruiter.id, {
    companyName: 'Verde Design Studio',
    companyAddress: 'Sector 22, Chandigarh',
    companyEmail: 'hello@verdestudio.example',
    instagramHandle: '',
    about: 'Verde Design Studio creates accessible campus software.',
    managers: [{ name: 'Karan Bedi', email: 'karan@verde.example' }],
  });

  const posted = await api.postJob({
    recruiterId: recruiter.id,
    title: 'Design Assistant',
    type: 'Remote',
    location: 'Remote',
    hours: '5–10 hours',
    pay: '220',
    vacancies: 1,
    description: 'Help prepare component libraries.',
  });

  const jobDetail = await api.getJobById(posted.id);
  expect(jobDetail.company).toBe('Verde Design Studio');
  expect(jobDetail.industry).toBe('');

  const activeJobs = await api.getActiveJobs(1);
  const matched = activeJobs.find((j) => Number(j.id) === Number(posted.id));
  expect(matched.company).toBe('Verde Design Studio');
  expect(matched.industry).toBe('');

  const recruiterAbout = await api.getRecruiterAboutUs(recruiter.id);
  expect(recruiterAbout.submitted).toBe(true);
  expect(recruiterAbout.companyName).toBe('Verde Design Studio');
});
