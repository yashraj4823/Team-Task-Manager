import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import { format, isPast } from 'date-fns';

const STATUSES = ['Todo', 'In Progress', 'Review', 'Done'];

export default function MyTasksPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  useEffect(() => {
    api.get('/tasks/my')
      .then((res) => setTasks(res.data.tasks))
      .catch(() => toast.error('Failed to load tasks'))
      .finally(() => setLoading(false));
  }, []);

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await api.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks((prev) => prev.map((t) => t._id === taskId ? res.data.task : t));
    } catch {
      toast.error('Failed to update status');
    }
  };

  const filtered = tasks.filter((t) => {
    if (filterStatus && t.status !== filterStatus) return false;
    if (filterPriority && t.priority !== filterPriority) return false;
    return true;
  });

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Tasks</h1>
        <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>
          {tasks.length} task{tasks.length !== 1 ? 's' : ''} assigned to you
        </span>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <select
          className="form-control"
          style={{ width: 'auto' }}
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select
          className="form-control"
          style={{ width: 'auto' }}
          value={filterPriority}
          onChange={(e) => setFilterPriority(e.target.value)}
        >
          <option value="">All Priorities</option>
          {['Low', 'Medium', 'High'].map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        {(filterStatus || filterPriority) && (
          <button className="btn btn-ghost" onClick={() => { setFilterStatus(''); setFilterPriority(''); }}>
            Clear
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <div className="icon">✅</div>
          <p>{tasks.length === 0 ? 'No tasks assigned to you yet.' : 'No tasks match the current filters.'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((task) => {
            const overdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'Done';
            return (
              <div
                key={task._id}
                className="card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  padding: '14px 18px',
                  border: overdue ? '1px solid rgba(239,68,68,0.4)' : '1px solid var(--border)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: 200 }}>
                  <Link
                    to={`/tasks/${task._id}`}
                    style={{ fontSize: 15, fontWeight: 500, display: 'block', marginBottom: 4 }}
                  >
                    {task.title}
                  </Link>
                  <Link
                    to={`/projects/${task.project?._id}`}
                    style={{ fontSize: 12, color: 'var(--primary)' }}
                  >
                    📁 {task.project?.name}
                  </Link>
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <PriorityBadge priority={task.priority} />
                  {overdue && <span className="badge badge-overdue">Overdue</span>}
                  {task.dueDate && (
                    <span style={{ fontSize: 12, color: overdue ? 'var(--danger)' : 'var(--text-muted)' }}>
                      📅 {format(new Date(task.dueDate), 'MMM d, yyyy')}
                    </span>
                  )}
                </div>

                <select
                  className="form-control"
                  style={{ width: 'auto', fontSize: 13 }}
                  value={task.status}
                  onChange={(e) => handleStatusChange(task._id, e.target.value)}
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
