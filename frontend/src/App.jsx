import { useCallback, useEffect, useMemo, useState } from 'react';
import { dashboardApi, projectsApi, tasksApi } from './api/client.js';
import { useAuth } from './context/AuthContext.jsx';
import { matchesDueDateFilter } from './utils/formatters.js';
import { seedIndianSampleData } from './utils/sampleData.js';
import AuthPage from './components/AuthPage.jsx';
import Layout from './components/Layout.jsx';
import DashboardView from './components/DashboardView.jsx';
import ProjectsView from './components/ProjectsView.jsx';
import ProjectDetailsView from './components/ProjectDetailsView.jsx';
import TasksView from './components/TasksView.jsx';
import ProfileView from './components/ProfileView.jsx';
import ProjectModal from './components/ProjectModal.jsx';
import TaskModal from './components/TaskModal.jsx';
import TaskDetailModal from './components/TaskDetailModal.jsx';
import ConfirmModal from './components/ConfirmModal.jsx';

const INITIAL_FILTERS = {
  q: '',
  projectId: '',
  status: '',
  priority: '',
  dueDateFilter: '',
};

export default function App() {
  const { user, logout, isAuthenticated, initializing } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState(null);

  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState('');

  const [allTasks, setAllTasks] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError, setTasksError] = useState('');
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [projectModal, setProjectModal] = useState({ open: false, project: null });
  const [taskModal, setTaskModal] = useState({
    open: false,
    task: null,
    defaultProjectId: '',
  });
  const [viewingTask, setViewingTask] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [bannerError, setBannerError] = useState('');
  const [seedingSample, setSeedingSample] = useState(false);

  const fetchSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError('');
    try {
      const data = await dashboardApi.summary();
      setSummary(data);
    } catch (err) {
      setSummaryError(err.message || 'Failed to load dashboard summary.');
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    setProjectsLoading(true);
    setProjectsError('');
    try {
      const data = await projectsApi.list();
      setProjects(data.projects || []);
    } catch (err) {
      setProjectsError(err.message || 'Failed to load projects.');
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  const fetchAllTasks = useCallback(async () => {
    try {
      const data = await tasksApi.list({});
      setAllTasks(data.tasks || []);
    } catch {
      // Errors on main task views are surfaced by fetchTasks
    }
  }, []);

  const fetchTasks = useCallback(async (activeFilters) => {
    setTasksLoading(true);
    setTasksError('');
    try {
      const data = await tasksApi.list({
        q: activeFilters.q,
        projectId: activeFilters.projectId,
        status: activeFilters.status,
        priority: activeFilters.priority,
      });
      setTasks(data.tasks || []);
    } catch (err) {
      setTasksError(err.message || 'Failed to load tasks.');
    } finally {
      setTasksLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setSummary(null);
      setProjects([]);
      setAllTasks([]);
      setTasks([]);
      setFilters(INITIAL_FILTERS);
      setSelectedProjectId(null);
      setActiveTab('dashboard');
      return;
    }

    fetchSummary();
    fetchProjects();
    fetchAllTasks();
  }, [isAuthenticated, fetchSummary, fetchProjects, fetchAllTasks]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const timer = setTimeout(() => {
      fetchTasks(filters);
    }, filters.q ? 200 : 0);
    return () => clearTimeout(timer);
  }, [
    isAuthenticated,
    filters.q,
    filters.projectId,
    filters.status,
    filters.priority,
    fetchTasks,
  ]);

  const filteredTasks = useMemo(() => {
    if (!filters.dueDateFilter) return tasks;
    return tasks.filter((task) =>
      matchesDueDateFilter(task, filters.dueDateFilter)
    );
  }, [tasks, filters.dueDateFilter]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || null,
    [projects, selectedProjectId]
  );

  const selectedProjectTasks = useMemo(
    () => allTasks.filter((t) => t.projectId === selectedProjectId),
    [allTasks, selectedProjectId]
  );

  async function refreshAll() {
    await Promise.all([
      fetchSummary(),
      fetchProjects(),
      fetchAllTasks(),
      fetchTasks(filters),
    ]);
  }

  async function handleLoadSampleData() {
    setBannerError('');
    setSeedingSample(true);
    try {
      await seedIndianSampleData();
      await refreshAll();
    } catch (err) {
      setBannerError(err.message || 'Failed to load sample projects and tasks.');
    } finally {
      setSeedingSample(false);
    }
  }

  function handleSelectTab(tabId) {
    setActiveTab(tabId);
    if (tabId !== 'project-details') {
      setSelectedProjectId(null);
    }
  }

  function handleOpenProject(projectId) {
    setSelectedProjectId(projectId);
    setActiveTab('project-details');
  }

  function handleFilterChange(field, value) {
    setFilters((prev) => ({ ...prev, [field]: value }));
  }

  function handleResetFilters() {
    setFilters(INITIAL_FILTERS);
  }

  async function handleSaveProject(payload) {
    if (projectModal.project) {
      await projectsApi.update(projectModal.project.id, payload);
    } else {
      await projectsApi.create(payload);
    }
    setProjectModal({ open: false, project: null });
    await refreshAll();
  }

  async function handleSaveTask(payload) {
    if (taskModal.task) {
      const res = await tasksApi.update(taskModal.task.id, payload);
      if (viewingTask?.id === taskModal.task.id) {
        setViewingTask(res.task);
      }
    } else {
      await tasksApi.create(payload);
    }
    setTaskModal({ open: false, task: null, defaultProjectId: '' });
    await refreshAll();
  }

  async function handleStatusChange(taskId, nextStatus) {
    setBannerError('');
    try {
      const res = await tasksApi.update(taskId, { status: nextStatus });
      if (viewingTask?.id === taskId) {
        setViewingTask(res.task);
      }
      await refreshAll();
    } catch (err) {
      setBannerError(err.message || 'Could not update task status.');
    }
  }

  function requestDeleteProject(project) {
    setConfirmState({
      title: 'Delete Project',
      message: `Are you sure you want to delete "${project.name}"? All tasks inside this project will also be permanently deleted.`,
      onConfirm: async () => {
        setBannerError('');
        try {
          await projectsApi.remove(project.id);
          if (filters.projectId === project.id) {
            setFilters((prev) => ({ ...prev, projectId: '' }));
          }
          if (selectedProjectId === project.id) {
            setSelectedProjectId(null);
            setActiveTab('projects');
          }
          setConfirmState(null);
          await refreshAll();
        } catch (err) {
          setBannerError(err.message || 'Failed to delete project.');
          setConfirmState(null);
        }
      },
    });
  }

  function requestDeleteTask(task) {
    setConfirmState({
      title: 'Delete Task',
      message: `Are you sure you want to delete "${task.title}"? This action cannot be undone.`,
      onConfirm: async () => {
        setBannerError('');
        try {
          await tasksApi.remove(task.id);
          if (viewingTask?.id === task.id) {
            setViewingTask(null);
          }
          setConfirmState(null);
          await refreshAll();
        } catch (err) {
          setBannerError(err.message || 'Failed to delete task.');
          setConfirmState(null);
        }
      },
    });
  }

  if (initializing) {
    return (
      <div className="fullscreen-loader">
        <div className="spinner" />
        <p>Checking session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthPage />;
  }

  const pageTitle =
    activeTab === 'project-details'
      ? selectedProject?.name || 'Project Details'
      : undefined;

  return (
    <Layout
      activeTab={activeTab}
      pageTitle={pageTitle}
      onSelectTab={handleSelectTab}
      onNewProject={() => setProjectModal({ open: true, project: null })}
      onNewTask={() =>
        setTaskModal({
          open: true,
          task: null,
          defaultProjectId:
            activeTab === 'project-details' && selectedProjectId
              ? selectedProjectId
              : filters.projectId,
        })
      }
    >
      {bannerError && (
        <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
          <span>{bannerError}</span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setBannerError('')}
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {activeTab === 'dashboard' && (
        <DashboardView
          user={user}
          summary={summary}
          projects={projects}
          allTasks={allTasks}
          loading={summaryLoading}
          seedingSample={seedingSample}
          error={summaryError}
          onRetry={fetchSummary}
          onStatusChange={handleStatusChange}
          onViewTask={(task) => setViewingTask(task)}
          onOpenProject={handleOpenProject}
          onNavigateTab={handleSelectTab}
          onNewProject={() => setProjectModal({ open: true, project: null })}
          onNewTask={() =>
            setTaskModal({ open: true, task: null, defaultProjectId: '' })
          }
          onLoadSampleData={handleLoadSampleData}
        />
      )}

      {activeTab === 'projects' && (
        <ProjectsView
          projects={projects}
          loading={projectsLoading}
          seedingSample={seedingSample}
          error={projectsError}
          onRetry={fetchProjects}
          onNewProject={() => setProjectModal({ open: true, project: null })}
          onViewProject={handleOpenProject}
          onEditProject={(project) => setProjectModal({ open: true, project })}
          onDeleteProject={requestDeleteProject}
          onLoadSampleData={handleLoadSampleData}
        />
      )}

      {activeTab === 'project-details' && (
        <ProjectDetailsView
          project={selectedProject}
          tasks={selectedProjectTasks}
          loading={projectsLoading}
          onBack={() => handleSelectTab('projects')}
          onEditProject={(project) => setProjectModal({ open: true, project })}
          onDeleteProject={requestDeleteProject}
          onAddTask={(projectId) =>
            setTaskModal({ open: true, task: null, defaultProjectId: projectId })
          }
          onViewTask={(task) => setViewingTask(task)}
          onEditTask={(task) =>
            setTaskModal({ open: true, task, defaultProjectId: task.projectId })
          }
          onDeleteTask={requestDeleteTask}
          onStatusChange={handleStatusChange}
        />
      )}

      {activeTab === 'tasks' && (
        <TasksView
          tasks={filteredTasks}
          projects={projects}
          filters={filters}
          loading={tasksLoading}
          error={tasksError}
          onFilterChange={handleFilterChange}
          onResetFilters={handleResetFilters}
          onRetry={() => fetchTasks(filters)}
          onNewTask={() =>
            setTaskModal({
              open: true,
              task: null,
              defaultProjectId: filters.projectId,
            })
          }
          onViewTask={(task) => setViewingTask(task)}
          onEditTask={(task) =>
            setTaskModal({ open: true, task, defaultProjectId: task.projectId })
          }
          onDeleteTask={requestDeleteTask}
          onStatusChange={handleStatusChange}
        />
      )}

      {activeTab === 'profile' && (
        <ProfileView user={user} summary={summary} onLogout={logout} />
      )}

      {projectModal.open && (
        <ProjectModal
          project={projectModal.project}
          onClose={() => setProjectModal({ open: false, project: null })}
          onSave={handleSaveProject}
        />
      )}

      {taskModal.open && (
        <TaskModal
          task={taskModal.task}
          projects={projects}
          defaultProjectId={taskModal.defaultProjectId}
          onClose={() =>
            setTaskModal({ open: false, task: null, defaultProjectId: '' })
          }
          onSave={handleSaveTask}
        />
      )}

      {viewingTask && (
        <TaskDetailModal
          task={viewingTask}
          onClose={() => setViewingTask(null)}
          onEdit={(task) => {
            setViewingTask(null);
            setTaskModal({
              open: true,
              task,
              defaultProjectId: task.projectId,
            });
          }}
          onDelete={(task) => requestDeleteTask(task)}
        />
      )}

      {confirmState && (
        <ConfirmModal
          title={confirmState.title}
          message={confirmState.message}
          onCancel={() => setConfirmState(null)}
          onConfirm={confirmState.onConfirm}
        />
      )}
    </Layout>
  );
}
