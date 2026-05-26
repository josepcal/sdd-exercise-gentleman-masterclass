import React from 'react';
import { Task } from '../types';
import { FaPause } from 'react-icons/fa';
import './TaskCard.css';

interface TaskCardProps {
  task: Task;
}

const TaskCard: React.FC<TaskCardProps> = ({ task }) => {
  const getCardClass = () => {
    if (task.state === 'on-hold') return 'task-card on-hold';
    return 'task-card';
  };

  return (
    <div className={getCardClass()}>
      {task.state === 'on-hold' && <FaPause className="pause-icon" />}
      <h3>{task.name}</h3>
      {/* Other task details */}
    </div>
  );
};

export default TaskCard;