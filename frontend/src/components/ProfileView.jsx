import { formatDate } from '../utils/formatters.js';

export default function ProfileView({ user, summary, onLogout }) {
  const counts = summary?.counts || { projects: 0, total: 0, completed: 0 };

  return (
    <div className="stack-lg">
      <div className="section-bar">
        <div>
          <h2>Profile</h2>
          <p className="muted">Your authenticated TaskFlow account details.</p>
        </div>
      </div>

      <section className="panel profile-card">
        <div className="profile-banner" aria-hidden="true" />
        <div className="profile-header">
          <div className="profile-avatar" aria-hidden="true">
            {(user?.name || 'U').charAt(0).toUpperCase()}
          </div>
          <div>
            <h3>{user?.name || 'User'}</h3>
            <p className="muted">{user?.email}</p>
          </div>
        </div>

        <dl className="detail-grid">
          <div>
            <dt className="detail-label">Full Name</dt>
            <dd>{user?.name || 'Not set'}</dd>
          </div>
          <div>
            <dt className="detail-label">Email Address</dt>
            <dd>{user?.email || 'Not set'}</dd>
          </div>
          <div>
            <dt className="detail-label">Account ID</dt>
            <dd className="mono-text">{user?.id || '—'}</dd>
          </div>
          <div>
            <dt className="detail-label">Member Since</dt>
            <dd>{formatDate(user?.createdAt)}</dd>
          </div>
        </dl>

        <div className="profile-stats-row">
          <div className="mini-stat">
            <span className="muted">Projects Owned</span>
            <strong>{counts.projects}</strong>
          </div>
          <div className="mini-stat">
            <span className="muted">Total Tasks</span>
            <strong>{counts.total}</strong>
          </div>
          <div className="mini-stat">
            <span className="muted">Completed Tasks</span>
            <strong>{counts.completed}</strong>
          </div>
        </div>

        <div className="info-note">
          Account details are loaded from <code>GET /api/auth/me</code>. Profile editing is not
          enabled in this MVP because authentication credentials are managed at registration.
        </div>

        <div>
          <button type="button" className="btn btn-secondary" onClick={onLogout}>
            Logout
          </button>
        </div>
      </section>
    </div>
  );
}
