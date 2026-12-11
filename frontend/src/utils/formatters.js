export const STATUS_OPTIONS = [
  { value: 'todo', label: 'To Do' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'completed', label: 'Completed' },
];

export const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const DUE_DATE_FILTER_OPTIONS = [
  { value: '', label: 'All Due Dates' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'today', label: 'Due Today' },
  { value: 'week', label: 'Due Next 7 Days' },
  { value: 'upcoming', label: 'Upcoming (Not Overdue)' },
  { value: 'none', label: 'No Due Date' },
];

export function formatStatus(status) {
  const match = STATUS_OPTIONS.find((item) => item.value === status);
  return match ? match.label : status;
}

export function formatPriority(priority) {
  const match = PRIORITY_OPTIONS.find((item) => item.value === priority);
  return match ? match.label : priority;
}

export function formatDate(value, emptyLabel = 'Not set') {
  if (!value) return emptyLabel;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function toDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function getStartOfTodayUTC() {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
}

export function isDateOverdue(dateValue) {
  if (!dateValue) return false;
  const due = new Date(dateValue);
  if (Number.isNaN(due.getTime())) return false;
  return due < getStartOfTodayUTC();
}

export function isTaskOverdue(task) {
  if (!task?.dueDate || task.status === 'completed') return false;
  return isDateOverdue(task.dueDate);
}

export function getProjectStatus(project) {
  const total = project?.taskStats?.total || 0;
  const completed = project?.taskStats?.completed || 0;
  const inProgress = project?.taskStats?.inProgress || 0;
  const allCompleted = total > 0 && completed === total;

  if (allCompleted) {
    return { key: 'completed', label: 'Completed' };
  }
  if (project?.dueDate && isDateOverdue(project.dueDate)) {
    return { key: 'overdue', label: 'Overdue' };
  }
  if (total === 0) {
    return { key: 'todo', label: 'Not Started' };
  }
  if (inProgress > 0 || completed > 0) {
    return { key: 'in_progress', label: 'In Progress' };
  }
  return { key: 'todo', label: 'To Do' };
}

export function matchesDueDateFilter(task, dueFilter) {
  if (!dueFilter) return true;
  if (dueFilter === 'none') return !task.dueDate;
  if (!task.dueDate) return false;

  const startToday = getStartOfTodayUTC();
  const endToday = new Date(startToday.getTime() + 24 * 60 * 60 * 1000);
  const endWeek = new Date(startToday.getTime() + 7 * 24 * 60 * 60 * 1000);
  const due = new Date(task.dueDate);

  if (dueFilter === 'overdue') {
    return task.status !== 'completed' && due < startToday;
  }
  if (dueFilter === 'today') {
    return due >= startToday && due < endToday;
  }
  if (dueFilter === 'week') {
    return due >= startToday && due <= endWeek;
  }
  if (dueFilter === 'upcoming') {
    return task.status !== 'completed' && due >= startToday;
  }
  return true;
}
