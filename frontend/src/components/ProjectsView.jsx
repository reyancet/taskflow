import { formatDate, getProjectStatus, isDateOverdue } from '../utils/formatters.js';

export default function ProjectsView({
  projects,
  loading,
  seedingSample,
  error,
  onRetry,
  onNewProject,
  onViewProject,
  onEditProject,
  onDeleteProject,
  onLoadSampleData,
}) {
  if (loading && projects.length === 0) {
    return (
      <div className="state-box">
        <div className="spinner" />
        <p>Loading projects...</p>
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="section-bar">
        <div>
          <h2>My Projects</h2>
          <p className="muted">
            Create, view, and manage your projects and timelines.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={onNewProject}>
          + Create Project
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            Retry
          </button>
        </div>
      )}

      {projects.length === 0 ? (
        <div className="panel empty-state">
          <h3>No projects created yet</h3>
          <p className="muted">
            Create your first project or load sample Indian projects and tasks.
          </p>
          <div className="action-row">
            <button type="button" className="btn btn-primary" onClick={onNewProject}>
              + Create First Project
            </button>
            {onLoadSampleData && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onLoadSampleData}
                disabled={seedingSample}
              >
                {seedingSample ? 'Adding Sample Data...' : 'Load Sample Indian Data'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="projects-grid">
          {projects.map((project) => {
            const total = project.taskStats?.total || 0;
            const completed = project.taskStats?.completed || 0;
            const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
            const status = getProjectStatus(project);
            const deadlineOverdue =
              status.key !== 'completed' && isDateOverdue(project.dueDate);

            return (
              <article key={project.id} className="project-card">
                <div className="project-card-top">
                  <button
                    type="button"
                    className="project-title-link"
                    onClick={() => onViewProject(project.id)}
                  >
                    {project.name}
                  </button>
                  <span className={`badge status-pill-${status.key}`}>
                    {status.label}
                  </span>
                </div>

                <p className="project-desc">
                  {project.description || 'No description provided.'}
                </p>

                <div className="project-progress">
                  <div className="chart-row-head">
                    <span className="muted">Completion</span>
                    <span className="chart-count">{pct}%</span>
                  </div>
                  <div className="progress-track">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <dl className="project-meta-grid">
                  <div>
                    <dt>Start Date</dt>
                    <dd>{formatDate(project.startDate)}</dd>
                  </div>
                  <div>
                    <dt>Due Date</dt>
                    <dd className={deadlineOverdue ? 'text-danger' : ''}>
                      {formatDate(project.dueDate)}
                    </dd>
                  </div>
                  <div>
                    <dt>Tasks</dt>
                    <dd>
                      {total} {total === 1 ? 'task' : 'tasks'} ({completed} done)
                    </dd>
                  </div>
                </dl>

                <div className="project-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onViewProject(project.id)}
                  >
                    View Details
                  </button>
                  <div className="action-row">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onEditProject(project)}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      onClick={() => onDeleteProject(project)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
