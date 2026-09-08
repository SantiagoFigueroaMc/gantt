import { GanttFileParser } from './tools/data_import.js';

const STORAGE_KEY = 'gantt-task-list-v1';

const defaultTasks = [
  { id: 'project-1', name: 'Proyecto A', start: '2026-09-08', end: '2026-09-29', progress: 0, dependencies: '' },
  { id: 'task-1', name: 'Planificación', start: '2026-09-08', end: '2026-09-12', progress: 25, dependencies: '', parent: 'project-1' },
  { id: 'task-2', name: 'Diseño', start: '2026-09-13', end: '2026-09-18', progress: 40, dependencies: 'task-1', parent: 'project-1' },
  { id: 'task-3', name: 'Desarrollo', start: '2026-09-19', end: '2026-09-29', progress: 65, dependencies: 'task-2', parent: 'project-1' },
];

const state = {
  tasks: loadTasks(),
  gantt: null,
};

function formatDate(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function localDateFromISO(value) {
  const trimmed = String(value).trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed;
    }
    return null;
  }

  const [year, month, day] = trimmed.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function parseDate(value) {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  const date = localDateFromISO(trimmed);
  return date && !Number.isNaN(date.getTime()) ? formatDate(date) : null;
}

function addDays(dateString, days) {
  const base = new Date(`${dateString}T00:00:00`);
  base.setDate(base.getDate() + Number(days || 0));
  return formatDate(base);
}

function dateDiffInDays(start, end) {
  if (!start || !end) return 1;
  const startDate = new Date(`${start}T00:00:00`);
  const endDate = new Date(`${end}T00:00:00`);
  return Math.max(1, Math.round((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1);
}

function normalizeTask(task = {}, index = 0) {
  const id = String(task.id || `task-${index + 1}`);
  const start = parseDate(task.start) || formatDate(new Date());
  const end = parseDate(task.end) || addDays(start, Number(task.duration || 1) - 1);
  const duration = Number(task.duration || dateDiffInDays(start, end));

  return {
    id,
    name: task.name || `Tarea ${index + 1}`,
    start,
    end,
    duration,
    progress: Number(task.progress || 0),
    dependencies: task.dependencies || '',
    parent: task.parent || '',
  };
}

function migrateLegacyTasks(tasks) {
  if (!Array.isArray(tasks) || tasks.length === 0) return tasks;
  const normalized = tasks.map((task, index) => normalizeTask(task, index));
  if (normalized.some((task) => task.parent)) return normalized;

  const projectId = 'project-1';
  const start = normalized.reduce((min, task) => (!min || task.start < min ? task.start : min), null);
  const end = normalized.reduce((max, task) => (!max || task.end > max ? task.end : max), null);

  return [{
    id: projectId,
    name: 'Proyecto',
    start,
    end,
    duration: dateDiffInDays(start, end),
    progress: 0,
    dependencies: '',
    parent: '',
  }, ...normalized.map((task) => ({ ...task, parent: projectId }))];
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultTasks.map((task, index) => normalizeTask(task, index));

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return defaultTasks.map((task, index) => normalizeTask(task, index));

    return migrateLegacyTasks(parsed);
  } catch (error) {
    console.warn('No se pudieron cargar las tareas guardadas:', error);
    return defaultTasks.map((task, index) => normalizeTask(task, index));
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}

function toFrappeTask(task) {
  return {
    id: String(task.id),
    name: task.name,
    start: task.start,
    end: task.end,
    progress: Number(task.progress || 0),
    dependencies: task.dependencies || '',
    parent: task.parent || '',
  };
}

function resolveParentValue(rawValue) {
  if (!rawValue || !String(rawValue).trim()) return '';

  const value = String(rawValue).trim();
  const existing = state.tasks.find((task) => task.name === value || task.id === value);
  return existing ? existing.id : value;
}

function createGantt() {
  const chartContainer = document.getElementById('frappe-gantt');
  if (!chartContainer) return;

  const viewModes = [
    {
      name: 'Día',
      step: '1d',
      padding: '7d',
      date_format: 'YYYY-MM-DD',
      lower_text: (date, previous) => (!previous || date.getDate() !== previous.getDate()) ? String(date.getDate()) : '',
      upper_text: (date, previous) => (!previous || date.getMonth() !== previous.getMonth()) ? date.toLocaleDateString('es-ES', { month: 'short' }) : '',
      thick_line: (date) => date.getDay() === 1,
      column_width: 45,
    },
    {
      name: 'Semana',
      step: '7d',
      padding: '1m',
      date_format: 'YYYY-MM-DD',
      column_width: 140,
      lower_text: (date, previous) => {
        const start = new Date(date);
        const end = new Date(date);
        end.setDate(start.getDate() + 6);
        const sameMonth = start.getMonth() === end.getMonth();
        if (!previous || start.getMonth() !== previous.getMonth()) {
          return start.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
        }
        return sameMonth ? String(start.getDate()) : `${start.getDate()} ${start.toLocaleDateString('es-ES', { month: 'short' })}`;
      },
      upper_text: (date, previous) => (!previous || date.getMonth() !== previous.getMonth()) ? date.toLocaleDateString('es-ES', { month: 'long' }) : '',
    },
    {
      name: 'Mes',
      step: '1m',
      padding: '2m',
      date_format: 'YYYY-MM',
      column_width: 120,
      lower_text: (date) => date.toLocaleDateString('es-ES', { month: 'long' }),
      upper_text: (date, previous) => (!previous || date.getFullYear() !== previous.getFullYear()) ? String(date.getFullYear()) : '',
    },
    {
      name: 'Trimestre',
      step: '3m',
      padding: '3m',
      date_format: 'YYYY-MM',
      column_width: 120,
      lower_text: (date) => date.toLocaleDateString('es-ES', { month: 'short' }),
      upper_text: (date, previous) => (!previous || date.getFullYear() !== previous.getFullYear()) ? String(date.getFullYear()) : '',
    },
    {
      name: 'Semestre',
      step: '6m',
      padding: '6m',
      date_format: 'YYYY-MM',
      column_width: 140,
      lower_text: (date) => date.toLocaleDateString('es-ES', { month: 'short' }),
      upper_text: (date, previous) => (!previous || date.getFullYear() !== previous.getFullYear()) ? String(date.getFullYear()) : '',
    },
    {
      name: 'Año',
      step: '1y',
      padding: '2y',
      date_format: 'YYYY',
      column_width: 120,
      lower_text: (date) => String(date.getFullYear()),
      upper_text: (date, previous) => (!previous || date.getFullYear() !== previous.getFullYear()) ? String(date.getFullYear()) : '',
    },
  ];

  state.gantt = new window.Gantt(chartContainer, state.tasks.map(toFrappeTask), {
    view_mode: 'Mes',
    view_modes: viewModes,
    view_mode_select: true,
    language: 'es',
    readonly: false,
    bar_height: 18,
    padding: 16,
    is_tree: true,
    task_add_icon_position: ['after'],
    allow_dependency_creation: true,
    date_format: 'YYYY-MM-DD',
    infinite_padding: false,
    scroll_to: 'start',
    today_button: false,
  });
}

function renderTable() {
  const table = document.querySelector('#table-v1');
  if (!table) return;

  const tbody = table.querySelector('tbody');
  tbody.innerHTML = '';

  state.tasks.forEach((task) => {
    const row = document.createElement('tr');
    row.dataset.id = task.id;

    const parentTask = state.tasks.find((item) => item.id === task.parent);
    const parentLabel = parentTask ? parentTask.name : '';

    const fields = [
      { key: 'name', value: task.name },
      { key: 'parent', value: parentLabel },
      { key: 'start', value: task.start },
      { key: 'duration', value: task.duration || dateDiffInDays(task.start, task.end) },
      { key: 'end', value: task.end },
    ];

    fields.forEach((field) => {
      const td = document.createElement('td');
      const input = document.createElement('input');
      input.type = 'text';
      input.dataset.field = field.key;
      input.value = field.value || '';
      input.setAttribute('aria-label', field.key);
      td.appendChild(input);
      row.appendChild(td);
    });

    tbody.appendChild(row);
    row.addEventListener('input', handleTableInput);
  });
}

function handleTableInput(event) {
  const row = event.currentTarget;
  const taskId = row.dataset.id;
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task) return;

  const name = row.querySelector('[data-field="name"]')?.value || '';
  const parentInput = row.querySelector('[data-field="parent"]')?.value || '';
  const startInput = row.querySelector('[data-field="start"]')?.value || '';
  const durationInput = Number(row.querySelector('[data-field="duration"]')?.value || 1);
  const endInput = row.querySelector('[data-field="end"]')?.value || '';

  task.name = name || task.name;
  task.parent = resolveParentValue(parentInput);

  const start = parseDate(startInput) || task.start;
  const end = parseDate(endInput) || task.end;

  task.start = start;

  if (durationInput > 0) {
    task.duration = durationInput;
    task.end = end && parseDate(end) ? parseDate(end) : addDays(task.start, task.duration - 1);
  }

  if (parseDate(endInput) && start) {
    task.end = parseDate(endInput);
    task.duration = dateDiffInDays(task.start, task.end);
  }

  if (!task.end) {
    task.end = addDays(task.start, Math.max(task.duration || 1, 1) - 1);
  }

  saveTasks();
  renderChart();
}

function renderChart() {
  if (!state.gantt) {
    createGantt();
    return;
  }

  state.gantt.refresh(state.tasks.map(toFrappeTask));
}

function addTaskRow() {
  const nextIndex = state.tasks.length + 1;
  const taskId = `task-${nextIndex}`;
  const today = formatDate(new Date());

  const lastProject = state.tasks.find((task) => !task.parent);
  state.tasks.push({
    id: taskId,
    name: `Tarea ${nextIndex}`,
    start: today,
    end: addDays(today, 2),
    duration: 3,
    progress: 0,
    dependencies: '',
    parent: lastProject ? lastProject.id : '',
  });

  saveTasks();
  renderTable();
  renderChart();
}

function clearTasks() {
  state.tasks = [];
  localStorage.removeItem(STORAGE_KEY);
  renderTable();
  renderChart();
}

function setupToggle() {
  const toggle = document.getElementById('toggle-timeline');
  const ganttContainer = document.getElementById('frappe-gantt');

  if (!toggle || !ganttContainer) return;

  toggle.addEventListener('toggle-change', (event) => {
    ganttContainer.style.display = event.detail.checked ? 'block' : 'none';
  });
}

async function loadImportedTasks(file) {
  if (!file) return;

  try {
    const parser = new GanttFileParser();
    const parsed = await parser.processFile(file);
    state.tasks = parsed.map((task, index) => normalizeTask(task, index));
    saveTasks();
    renderTable();
    renderChart();
  } catch (error) {
    console.error('Error importando tareas:', error);
    alert(error.message || 'No se pudo importar el archivo.');
  }
}

function setupControls() {
  const addButton = document.getElementById('add-row');
  const clearButton = document.getElementById('clear-storage');
  const uploadDialog = document.querySelector('file-upload-dialog#uploader');

  addButton?.addEventListener('click', addTaskRow);
  clearButton?.addEventListener('click', clearTasks);
  uploadDialog?.addEventListener('file-submitted', (event) => {
    loadImportedTasks(event.detail.file);
  });
}

function init() {
  if (!window.Gantt) {
    console.error('Frappe Gantt no está disponible.');
    return;
  }

  setupControls();
  setupToggle();
  renderTable();
  createGantt();
}

init();
