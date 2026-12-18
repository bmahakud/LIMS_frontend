import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { ToastHost, showToast } from './Toast';

describe('ToastHost', () => {
  it('shows a popup for a message and closes it on click', () => {
    render(<ToastHost />);
    act(() => showToast('Started Test Run #1.', 'success'));
    expect(screen.getByText('Started Test Run #1.')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Close'));
    expect(screen.queryByText('Started Test Run #1.')).toBeNull();
  });

  it('shows errors and ignores empty messages', () => {
    render(<ToastHost />);
    act(() => showToast('', 'error'));
    expect(screen.queryByRole('alert')).toBeNull();
    act(() => showToast('Failed to save.', 'error'));
    expect(screen.getByRole('alert').textContent).toContain('Failed to save.');
  });
});
