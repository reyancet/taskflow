import {
  formatDate,
  formatPriority,
  getProjectStatus,
  isDateOverdue,
  isTaskOverdue,
  STATUS_OPTIONS,
} from '../utils/formatters.js';

export default function ProjectDetailsView({
  project,
  tasks,
  loading,
  onBack,
  onEditProject,
  onDeleteProject,
  onAddTask,
  onViewTask,
  onEditTask,
  onDeleteTask,
  onStatusChange,
}) {
  if (!project) {
    return (
      <div className="panel empty-state">
        <h3>Project not found</h3>
        <p className="muted">This project may have been deleted.</p>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          ← Back to My Projects
        </button>
      </div>
    );
  }

  const total = tasks.length;
  const todo = tasks.filter((t) => t.status === 'todo').length;
  const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  const overdue = tasks.filter((t) => isTaskOverdue(t)).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const status = getProjectStatus({
    ...project,
    taskStats: { total, todo, inProgress, completed },
  });
  const deadlineOverdue =
    status.key !== 'completed' && isDateOverdue(project.dueDate);

  return (
    <div className="stack-lg">
      <div className="section-bar">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
          ← Back to My Projects
        </button>
        <div className="action-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onEditProject(project)}
          >
            Edit Project
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm"
            onClick={() => onDeleteProject(project)}
          >
            Delete Project
          </button>
        </div>
      </div>

      {/* Project Information */}
      <section className="panel stack-md">
        <div className="project-details-head">
          <div>
            <div className="title-with-badge">
              <h2>{project.name}</h2>
              <span className={`badge status-pill-${status.key}`}>
                {status.label}
              </span>
            </div>
            <p className="project-detail-desc">
              {project.description || 'No description provided for this project.'}
            </p>
          </div>
        </div>

        <dl className="detail-grid-4">
          <div>
            <dt>Start Date</dt>
            <dd>{formatDate(project.startDate)}</dd>
          </div>
          <div>
            <dt>Project Deadline</dt>
            <dd className={deadlineOverdue ? 'text-danger' : ''}>
              {formatDate(project.dueDate)}
              {deadlineOverdue ? ' (Overdue)' : ''}
            </dd>
          </div>
          <div>
            <dt>Project Status</dt>
            <dd>{status.label}</dd>
          </div>
          <div>
            <dt>Created On</dt>
            <dd>{formatDate(project.createdAt)}</dd>
          </div>
        </dl>
      </section>

      {/* Task Completion Summary */}
      <section className="panel stack-md">
        <div className="panel-header" style={{ marginBottom: 0 }}>
          <div>
            <h3>Task Completion Summary</h3>
            <p className="muted">
              {completed} of {total} {total === 1 ? 'task' : 'tasks'} completed ({pct}%)
            </p>
          </div>
        </div>

        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>

        <div className="summary-mini-grid">
          <div className="mini-stat">
            <span className="muted">Total</span>
            <strong>{total}</strong>
          </div>
          <div className="mini-stat">
            <span className="muted">To Do</span>
            <strong>{todo}</strong>
          </div>
          <div className="mini-stat">
            <span className="muted">In Progress</span>
            <strong>{inProgress}</strong>
          </div>
          <div className="mini-stat">
            <span className="muted">Completed</span>
            <strong>{completed}</strong>
          </div>
          <div className="mini-stat">
            <span className="muted">Overdue</span>
            <strong className={overdue > 0 ? 'text-danger' : ''}>{overdue}</strong>
          </div>
        </div>
      </section>

      {/* Associated Tasks */}
      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Associated Tasks</h3>
            <p className="muted">Manage tasks belonging to {project.name}</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onAddTask(project.id)}
          >
            + Add Task
          </button>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="spinner" />
            <p>Loading project tasks...</p>
          </div>
        ) : tasks.length === 0 ? (
          <div className="empty-state compact">
            <p className="muted">No tasks in this project yet.</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onAddTask(project.id)}
            >
              + Create First Task
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Assignee</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const taskOverdue = isTaskOverdue(task);
                  return (
                    <tr key={task.id}>
                      <td>
                        <button
                          type="button"
                          className="task-title-link"
                          onClick={() => onViewTask(task)}
                        >
                          {task.title}
                        </button>
                        {task.description && (
                          <div className="table-subtext">{task.description}</div>
                        )}
                      </td>
                      <td>{task.assigneeName || 'Unassigned'}</td>
                      <td>
                        <span className={`badge priority-${task.priority}`}>
                          {formatPriority(task.priority)}
                        </span>
                      </td>
                      <td>
                        <select
                          aria-label={`Status for ${task.title}`}
                          className={`status-select status-${task.status}`}
                          value={task.status}
                          onChange={(e) => onStatusChange(task.id, e.target.value)}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className={taskOverdue ? 'text-danger' : ''}>
                          {formatDate(task.dueDate)}
                        </span>
                        {taskOverdue && (
                          <span className="badge badge-overdue" style={{ marginLeft: '0.4rem' }}>
                            Overdue
                          </span>
                        )}
                      </td>
                      <td className="col-actions">
                        <div className="action-row">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onEditTask(task)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            onClick={() => onDeleteTask(task)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
