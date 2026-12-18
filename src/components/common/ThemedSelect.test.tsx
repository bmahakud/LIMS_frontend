import { describe, it, expect, vi } from 'vitest';
import React, { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemedNativeSelect, ThemedSelect } from './ThemedSelect';

function NativeHarness({ onSubmit }: { onSubmit: (v: string) => void }) {
  const [value, setValue] = useState('');
  const labs = [
    { id: 'L1', name: 'Physical Testing Lab' },
    { id: 'L2', name: 'Chemical & XRF Lab' },
  ];
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
    >
      <ThemedNativeSelect value={value} onChange={(e) => setValue(e.target.value)} required className="w-full h-11">
        {labs.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
        <option value="L3" disabled>
          Closed Lab
        </option>
      </ThemedNativeSelect>
      <button type="submit">Save</button>
    </form>
  );
}

describe('ThemedNativeSelect (drop-in for <select>)', () => {
  it('shows the options and passes the chosen value through e.target.value', () => {
    const onSubmit = vi.fn();
    render(<NativeHarness onSubmit={onSubmit} />);

    fireEvent.click(screen.getByRole('button', { name: /select/i }));
    expect(screen.getAllByRole('option')).toHaveLength(3);
    fireEvent.click(screen.getByRole('option', { name: 'Chemical & XRF Lab' }));

    // The field now shows the choice and the list is closed.
    expect(screen.getByRole('button', { name: /Chemical & XRF Lab/ })).toBeInTheDocument();
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledWith('L2');
  });

  it('does not allow choosing a disabled option', () => {
    render(<NativeHarness onSubmit={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: /select/i }));
    const closed = screen.getByRole('option', { name: 'Closed Lab' });
    expect(closed).toBeDisabled();
  });

  it('blocks form submit while a required value is empty (like a native select)', () => {
    const onSubmit = vi.fn();
    const { container } = render(<NativeHarness onSubmit={onSubmit} />);
    const form = container.querySelector('form') as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
  });

  it('takes the option text as its value when <option> has no value (as a native select does)', () => {
    const onChange = vi.fn();
    render(
      <ThemedNativeSelect value="Dense Bricks" onChange={onChange}>
        <option>Dense Bricks</option>
        <option>Castables</option>
      </ThemedNativeSelect>
    );
    fireEvent.click(screen.getByRole('button', { name: /Dense Bricks/ }));
    fireEvent.click(screen.getByRole('option', { name: 'Castables' }));
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ target: { value: 'Castables' } }));
  });

  it('closes on Escape', () => {
    render(<NativeHarness onSubmit={() => undefined} />);
    fireEvent.click(screen.getByRole('button', { name: /select/i }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

describe('ThemedSelect (options prop)', () => {
  it('shows the empty text and is disabled when there are no options', () => {
    render(<ThemedSelect value="" onChange={() => undefined} options={[]} emptyText="No samples with cut specimens available" />);
    const field = screen.getByRole('button', { name: /No samples with cut specimens available/ });
    expect(field).toBeDisabled();
  });
});
