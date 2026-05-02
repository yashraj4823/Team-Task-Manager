import React, { useState } from 'react';
import api from '../api/axios';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function MembersPanel({ project, role, onClose, onUpdated }) {
  const { user } = useAuth();
  const isAdmin = role === 'Admin';
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState(null);

  const handleSearch = async (e) => {
    const q = e.target.value;
    setSearch(q);
    if (q.length < 2) { setSearchResults([]); return; }
    setSearching(true);
    try {
      const res = await api.get(`/users/search?q=${encodeURIComponent(q)}`);
      // Filter out existing members
      const memberIds = project.members.map((m) => m.user._id);
      setSearchResults(res.data.users.filter((u) => !memberIds.includes(u._id)));
    } catch {
      // ignore
    } finally {
      setSearching(false);
    }
  };

  const handleAdd = async (userId) => {
    setAddingId(userId);
    try {
      const res = await api.post(`/projects/${project._id}/members`, { userId });
      onUpdated(res.data.project);
      setSearchResults((prev) => prev.filter((u) => u._id !== userId));
      toast.success('Member added');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add member');
    } finally {
      setAddingId(null);
    }
  };

  const handleRemove = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    try {
      const res = await api.delete(`/projects/${project._id}/members/${userId}`);
      onUpdated(res.data.project);
      toast.success('Member removed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove member');
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      const res = await api.put(`/projects/${project._id}/members/${userId}`, { role: newRole });
      onUpdated(res.data.project);
      toast.success('Role updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role');
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">👥 Team Members</h2>
          <button className="close-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {/* Add member search */}
        {isAdmin && (
          <div style={{ marginBottom: 20 }}>
            <div className="form-group" style={{ marginBottom: 8 }}>
              <label>Add Member</label>
              <input
                className="form-control"
                placeholder="Search by name or email…"
                value={search}
                onChange={handleSearch}
              />
            </div>
            {searching && <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Searching…</p>}
            {searchResults.length > 0 && (
              <div style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius)',
                overflow: 'hidden',
              }}>
                {searchResults.map((u) => (
                  <div
                    key={u._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 500 }}>{u.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{u.email}</div>
                    </div>
                    <button
                      className="btn btn-primary"
                      style={{ padding: '4px 12px', fontSize: 12 }}
                      onClick={() => handleAdd(u._id)}
                      disabled={addingId === u._id}
                    >
                      {addingId === u._id ? '…' : 'Add'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Members list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {project.members.map((m) => {
            const isOwner = project.owner?._id === m.user._id || project.owner === m.user._id;
            const isSelf = m.user._id === user._id;
            return (
              <div
                key={m.user._id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  background: 'var(--bg)',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{
                  width: 36, height: 36, borderRadius: '50%',
                  background: `hsl(${(m.user.name.charCodeAt(0) * 37) % 360}, 60%, 45%)`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 700, fontSize: 14, flexShrink: 0,
                }}>
                  {m.user.name[0].toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>
                    {m.user.name} {isSelf && <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>(you)</span>}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.user.email}</div>
                </div>
                {isAdmin && !isOwner ? (
                  <select
                    className="form-control"
                    style={{ width: 'auto', fontSize: 12, padding: '4px 8px' }}
                    value={m.role}
                    onChange={(e) => handleRoleChange(m.user._id, e.target.value)}
                  >
                    <option value="Admin">Admin</option>
                    <option value="Member">Member</option>
                  </select>
                ) : (
                  <span className={`badge ${m.role === 'Admin' ? 'badge-admin' : 'badge-member'}`}>
                    {m.role}
                  </span>
                )}
                {isAdmin && !isOwner && !isSelf && (
                  <button
                    className="btn btn-ghost"
                    style={{ padding: '4px 8px', fontSize: 12, color: 'var(--danger)' }}
                    onClick={() => handleRemove(m.user._id)}
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
