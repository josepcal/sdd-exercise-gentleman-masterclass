import React from 'react';
import { TaskState } from '../types';

interface TaskFilterProps {
  onFilterChange: (state: TaskState) => void;
}

const TaskFilter: React.FC<TaskFilterProps> = ({ onFilterChange }) => {
  return (
    <div className="task-filter">
      <select onChange={(e) => onFilterChange(e.target.value as TaskState)}>
        <option value="all">All Tasks</option>
        <option value="on-hold">On Hold</option>
        <option value="completed">Completed</option>
        {/* Other states */}
      </select>
    </div>
  );
};

export default TaskFilter;