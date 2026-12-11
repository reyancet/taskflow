import {
  formatDate,
  formatPriority,
  formatStatus,
  getProjectStatus,
  isTaskOverdue,
  STATUS_OPTIONS,
} from '../utils/formatters.js';

export default function DashboardView({
  user,
  summary,
  projects,
  allTasks,
  loading,
  seedingSample,
  error,
  onRetry,
  onStatusChange,
  onViewTask,
  onOpenProject,
  onNavigateTab,
  onNewProject,
  onNewTask,
  onLoadSampleData,
}) {
  if (loading && !summary) {
    return (
      <div className="state-box">
        <div className="spinner" />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="alert alert-error">
        <span>{error}</span>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  const counts = summary?.counts || {
    projects: 0,
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
  };
  const recentTasks = summary?.recentTasks || [];
  const recentProjects = projects.slice(0, 4);

  const upcomingDeadlines = [...(allTasks || [])]
    .filter((task) => task.dueDate && task.status !== 'completed')
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
    .slice(0, 5);

  const summaryCards = [
    { label: 'Total Projects', value: counts.projects, tone: 'navy' },
    { label: 'Total Tasks', value: counts.total, tone: 'slate' },
    { label: 'In Progress', value: counts.inProgress, tone: 'blue' },
    { label: 'Completed Tasks', value: counts.completed, tone: 'green' },
  ];

  const statusRows = [
    { label: 'To Do', count: counts.todo, colorClass: 'bar-grey' },
    { label: 'In Progress', count: counts.inProgress, colorClass: 'bar-blue' },
    { label: 'Completed', count: counts.completed, colorClass: 'bar-green' },
    { label: 'Overdue', count: counts.overdue, colorClass: 'bar-red' },
  ];

  return (
    <div className="stack-lg">
      {error && <div className="alert alert-error">{error}</div>}

      <section className="welcome-banner">
        <div>
          <h2>Welcome back, {user?.name || 'User'}</h2>
          <p className="muted">
            Here is an overview of your projects, upcoming deadlines, and task progress.
          </p>
        </div>
        <div className="action-row">
          <button type="button" className="btn btn-secondary" onClick={onNewProject}>
            + Create Project
          </button>
          <button type="button" className="btn btn-primary" onClick={onNewTask}>
            + Create Task
          </button>
        </div>
      </section>

      <section className="summary-grid-4" aria-label="Workspace summary cards">
        {summaryCards.map((card) => (
          <div key={card.label} className={`stat-card tone-${card.tone}`}>
            <span className="stat-label">{card.label}</span>
            <strong className="stat-value">{card.value}</strong>
          </div>
        ))}
      </section>

      <div className="dashboard-two-col">
        {/* Recent Projects */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Recent Projects</h3>
              <p className="muted">Your latest active projects</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigateTab('projects')}
            >
              View All →
            </button>
          </div>

          {recentProjects.length === 0 ? (
            <div className="empty-state compact">
              <p className="muted">No projects created yet.</p>
              <div className="action-row">
                <button type="button" className="btn btn-secondary btn-sm" onClick={onNewProject}>
                  + New Project
                </button>
                {onLoadSampleData && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={onLoadSampleData}
                    disabled={seedingSample}
                  >
                    {seedingSample ? 'Adding Sample Data...' : 'Load Sample Indian Data'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="simple-list">
              {recentProjects.map((project) => {
                const status = getProjectStatus(project);
                const total = project.taskStats?.total || 0;
                const completed = project.taskStats?.completed || 0;
                return (
                  <div key={project.id} className="simple-list-row">
                    <div className="simple-list-main">
                      <button
                        type="button"
                        className="task-title-link"
                        onClick={() => onOpenProject(project.id)}
                      >
                        {project.name}
                      </button>
                      <div className="meta-line">
                        <span>
                          {completed}/{total} tasks completed
                        </span>
                        <span>•</span>
                        <span>Due: {formatDate(project.dueDate)}</span>
                      </div>
                    </div>
                    <span className={`badge status-pill-${status.key}`}>
                      {status.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Task Status Overview */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Task Status Overview</h3>
              <p className="muted">Distribution across {counts.total} total tasks</p>
            </div>
          </div>

          {counts.total === 0 ? (
            <div className="empty-state compact">
              <p className="muted">Add tasks to see status distribution.</p>
            </div>
          ) : (
            <div className="chart-list">
              {statusRows.map((row) => {
                const pct =
                  counts.total > 0 ? Math.round((row.count / counts.total) * 100) : 0;
                return (
                  <div key={row.label} className="chart-row">
                    <div className="chart-row-head">
                      <span>{row.label}</span>
                      <span className="chart-count">
                        {row.count} ({pct}%)
                      </span>
                    </div>
                    <div className="chart-track">
                      <div
                        className={`chart-fill ${row.colorClass}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <div className="dashboard-two-col">
        {/* Upcoming Deadlines */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Upcoming Deadlines</h3>
              <p className="muted">Pending tasks ordered by due date</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigateTab('tasks')}
            >
              All Tasks →
            </button>
          </div>

          {upcomingDeadlines.length === 0 ? (
            <div className="empty-state compact">
              <p className="muted">No upcoming task deadlines.</p>
            </div>
          ) : (
            <div className="simple-list">
              {upcomingDeadlines.map((task) => {
                const overdue = isTaskOverdue(task);
                return (
                  <div key={task.id} className="simple-list-row">
                    <div className="simple-list-main">
                      <button
                        type="button"
                        className="task-title-link"
                        onClick={() => onViewTask(task)}
                      >
                        {task.title}
                      </button>
                      <div className="meta-line">
                        <span>{task.projectName || 'Project'}</span>
                        {task.assigneeName && (
                          <>
                            <span>•</span>
                            <span>{task.assigneeName}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <span className={`badge ${overdue ? 'badge-overdue' : 'badge-neutral'}`}>
                      {overdue ? `Overdue (${formatDate(task.dueDate)})` : formatDate(task.dueDate)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recently Updated Tasks */}
        <section className="panel">
          <div className="panel-header">
            <div>
              <h3>Recently Updated Tasks</h3>
              <p className="muted">Latest activity across your workspace</p>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onNavigateTab('tasks')}
            >
              Manage Tasks →
            </button>
          </div>

          {recentTasks.length === 0 ? (
            <div className="empty-state compact">
              <p className="muted">No tasks added yet.</p>
              <button type="button" className="btn btn-primary btn-sm" onClick={onNewTask}>
                + New Task
              </button>
            </div>
          ) : (
            <div className="simple-list">
              {recentTasks.map((task) => {
                const overdue = isTaskOverdue(task);
                return (
                  <div key={task.id} className="simple-list-row">
                    <div className="simple-list-main">
                      <button
                        type="button"
                        className="task-title-link"
                        onClick={() => onViewTask(task)}
                      >
                        {task.title}
                      </button>
                      <div className="meta-line">
                        <span>{task.projectName || 'Project'}</span>
                        <span>•</span>
                        <span>Priority: {formatPriority(task.priority)}</span>
                        {overdue && (
                          <>
                            <span>•</span>
                            <span className="text-danger">Overdue</span>
                          </>
                        )}
                      </div>
                    </div>
                    <select
                      aria-label={`Change status for ${task.title}`}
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
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
