import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { formatDistanceToNow } from 'date-fns';
import ProjectModal from '../components/ProjectModal';

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchProjects = () => {
    api.get('/projects')
      .then((res) => setProjects(res.data.projects))
      .catch(() => toast.error('Failed to load projects'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchProjects(); }, []);

  const handleCreated = (project) => {
    setProjects((prev) => [project, ...prev]);
    setShowModal(false);
    toast.success('Project created!');
  };

  if (loading) return <div className="spinner" />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Projects</h1>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          + New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state">
          <div className="icon">📁</div>
          <p>No projects yet. Create your first project!</p>
        </div>
      ) : (
        <div className="grid-2">
          {projects.map((project) => (
            <Link
              key={project._id}
              to={`/projects/${project._id}`}
              style={{ textDecoration: 'none' }}
            >
              <div className="card project-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600 }}>{project.name}</h3>
                  <span className={`badge ${
                    project.status === 'Active' ? 'badge-done' :
                    project.status === 'Completed' ? 'badge-review' : 'badge-member'
                  }`}>
                    {project.status}
                  </span>
                </div>
                {project.description && (
                  <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12, lineHeight: 1.5 }}>
                    {project.description.length > 100
                      ? project.description.slice(0, 100) + '…'
                      : project.description}
                  </p>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                  <div style={{ display: 'flex', gap: -6 }}>
                    {project.members.slice(0, 4).map((m, i) => (
                      <div
                        key={m.user._id}
                        title={m.user.name}
                        style={{
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: `hsl(${(m.user.name.charCodeAt(0) * 37) % 360}, 60%, 45%)`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 11,
                          fontWeight: 700,
                          border: '2px solid var(--bg-card)',
                          marginLeft: i > 0 ? -8 : 0,
                          zIndex: 4 - i,
                          position: 'relative',
                        }}
                      >
                        {m.user.name[0].toUpperCase()}
                      </div>
                    ))}
                    {project.members.length > 4 && (
                      <div style={{
                        width: 28, height: 28, borderRadius: '50%',
                        background: 'var(--border)', display: 'flex',
                        alignItems: 'center', justifyContent: 'center',
                        fontSize: 10, marginLeft: -8, border: '2px solid var(--bg-card)',
                      }}>
                        +{project.members.length - 4}
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {showModal && (
        <ProjectModal
          onClose={() => setShowModal(false)}
          onSaved={handleCreated}
        />
      )}
    </div>
  );
}
