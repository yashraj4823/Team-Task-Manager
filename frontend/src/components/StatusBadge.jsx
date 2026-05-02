import React from 'react';

const map = {
  'Todo': 'badge-todo',
  'In Progress': 'badge-inprogress',
  'Review': 'badge-review',
  'Done': 'badge-done',
};

export default function StatusBadge({ status }) {
  return <span className={`badge ${map[status] || 'badge-todo'}`}>{status}</span>;
}
