import React from 'react';
import { render, screen } from '@testing-library/react';
import TaskCard from './TaskCard';
import { Task } from '../types';
import TaskFilter from './TaskFilter';

// UI Tests for TaskCard

describe('TaskCard Component', () => {
  it('renders task with on-hold state correctly', () => {
    const task: Task = { name: 'Test Task', state: 'on-hold' };
    render(<TaskCard task={task} />);

    const taskCard = screen.getByText('Test Task').closest('div');
    expect(taskCard).toHaveClass('on-hold');
    expect(screen.getByRole('img')).toBeInTheDocument(); // assuming pause icon is an image
  });
});

// UI Tests for TaskFilter

describe('TaskFilter Component', () => {
  it('filters tasks by on-hold state', () => {
    const mockOnFilterChange = jest.fn();
    render(<TaskFilter onFilterChange={mockOnFilterChange} />);

    const filterSelect = screen.getByRole('combobox');
    expect(filterSelect).toBeInTheDocument();

    filterSelect.value = 'on-hold';
    filterSelect.dispatchEvent(new Event('change', { bubbles: true }));

    expect(mockOnFilterChange).toHaveBeenCalledWith('on-hold');
  });
});
