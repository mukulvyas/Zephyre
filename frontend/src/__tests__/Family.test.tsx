import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Family } from '../pages/Family';
import { SEEDED_DEMO_PROFILE } from '../lib/storage';

describe('Family Screen Component', () => {
  it('renders Household Clean Score and family members', () => {
    const onReset = vi.fn();
    render(
      <BrowserRouter>
        <Family profile={SEEDED_DEMO_PROFILE} onResetData={onReset} />
      </BrowserRouter>
    );

    expect(screen.getByText(/My Family/i)).toBeInTheDocument();
    expect(screen.getByText(/Household Clean Score/i)).toBeInTheDocument();
    expect(screen.getByText(/Room Air Estimates/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add Family Member/i })).toBeInTheDocument();
  });

  it('opens modal and allows adding a new family member', () => {
    const onReset = vi.fn();
    const onUpdate = vi.fn();

    render(
      <BrowserRouter>
        <Family profile={SEEDED_DEMO_PROFILE} onUpdateProfile={onUpdate} onResetData={onReset} />
      </BrowserRouter>
    );

    const addBtn = screen.getByRole('button', { name: /Add Family Member/i });
    fireEvent.click(addBtn);

    // Modal is open
    expect(screen.getByPlaceholderText(/e\.g\. Priya or Rohan/i)).toBeInTheDocument();

    // Fill in name
    const nameInput = screen.getByPlaceholderText(/e\.g\. Priya or Rohan/i);
    fireEvent.change(nameInput, { target: { value: 'Rohan' } });

    // Submit form
    const saveBtn = screen.getByRole('button', { name: /Save Member/i });
    fireEvent.click(saveBtn);

    expect(onUpdate).toHaveBeenCalledTimes(1);
    const updatedCall = onUpdate.mock.calls[0][0];
    expect(updatedCall.members.some((m: any) => m.name === 'Rohan')).toBe(true);
  });
});
