import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import PriorityBadge from '../components/PriorityBadge';
import TaskModal from '../components/TaskModal';
import { format, isPast } from 'date-fns';

export default function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [task, setTask] = useState(null);
  const [project, setProject] = useState(null);
  const [role, setRole] = useState('Member');
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);

  useEffect(() => {
    api.get(`/tasks/${id}`)
      .then(async (res) => {
        setTask(res.data.task);
        // Fetch project for member list
        const projRes = await api.get(`/projects/${res.data.task.project._id}`);
        setProject(projRes.data.project);
        setRole(projRes.data.role);
      })
      .catch(() => {
        toast.error('Task not found');
        navigate(-1);
      })
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      toast.success('Task deleted');
      navigate(`/projects/${task.project._id}`);
    } catch {
      toast.error('Failed to delete task');
    }
  };

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await api.put(`/tasks/${id}`, { status: newStatus });
      setTask(res.data.task);
      toast.success('Status updated');
    } catch {
      toast.error('Failed to update status');
    }
  };

  if (loading) return <div className="spinner" />;
  if (!task) return null;

  const isAdmin = role === 'Admin';
  const isAssignee = task.assignedTo?._id === user._id;
  const isCreator = task.createdBy?._id === user._id;
  const canEdit = isAdmin || isAssignee || isCreator;
  const overdue = task.dueDate && isPast(new Date(task.dueDate)) && task.status !== 'Done';

  return (
    <div style={{ maxWidth: 720, margin: '0 auto' }}>
      {/* Breadcrumb */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 20, fontSize: 13, color: 'var(--text-muted)' }}>
        <Link to="/projects">Projects</Link>
        <span>›</span>
        <Link to={`/projects/${task.project._id}`}>{task.project.name}</Link>
        <span>›</span>
        <span style={{ color: 'var(--text)' }}>Task</span>
      </div>

      <div className="card">
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, gap: 12 }}>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 10 }}>{task.title}</h1>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
              {overdue && <span className="badge badge-overdue">Overdue</span>}
            </div>
          </div>
          {canEdit && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-ghost" onClick={() => setShowEdit(true)}>✏️ Edit</button>
              {(isAdmin || isCreator) && (
                <button className="btn btn-danger" onClick={handleDelete}>🗑 Delete</button>
              )}
            </div>
          )}
        </div>

        {/* Description */}
        {task.description && (
          <div style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Description
            </h3>
            <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--text)' }}>{task.description}</p>
          </div>
        )}

        {/* Details grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16, marginBottom: 20 }}>
          <DetailItem label="Status">
            <select
              className="form-control"
              style={{ fontSize: 13, padding: '6px 10px' }}
              value={task.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              disabled={!canEdit}
            >
              {['Todo', 'In Progress', 'Review', 'Done'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </DetailItem>

          <DetailItem label="Priority">
            <PriorityBadge priority={task.priority} />
          </DetailItem>

          <DetailItem label="Assigned To">
            {task.assignedTo ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{
                  width: 28, height: 28, borderRadius: '50%',
                  background: `hsl(${(task.assignedTo.name.charCodeAt(0) * 37) % 360}, 60%, 45%)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, fontWeight: 700,
                }}>
                  {task.assignedTo.name[0].toUpperCase()}
                </div>
                <span style={{ fontSize: 14 }}>{task.assignedTo.name}</span>
              </div>
            ) : (
              <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>Unassigned</span>
            )}
          </DetailItem>

          <DetailItem label="Created By">
            <span style={{ fontSize: 14 }}>{task.createdBy?.name}</span>
          </DetailItem>

          <DetailItem label="Due Date">
            {task.dueDate ? (
              <span style={{ fontSize: 14, color: overdue ? 'var(--danger)' : 'var(--text)' }}>
                {format(new Date(task.dueDate), 'MMM d, yyyy')}
              </span>
            ) : (
              <span style={{ color: 'var(--text-muted)', fontSize: 14 }}>No due date</span>
            )}
          </DetailItem>

          <DetailItem label="Created">
            <span style={{ fontSize: 14 }}>{format(new Date(task.createdAt), 'MMM d, yyyy')}</span>
          </DetailItem>
        </div>

        {/* Tags */}
        {task.tags?.length > 0 && (
          <div>
            <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Tags
            </h3>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {task.tags.map((tag) => (
                <span key={tag} className="tag">{tag}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {showEdit && project && (
        <TaskModal
          task={task}
          projectId={task.project._id}
          members={project.members}
          onClose={() => setShowEdit(false)}
          onSaved={(updated) => {
            setTask(updated);
            setShowEdit(false);
            toast.success('Task updated!');
          }}
        />
      )}
    </div>
  );
}

function DetailItem({ label, children }) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>
        {label}
      </div>
      {children}
    </div>
  );
}
