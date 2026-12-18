import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { NextStepHost, showNextStep } from './Toast';

describe('NextStepHost', () => {
  it('shows what was done and goes to the next step', () => {
    render(
      <MemoryRouter initialEntries={['/a']}>
        <Routes>
          <Route path="/a" element={<div>Page A</div>} />
          <Route path="/b" element={<div>Page B</div>} />
        </Routes>
        <NextStepHost />
      </MemoryRouter>
    );
    act(() => showNextStep({ title: 'Specimens prepared', message: '2 cut.', next: 'Auto-route them.', nextLabel: 'Go to B', nextPath: '/b' }));
    expect(screen.getByText('Specimens prepared')).toBeTruthy();
    expect(screen.getByText('Auto-route them.')).toBeTruthy();
    fireEvent.click(screen.getByText('Go to B'));
    expect(screen.getByText('Page B')).toBeTruthy();
    expect(screen.queryByText('Specimens prepared')).toBeNull();
  });

  it('"Stay here" closes without leaving the page', () => {
    render(
      <MemoryRouter initialEntries={['/a']}>
        <Routes><Route path="/a" element={<div>Page A</div>} /></Routes>
        <NextStepHost />
      </MemoryRouter>
    );
    act(() => showNextStep({ title: 'Done', message: 'x', nextLabel: 'Go', nextPath: '/b' }));
    fireEvent.click(screen.getByText('Stay here'));
    expect(screen.queryByText('Done')).toBeNull();
    expect(screen.getByText('Page A')).toBeTruthy();
  });
});
