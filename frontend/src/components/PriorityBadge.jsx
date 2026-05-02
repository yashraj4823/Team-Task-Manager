import React from 'react';

const map = {
  Low: 'badge-low',
  Medium: 'badge-medium',
  High: 'badge-high',
};

export default function PriorityBadge({ priority }) {
  return <span className={`badge ${map[priority] || 'badge-medium'}`}>{priority}</span>;
}
