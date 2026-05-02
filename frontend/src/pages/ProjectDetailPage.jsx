import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import TaskModal from '../components/TaskModal';
import ProjectModal from '../components/ProjectModal';
import MembersPanel from '../components/MembersPanel';
import { formatDistanceToNow, isPast, format } from 'date-fns';

const STATUSES = ['Todo', 'In Progress', 'Review', 'Done'];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [role, setRole] = useState('Member');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('board');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');

  const fetchAll = useCallback(async () => {
    try {
      const [projRes, tasksRes, statsRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/tasks/project/${id}`),
        api.get(`/projects/${id}/stats`),
      ]);
      setProject(projRes.data.project);
      setRole(projRes.data.role);
      setTasks(tasksRes.data.tasks);
      setStats(statsRes.data.stats);
    } catch (err) {
      toast.error('Failed to load project');
      navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const filteredTasks = tasks.filter((t) => {
    if (filterStatus && t.status !== filterStatus) return false;
    if (filterPriority && t.priority !== filterPriority) return false;
    return true;
  });

  const handleDeleteProject = async () => {
    if (!window.confirm('Delete this project and all its tasks? This cannot be undone.')) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success('Project deleted');
      navigate('/projects');
    } catch {
      toast.error('Failed to delete project');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      toast.success('Task deleted');
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      const res = await api.put(`/tasks/${taskId}`, { status: newStatus });
      setTasks((prev) => prev.map((t) => t._id === taskId ? res.data.task : t));
    } catch {
      toast.error('Failed to update status');
    }
  };

  if (loading) return <div className="spinner" />;
  if (!project) return null;

  const isAdmin = role === 'Admin';

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
            <button
              onClick={() => navigate('/projects')}
              style={{ background: 'none', color: 'var(--text-muted)', fontSize: 13 }}
            >
              ← Projects
            </button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h1 className="page-title">{project.name}</h1>
            <span className={`badge ${
              project.status === 'Active' ? 'badge-done' :
              project.status === 'Completed' ? 'badge-review' : 'badge-member'
            }`}>{project.status}</span>
            <span className={`badge ${isAdmin ? 'badge-admin' : 'badge-member'}`}>{role}</span>
          </div>
          {project.description && (
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 4 }}>
              {project.description}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-ghost" onClick={() => setShowMembers(true)}>
            👥 Members ({project.members.length})
          </button>
          {isAdmin && (
            <>
              <button className="btn btn-ghost" onClick={() => setShowEditModal(true)}>✏️ Edit</button>
              <button className="btn btn-danger" onClick={handleDeleteProject}>🗑 Delete</button>
            </>
          )}
          <button className="btn btn-primary" onClick={() => setShowTaskModal(true)}>
            + Add Task
          </button>
        </div>
      </div>

      {/* Stats bar */}
      {stats && (
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          {[
            { label: 'Total', value: stats.total, color: 'var(--text)' },
            { label: 'Todo', value: stats.todo, color: '#60a5fa' },
            { label: 'In Progress', value: stats.inProgress, color: '#fbbf24' },
            { label: 'Review', value: stats.review, color: '#a78bfa' },
            { label: 'Done', value: stats.done, color: '#4ade80' },
            { label: 'Overdue', value: stats.overdue, color: '#f87171' },
          ].map((s) => (
            <div key={s.label} className="card" style={{ padding: '12px 16px', flex: '1 1 80px', textAlign: 'center' }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
        {['board', 'list'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              background: 'none',
              color: activeTab === tab ? 'var(--primary)' : 'var(--text-muted)',
              borderBottom: activeTab === tab ? '2px solid var(--primary)' : '2px solid transparent',
              padding: '8px 16px',
              fontSize: 14,
              fontWeight: 500,
              textTransform: 'capitalize',
              marginBottom: -1,
            }}
          >
            {tab === 'board' ? '📋 Board' : '📄 List'}
          </button>
        ))}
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
          <button
            className="btn btn-ghost"
            onClick={() => { setFilterStatus(''); setFilterPriority(''); }}
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Board View */}
      {activeTab === 'board' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
          {STATUSES.map((status) => {
            const colTasks = filteredTasks.filter((t) => t.status === status);
            return (
              <div key={status}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <StatusBadge status={status} />
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{colTasks.length}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {colTasks.map((task) => (
                    <TaskCard
                      key={task._id}
                      task={task}
                      isAdmin={isAdmin}
                      userId={user._id}
                      onDelete={handleDeleteTask}
                      onStatusChange={handleStatusChange}
                      projectId={id}
                    />
                  ))}
                  {colTasks.length === 0 && (
                    <div style={{
                      padding: '20px 12px',
                      textAlign: 'center',
                      color: 'var(--text-muted)',
                      fontSize: 13,
                      border: '1px dashed var(--border)',
                      borderRadius: 'var(--radius)',
                    }}>
                      No tasks
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {activeTab === 'list' && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {filteredTasks.length === 0 ? (
            <div className="empty-state">
              <div className="icon">📋</div>
              <p>No tasks found.</p>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Task', 'Status', 'Priority', 'Assignee', 'Due Date', ''].map((h) => (
                    <th key={h} style={{
                      padding: '12px 16px',
                      textAlign: 'left',
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                    }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => {
                  const overdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'Done';
                  return (
                    <tr
                      key={task._id}
                      style={{ borderBottom: '1px solid var(--border)', transition: 'background 0.1s' }}
                      onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-hover)'}
                      onMouseLeave={(e) => e.currentTarget.style.background = ''}
                    >
                      <td style={{ padding: '12px 16px' }}>
                        <a href={`/tasks/${task._id}`} style={{ fontWeight: 500, fontSize: 14 }}>
                          {task.title}
                        </a>
                        {task.description && (
                          <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                            {task.description.slice(0, 60)}{task.description.length > 60 ? '…' : ''}
                          </p>
                        )}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <select
                          className="form-control"
                          style={{ width: 'auto', fontSize: 12, padding: '4px 8px' }}
                          value={task.status}
                          onChange={(e) => handleStatusChange(task._id, e.target.value)}
                        >
                          {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td style={{ padding: '12px 16px' }}><PriorityBadge priority={task.priority} /></td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)' }}>
                        {task.assignedTo?.name || '—'}
                      </td>
                      <td style={{ padding: '12px 16px', fontSize: 13, color: overdue ? 'var(--danger)' : 'var(--text-muted)' }}>
                        {task.dueDate ? format(new Date(task.dueDate), 'MMM d, yyyy') : '—'}
                        {overdue && <span className="badge badge-overdue" style={{ marginLeft: 6 }}>Overdue</span>}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {(isAdmin || task.createdBy?._id === user._id) && (
                          <button
                            className="btn btn-ghost"
                            style={{ padding: '4px 8px', fontSize: 12 }}
                            onClick={() => handleDeleteTask(task._id)}
                          >
                            🗑
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Modals */}
      {showTaskModal && (
        <TaskModal
          projectId={id}
          members={project.members}
          onClose={() => setShowTaskModal(false)}
          onSaved={(task) => {
            setTasks((prev) => [task, ...prev]);
            setShowTaskModal(false);
            toast.success('Task created!');
          }}
        />
      )}

      {showEditModal && (
        <ProjectModal
          project={project}
          onClose={() => setShowEditModal(false)}
          onSaved={(updated) => {
            setProject(updated);
            setShowEditModal(false);
            toast.success('Project updated!');
          }}
        />
      )}

      {showMembers && (
        <MembersPanel
          project={project}
          role={role}
          onClose={() => setShowMembers(false)}
          onUpdated={(updated) => setProject(updated)}
        />
      )}
    </div>
  );
}

function TaskCard({ task, isAdmin, userId, onDelete, onStatusChange, projectId }) {
  const overdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'Done';

  return (
    <div
      className="card"
      style={{
        padding: '12px',
        cursor: 'pointer',
        border: overdue ? '1px solid rgba(239,68,68,0.4)' : '1px solid var(--border)',
        transition: 'border-color 0.15s, transform 0.1s',
      }}
      onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
      onMouseLeave={(e) => e.currentTarget.style.transform = ''}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <a
          href={`/tasks/${task._id}`}
          style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.4, flex: 1 }}
          onClick={(e) => e.stopPropagation()}
        >
          {task.title}
        </a>
        {(isAdmin || task.createdBy?._id === userId) && (
          <button
            style={{ background: 'none', color: 'var(--text-muted)', fontSize: 14, marginLeft: 4 }}
            onClick={(e) => { e.stopPropagation(); onDelete(task._id); }}
            aria-label="Delete task"
          >
            ✕
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
        <PriorityBadge priority={task.priority} />
        {overdue && <span className="badge badge-overdue">Overdue</span>}
      </div>

      {task.assignedTo && (
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>
          👤 {task.assignedTo.name}
        </div>
      )}

      {task.dueDate && (
        <div style={{ fontSize: 12, color: overdue ? 'var(--danger)' : 'var(--text-muted)' }}>
          📅 {formatDistanceToNow(new Date(task.dueDate), { addSuffix: true })}
        </div>
      )}

      <div style={{ marginTop: 8 }}>
        <select
          className="form-control"
          style={{ fontSize: 11, padding: '3px 6px', width: '100%' }}
          value={task.status}
          onChange={(e) => { e.stopPropagation(); onStatusChange(task._id, e.target.value); }}
          onClick={(e) => e.stopPropagation()}
        >
          {['Todo', 'In Progress', 'Review', 'Done'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
