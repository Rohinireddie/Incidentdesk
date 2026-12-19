import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Pagination from '../components/Pagination.jsx';
import IncidentForm from '../components/IncidentForm.jsx';

describe('Pagination', () => {
  it('renders nothing for a single page', () => {
    const { container } = render(<Pagination page={1} totalPages={1} onChange={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('disables Previous on page 1 and calls onChange for Next', () => {
    const onChange = vi.fn();
    render(<Pagination page={1} totalPages={3} onChange={onChange} />);
    expect(screen.getByText('Previous')).toBeDisabled();
    fireEvent.click(screen.getByText('Next'));
    expect(onChange).toHaveBeenCalledWith(2);
  });
});

describe('IncidentForm', () => {
  it('shows validation errors and does not submit invalid data', () => {
    const onSubmit = vi.fn();
    render(<IncidentForm users={[]} submitLabel="Create" onSubmit={onSubmit} />);
    fireEvent.click(screen.getByText('Create'));
    expect(screen.getByText(/at least 3 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/service is required/i)).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed-valid data', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<IncidentForm users={[]} submitLabel="Create" onSubmit={onSubmit} />);
    fireEvent.change(screen.getByPlaceholderText(/checkout api/i), { target: { value: 'Disk full' } });
    fireEvent.change(screen.getByPlaceholderText(/checkout-api/i), { target: { value: 'db' } });
    fireEvent.click(screen.getByText('Create'));
    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ title: 'Disk full', service: 'db', severity: 'medium', assignee: null });
  });
});
