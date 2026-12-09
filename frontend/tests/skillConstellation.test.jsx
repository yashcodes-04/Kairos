// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Provider } from 'react-redux';
import { AuthProvider } from '../src/context/AuthContext';
import { NotificationProvider } from '../src/context/NotificationContext';
import { store } from '../src/store/store';
import { api } from '../src/services/api';
import SkillConstellationPage from '../src/pages/SkillConstellationPage';

const STUDENT_USER = { id: 1, role: 'Student', name: 'Rahul Sharma' };

function renderConstellation() {
  return render(
    <Provider store={store}>
      <AuthProvider>
        <NotificationProvider>
          <SkillConstellationPage user={STUDENT_USER} />
        </NotificationProvider>
      </AuthProvider>
    </Provider>
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  api.resetToDemoData();
});

test('removes Verified status and manual toggles, displays static status pill inside Skill Card, and supports file/link uploads and deletion', async () => {
  api.resetToDemoData();
  const { container } = renderConstellation();

  // Wait for initial graph nodes to render
  const reactMatches = await screen.findAllByRole('button', { name: /React/i });
  expect(reactMatches.some((el) => el.classList.contains('constellation-node'))).toBe(true);

  // Confirm unified dark-green Hero Banner contains + Add Skill ONLY (no global Add Experience)
  const heroBanner = container.querySelector('.constellation-hero-banner');
  const minimalShell = container.querySelector('.constellation-minimal-shell');
  expect(heroBanner).toBeTruthy();
  expect(minimalShell).toBeTruthy();
  expect(heroBanner.textContent).toContain('SKILL CONSTELLATION');
  expect(heroBanner.textContent).toContain('Your skill graph');
  expect(heroBanner.contains(screen.getByRole('button', { name: /Add Skill/i }))).toBe(true);
  expect(heroBanner.textContent).not.toContain('Add Experience');
  expect(heroBanner.nextElementSibling).toBe(minimalShell);

  // Confirm Verified status & legend items are completely absent
  const legend = container.querySelector('.constellation-legend');
  expect(legend).toBeTruthy();
  expect(legend.textContent).toContain('Discovered');
  expect(legend.textContent).toContain('Developing');
  expect(legend.textContent).not.toContain('Verified');
  expect(container.querySelector('.legend-dot.verified')).toBeNull();
  expect(container.querySelector('.constellation-node.status-verified')).toBeNull();
  expect(screen.queryByRole('button', { name: /Request Verification/i })).toBeNull();

  // 1. Add a new skill via + Add Skill inline form
  fireEvent.click(screen.getByRole('button', { name: /Add Skill/i }));
  const skillInput = screen.getByLabelText(/New skill name/i);
  fireEvent.change(skillInput, { target: { value: 'Docker' } });
  fireEvent.submit(skillInput.closest('form'));

  await waitFor(() => {
    const dockerNode = screen
      .getAllByRole('button', { name: /Docker/i })
      .find((el) => el.classList.contains('constellation-node'));
    expect(dockerNode).toBeTruthy();
    expect(dockerNode.getAttribute('aria-pressed')).toBe('true');
  }, { timeout: 6000 });

  // 2. Verify static status pill is displayed (read-only span) and clickable toggles are gone
  const skillCard = container.querySelector('.constellation-experience-card');
  expect(skillCard).toBeTruthy();
  expect(within(skillCard).queryByRole('button', { name: /^Discovered$/i })).toBeNull();
  expect(within(skillCard).queryByRole('button', { name: /^Developing$/i })).toBeNull();
  const initialStatusPill = skillCard.querySelector('.skill-status-pill');
  expect(initialStatusPill).toBeTruthy();
  expect(initialStatusPill.tagName).toBe('SPAN');
  expect(initialStatusPill.classList.contains('discovered')).toBe(true);
  expect(initialStatusPill.textContent).toMatch(/discovered/i);

  const cardAddExpBtn = screen.getByRole('button', { name: /^Add Experience$/i });
  expect(skillCard.contains(cardAddExpBtn)).toBe(true);

  const fileInput = skillCard.querySelector('input[type="file"]');
  expect(fileInput).toBeTruthy();
  expect(fileInput.getAttribute('accept')).toBe('.pdf, .png, .jpg, .jpeg, .txt');

  const inputClickSpy = vi.spyOn(fileInput, 'click');
  fireEvent.click(cardAddExpBtn);
  expect(inputClickSpy).toHaveBeenCalledTimes(1);

  let updatedEvents = 0;
  const onUpdated = () => {
    updatedEvents += 1;
  };
  window.addEventListener('kairos_constellation_updated', onUpdated);

  try {
    const file = new File(['docker setup notes'], 'docker_lab_guide.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    const uploadingBtn = screen.getByRole('button', { name: /Uploading\.\.\./i });
    expect(uploadingBtn.disabled).toBe(true);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Add Experience$/i }).disabled).toBe(false);
    }, { timeout: 6000 });

    const uploadedTitle = await screen.findByText('docker_lab_guide.pdf');
    expect(uploadedTitle).toBeTruthy();
    expect(await screen.findByRole('link', { name: /View file/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Download/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Request Verification/i })).toBeNull();
    expect(screen.queryByText('Self-submitted')).toBeNull();
    expect(updatedEvents).toBeGreaterThan(0);

    // Static status pill updates automatically to Developing after uploading an experience
    await waitFor(() => {
      const updatedStatusPill = container.querySelector('.constellation-experience-card .skill-status-pill');
      expect(updatedStatusPill?.classList.contains('developing')).toBe(true);
      expect(updatedStatusPill?.textContent).toMatch(/developing/i);
    }, { timeout: 6000 });

    // 3. Delete Skill removes Docker node cleanly
    fireEvent.click(screen.getByRole('button', { name: /^Delete Skill$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Delete/i }));

    await waitFor(() => {
      const remainingDocker = screen
        .queryAllByRole('button', { name: /Docker/i })
        .find((el) => el.classList.contains('constellation-node'));
      expect(remainingDocker).toBeUndefined();
    }, { timeout: 6000 });
  } finally {
    window.removeEventListener('kairos_constellation_updated', onUpdated);
  }
}, 25000);

test('auto-syncs portfolio projects with primaryTech and allows attaching portfolio projects from SkillCard', async () => {
  api.resetToDemoData();

  await api.updateStudentPortfolio(STUDENT_USER.id, {
    bio: 'Building full-stack student apps with React and TypeScript.',
    skills: ['React', 'JavaScript'],
    resumeLabel: 'rahul.pdf',
    projects: [
      {
        title: 'Kairos Analytics Board',
        primaryTech: 'TypeScript',
        stack: 'TypeScript, React, Vite',
        description: 'Dashboard for tracking student skill progress.',
        repoUrl: 'https://github.com/example/kairos-analytics',
        liveUrl: '',
      },
    ],
  });

  renderConstellation();

  // Auto-synced TypeScript node should appear in the Constellation graph
  await waitFor(() => {
    const tsNode = screen
      .getAllByRole('button', { name: /TypeScript/i })
      .find((el) => el.classList.contains('constellation-node'));
    expect(tsNode).toBeTruthy();
  }, { timeout: 4000 });

  // Selecting TypeScript shows the auto-synced project experience
  const tsNode = screen
    .getAllByRole('button', { name: /TypeScript/i })
    .find((el) => el.classList.contains('constellation-node'));
  fireEvent.click(tsNode);

  expect(await screen.findByText('Kairos Analytics Board')).toBeTruthy();
  expect(screen.getByRole('link', { name: /View reference/i })).toBeTruthy();

  // Switch to React node and attach the fetched portfolio project via Portfolio Project picker
  const reactNode = screen
    .getAllByRole('button', { name: /React/i })
    .find((el) => el.classList.contains('constellation-node'));
  fireEvent.click(reactNode);

  fireEvent.click(screen.getByRole('button', { name: /Portfolio Project/i }));
  const addToReactBtn = await screen.findByRole('button', { name: /Add to React/i });
  fireEvent.click(addToReactBtn);

  expect(await screen.findByText('Kairos Analytics Board')).toBeTruthy();
}, 25000);
