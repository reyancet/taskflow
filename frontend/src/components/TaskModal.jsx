import { useState } from 'react';
import {
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
  toDateInputValue,
} from '../utils/formatters.js';

export default function TaskModal({
  task,
  projects,
  defaultProjectId,
  onClose,
  onSave,
}) {
  const isEditing = Boolean(task);
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [projectId, setProjectId] = useState(
    task?.projectId || defaultProjectId || projects[0]?.id || ''
  );
  const [assigneeName, setAssigneeName] = useState(task?.assigneeName || '');
  const [status, setStatus] = useState(task?.status || 'todo');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [dueDate, setDueDate] = useState(toDateInputValue(task?.dueDate));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!projectId) {
      setError('Please select a project.');
      return;
    }
    if (title.trim().length < 2) {
      setError('Task title must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim(),
        projectId,
        assigneeName: assigneeName.trim(),
        status,
        priority,
        dueDate: dueDate || null,
      });
    } catch (err) {
      setError(err.message || 'Failed to save task.');
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-lg">
        <div className="modal-header">
          <h2>{isEditing ? 'Edit Task' : 'Create Task'}</h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        {projects.length === 0 ? (
          <div className="empty-state">
            <p>You need at least one project before creating a task.</p>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-field">
              <label htmlFor="task-title">Title *</label>
              <input
                id="task-title"
                type="text"
                placeholder="e.g. Design authentication flow"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={140}
                required
                autoFocus
              />
            </div>

            <div className="form-grid-2">
              <div className="form-field">
                <label htmlFor="task-project">Project *</label>
                <select
                  id="task-project"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  required
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="task-assignee">Assignee Name (label)</label>
                <input
                  id="task-assignee"
                  type="text"
                  placeholder="e.g. Jordan Lee"
                  value={assigneeName}
                  onChange={(e) => setAssigneeName(e.target.value)}
                  maxLength={80}
                />
              </div>
            </div>

            <div className="form-grid-3">
              <div className="form-field">
                <label htmlFor="task-status">Status</label>
                <select
                  id="task-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="task-priority">Priority</label>
                <select
                  id="task-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  {PRIORITY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="task-due">Due Date (optional)</label>
                <input
                  id="task-due"
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="task-description">Description</label>
              <textarea
                id="task-description"
                rows={4}
                placeholder="Details, acceptance criteria, or notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={2000}
              />
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-ghost" onClick={onClose}>
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving
                  ? 'Saving...'
                  : isEditing
                    ? 'Save Changes'
                    : 'Create Task'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
