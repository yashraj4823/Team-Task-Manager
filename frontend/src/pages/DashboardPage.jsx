import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { formatDistanceToNow, isPast } from 'date-fns';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/tasks/dashboard')
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="spinner" />;

  const { stats, myTasks, overdueTasks } = data || {};

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            Welcome back, {user?.name} 👋
          </p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid-2" style={{ marginBottom: 28 }}>
        <div className="stat-card">
          <span className="stat-value" style={{ color: 'var(--primary)' }}>{stats?.totalProjects ?? 0}</span>
          <span className="stat-label">📁 Projects</span>
        </div>
        <div className="stat-card">
          <span className="stat-value" style={{ color: 'var(--info)' }}>{stats?.myTasksCount ?? 0}</span>
          <span className="stat-label">✅ My Tasks</span>
        </div>
        <div className="stat-card">
          <span className="stat-value" style={{ color: 'var(--danger)' }}>{stats?.overdueCount ?? 0}</span>
          <span className="stat-label">⚠️ Overdue</span>
        </div>
        <div className="stat-card">
          <span className="stat-value" style={{ color: 'var(--success)' }}>{stats?.byStatus?.done ?? 0}</span>
          <span className="stat-label">🎉 Completed Tasks</span>
        </div>
      </div>

      {/* Status breakdown */}
      <div className="card" style={{ marginBottom: 28 }}>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Task Status Overview</h2>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          {[
            { label: 'Todo', value: stats?.byStatus?.todo, color: '#60a5fa' },
            { label: 'In Progress', value: stats?.byStatus?.inProgress, color: '#fbbf24' },
            { label: 'Review', value: stats?.byStatus?.review, color: '#a78bfa' },
            { label: 'Done', value: stats?.byStatus?.done, color: '#4ade80' },
          ].map((s) => (
            <div key={s.label} style={{ flex: '1 1 100px', textAlign: 'center' }}>
              <div style={{ fontSize: 28, fontWeight: 700, color: s.color }}>{s.value ?? 0}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
        {/* My Tasks */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 600 }}>My Tasks</h2>
            <Link to="/my-tasks" style={{ fontSize: 13, color: 'var(--primary)' }}>View all →</Link>
          </div>
          {myTasks?.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No tasks assigned to you.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {myTasks?.slice(0, 5).map((task) => (
                <Link
                  key={task._id}
                  to={`/tasks/${task._id}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    padding: '10px 12px',
                    background: 'var(--bg)',
                    borderRadius: 'var(--radius)',
                    border: '1px solid var(--border)',
                    transition: 'border-color 0.15s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 14, fontWeight: 500 }}>{task.title}</span>
                    <StatusBadge status={task.status} />
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      📁 {task.project?.name}
                    </span>
                    {task.dueDate && (
                      <span style={{
                        fontSize: 12,
                        color: isPast(new Date(task.dueDate)) && task.status !== 'Done'
                          ? 'var(--danger)' : 'var(--text-muted)',
                      }}>
                        📅 {formatDistanceToNow(new Date(task.dueDate), { addSuffix: true })}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Overdue Tasks */}
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>
            ⚠️ Overdue Tasks
          </h2>
          {overdueTasks?.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No overdue tasks. Great job! 🎉</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {overdueTasks?.map((task) => (
                <Link
                  key={task._id}
                  to={`/tasks/${task._id}`}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    padding: '10px 12px',
                    background: 'rgba(239,68,68,0.08)',
                    borderRadius: 'var(--radius)',
                    border: '1px solid rgba(239,68,68,0.3)',
                  }}
                >
                  <span style={{ fontSize: 14, fontWeight: 500 }}>{task.title}</span>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      📁 {task.project?.name}
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--danger)' }}>
                      📅 {formatDistanceToNow(new Date(task.dueDate), { addSuffix: true })}
                    </span>
                    <PriorityBadge priority={task.priority} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
