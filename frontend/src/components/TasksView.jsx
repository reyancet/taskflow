import {
  DUE_DATE_FILTER_OPTIONS,
  formatDate,
  formatPriority,
  formatStatus,
  isTaskOverdue,
  PRIORITY_OPTIONS,
  STATUS_OPTIONS,
} from '../utils/formatters.js';

export default function TasksView({
  tasks,
  projects,
  filters,
  loading,
  error,
  onFilterChange,
  onResetFilters,
  onRetry,
  onNewTask,
  onViewTask,
  onEditTask,
  onDeleteTask,
  onStatusChange,
}) {
  const hasActiveFilters = Boolean(
    filters.q ||
      filters.projectId ||
      filters.status ||
      filters.priority ||
      filters.dueDateFilter
  );

  return (
    <div className="stack-lg">
      <div className="section-bar">
        <div>
          <h2>My Tasks</h2>
          <p className="muted">
            Search tasks by title and filter by status, priority, project, or due date.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onNewTask}>
          + Create Task
        </button>
      </div>

      <div className="panel filter-bar-5">
        <div className="filter-field filter-search-wide">
          <label htmlFor="filter-q">Search by Title</label>
          <input
            id="filter-q"
            type="search"
            placeholder="Search task title..."
            value={filters.q}
            onChange={(e) => onFilterChange('q', e.target.value)}
          />
        </div>

        <div className="filter-field">
          <label htmlFor="filter-status">Status</label>
          <select
            id="filter-status"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-priority">Priority</label>
          <select
            id="filter-priority"
            value={filters.priority}
            onChange={(e) => onFilterChange('priority', e.target.value)}
          >
            <option value="">All Priorities</option>
            {PRIORITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-project">Project</label>
          <select
            id="filter-project"
            value={filters.projectId}
            onChange={(e) => onFilterChange('projectId', e.target.value)}
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-field">
          <label htmlFor="filter-due">Due Date</label>
          <select
            id="filter-due"
            value={filters.dueDateFilter}
            onChange={(e) => onFilterChange('dueDateFilter', e.target.value)}
          >
            {DUE_DATE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        {hasActiveFilters && (
          <div className="filter-reset">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onResetFilters}
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="state-box">
          <div className="spinner" />
          <p>Loading tasks...</p>
        </div>
      ) : tasks.length === 0 ? (
        <div className="panel empty-state">
          <h3>{hasActiveFilters ? 'No matching tasks found' : 'No tasks yet'}</h3>
          <p className="muted">
            {hasActiveFilters
              ? 'Try clearing or adjusting your search and filter selections.'
              : 'Create a task inside one of your projects to get started.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onResetFilters}
            >
              Clear Filters
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onNewTask}>
              + Create Task
            </button>
          )}
        </div>
      ) : (
        <div className="panel table-panel">
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task &amp; Description</th>
                  <th>Project</th>
                  <th>Assignee</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th className="col-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => {
                  const overdue = isTaskOverdue(task);
                  return (
                    <tr key={task.id}>
                      <td className="col-task-title">
                        <button
                          type="button"
                          className="task-title-link"
                          onClick={() => onViewTask(task)}
                        >
                          {task.title}
                        </button>
                        <div className="table-subtext">
                          {task.description || 'No description'}
                        </div>
                      </td>
                      <td>
                        <span className="badge badge-project">
                          {task.projectName || 'Project'}
                        </span>
                      </td>
                      <td>
                        {task.assigneeName ? (
                          <span className="assignee-chip">
                            <span className="assignee-dot" aria-hidden="true">
                              {task.assigneeName.charAt(0).toUpperCase()}
                            </span>
                            <span>{task.assigneeName}</span>
                          </span>
                        ) : (
                          <span className="muted">Unassigned</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge priority-${task.priority}`}>
                          <span className="priority-dot" aria-hidden="true" />
                          {formatPriority(task.priority)}
                        </span>
                      </td>
                      <td>
                        <div className="status-cell">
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
                          {overdue && (
                            <span className="badge badge-overdue">Overdue</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className={overdue ? 'text-danger' : ''}>
                          {formatDate(task.dueDate, 'No due date')}
                        </span>
                      </td>
                      <td className="col-actions">
                        <div className="action-row">
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => onViewTask(task)}
                          >
                            View
                          </button>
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
          <div className="table-footer">
            Showing {tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}
            {hasActiveFilters ? ' matching current filters' : ''}
          </div>
        </div>
      )}
    </div>
  );
}
