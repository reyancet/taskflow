import {
  formatDate,
  formatPriority,
  formatStatus,
  isTaskOverdue,
} from '../utils/formatters.js';

export default function TaskDetailModal({ task, onClose, onEdit, onDelete }) {
  if (!task) return null;
  const overdue = isTaskOverdue(task);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-card modal-lg">
        <div className="modal-header">
          <div>
            <span className="badge badge-project">
              {task.projectName || 'Project'}
            </span>
            <h2 style={{ marginTop: '0.5rem' }}>{task.title}</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close task details"
          >
            ✕
          </button>
        </div>

        <div className="detail-badges">
          <span className={`badge status-pill-${task.status}`}>
            Status: {formatStatus(task.status)}
          </span>
          <span className={`badge priority-${task.priority}`}>
            Priority: {formatPriority(task.priority)}
          </span>
          {overdue && <span className="badge badge-overdue">Overdue</span>}
        </div>

        <div className="detail-grid">
          <div>
            <span className="detail-label">Assignee</span>
            <p>{task.assigneeName || 'Unassigned'}</p>
          </div>
          <div>
            <span className="detail-label">Due Date</span>
            <p className={overdue ? 'text-danger' : ''}>
              {formatDate(task.dueDate)}
            </p>
          </div>
          <div>
            <span className="detail-label">Created</span>
            <p>{formatDate(task.createdAt)}</p>
          </div>
          <div>
            <span className="detail-label">Last Updated</span>
            <p>{formatDate(task.updatedAt)}</p>
          </div>
        </div>

        <div className="detail-section">
          <span className="detail-label">Description</span>
          <p className="detail-description">
            {task.description || 'No description provided for this task.'}
          </p>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-danger-ghost"
            onClick={() => onDelete(task)}
          >
            Delete Task
          </button>
          <div className="action-row">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onEdit(task)}
            >
              Edit Task
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
