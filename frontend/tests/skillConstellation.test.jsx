// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { AuthProvider } from '../src/context/AuthContext';
import { NotificationProvider } from '../src/context/NotificationContext';
import { store } from '../src/store/store';
import { api } from '../src/services/api';
import SkillConstellationPage from '../src/pages/SkillConstellationPage';

const STUDENT_USER = { id: 1, role: 'Student', name: 'Rahul Sharma' };
const RECRUITER_USER = { id: 1, role: 'Recruiter', name: 'Gurpreet Singh' };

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

test('supports + new skill, Add Experience upload into that skill card, Pending/Verified flow, and Delete Skill', async () => {
  api.resetToDemoData();
  const { container } = renderConstellation();

  // Wait for initial graph nodes to render
  const reactMatches = await screen.findAllByRole('button', { name: /React/i });
  expect(reactMatches.some((el) => el.classList.contains('constellation-node'))).toBe(true);

  // Confirm unified dark-green Hero Banner and graph container structure below it
  const heroBanner = container.querySelector('.constellation-hero-banner');
  const minimalShell = container.querySelector('.constellation-minimal-shell');
  expect(heroBanner).toBeTruthy();
  expect(minimalShell).toBeTruthy();
  expect(heroBanner.textContent).toContain('SKILL CONSTELLATION');
  expect(heroBanner.textContent).toContain('Your skill graph');
  expect(heroBanner.textContent).toContain('Use + to write a new skill');
  expect(heroBanner.contains(screen.getByRole('button', { name: /Add Skill/i }))).toBe(true);
  expect(heroBanner.contains(screen.getByRole('button', { name: /^Add Experience$/i }))).toBe(true);
  expect(minimalShell.contains(container.querySelector('.constellation-graph-card'))).toBe(true);
  expect(heroBanner.nextElementSibling).toBe(minimalShell);

  // Confirm clutter UI is absent
  expect(screen.queryByText(/Explore Next/i)).toBeNull();
  expect(screen.queryByText(/Development History/i)).toBeNull();
  expect(screen.queryByPlaceholderText(/Search skills/i)).toBeNull();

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
  }, { timeout: 3000 });

  // 2. Upload an experience file directly into the newly created Docker field
  const fileInput = container.querySelector('input[type="file"]');
  expect(fileInput).toBeTruthy();
  expect(fileInput.getAttribute('accept')).toBe('.pdf, .png, .jpg, .jpeg, .txt');

  const inputClickSpy = vi.spyOn(fileInput, 'click');
  fireEvent.click(screen.getByRole('button', { name: /^Add Experience$/i }));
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

    // Experience card appears with View file / Download / Request Verification controls
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Add Experience$/i }).disabled).toBe(false);
    }, { timeout: 3000 });

    const uploadedTitle = await screen.findByText('docker_lab_guide.pdf');
    expect(uploadedTitle).toBeTruthy();
    expect(screen.getByText('Self-submitted')).toBeTruthy();
    expect(await screen.findByRole('link', { name: /View file/i })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Download/i })).toBeTruthy();
    expect(updatedEvents).toBeGreaterThan(0);

    // 3. Request Verification -> Pending review
    fireEvent.click(screen.getByRole('button', { name: /Request Verification/i }));
    await waitFor(() => {
      expect(screen.getByText('Pending review')).toBeTruthy();
    }, { timeout: 3000 });

    // 4. Recruiter verifies evidence -> skill promotes to Verified
    const storedConstellation = await api.getSkillConstellation(STUDENT_USER.id);
    const dockerSkill = storedConstellation.skills.find((s) => s.name === 'Docker');
    const evidenceItem = dockerSkill.evidence.find((e) => e.title === 'docker_lab_guide.pdf');
    await act(async () => {
      await api.reviewSkillEvidence({
        evidenceId: evidenceItem.id,
        reviewer: RECRUITER_USER,
        decision: 'Verified',
        note: 'Verified Docker setup evidence.',
      });
      window.dispatchEvent(new Event('kairos_constellation_updated'));
    });

    await waitFor(() => {
      expect(screen.getByText('Verified ✓')).toBeTruthy();
    }, { timeout: 3000 });

    // 5. Delete Skill via inline confirmation removes Docker node cleanly
    fireEvent.click(screen.getByRole('button', { name: /^Delete Skill$/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Delete/i }));

    await waitFor(() => {
      const remainingDocker = screen
        .queryAllByRole('button', { name: /Docker/i })
        .find((el) => el.classList.contains('constellation-node'));
      expect(remainingDocker).toBeUndefined();
    }, { timeout: 3000 });
  } finally {
    window.removeEventListener('kairos_constellation_updated', onUpdated);
  }
}, 15000);
