(function () {
  'use strict';

  // --- State ---
  let tasks = JSON.parse(localStorage.getItem('taskflow-tasks') || '[]');
  let currentFilter = 'all';

  // --- DOM refs ---
  const addTaskForm = document.getElementById('addTaskForm');
  const taskInput = document.getElementById('taskInput');
  const taskList = document.getElementById('taskList');
  const countText = document.getElementById('countText');
  const clearCompleted = document.getElementById('clearCompleted');
  const filterBtns = document.querySelectorAll('.filter');

  // --- Helpers ---
  function save() {
    localStorage.setItem('taskflow-tasks', JSON.stringify(tasks));
    render();
  }

  function getFilteredTasks() {
    if (currentFilter === 'active') return tasks.filter(t => !t.completed);
    if (currentFilter === 'completed') return tasks.filter(t => t.completed);
    return tasks;
  }

  function updateStats() {
    const active = tasks.filter(t => !t.completed).length;
    countText.textContent = active === 1 ? '1 task' : `${active} tasks`;
    clearCompleted.disabled = !tasks.some(t => t.completed);
  }

  // --- Render ---
  function render() {
    const filtered = getFilteredTasks();
    updateStats();

    if (filtered.length === 0) {
      const msg = currentFilter === 'all' ? 'No tasks yet. Add one above.'
        : currentFilter === 'active' ? 'No active tasks.'
        : 'No completed tasks.';
      taskList.innerHTML = `<li class="empty-state">${msg}</li>`;
      return;
    }

    taskList.innerHTML = filtered
      .map(task => {
        const isEditing = task.id === editingId;
        const content = isEditing
          ? `<input type="text" class="task-edit" value="${escapeHtml(task.text)}" data-id="${task.id}">`
          : `<span class="task-text" data-id="${task.id}">${escapeHtml(task.text)}</span>`;
        return `
          <li class="task-item ${task.completed ? 'completed' : ''} ${isEditing ? 'editing' : ''}" data-id="${task.id}">
            <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''} data-id="${task.id}" aria-label="Toggle complete">
            ${content}
            <button type="button" class="task-delete" data-id="${task.id}" aria-label="Delete">×</button>
          </li>
        `;
      })
      .join('');

    attachTaskListeners();
  }

  let editingId = null;

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function attachTaskListeners() {
    taskList.querySelectorAll('.task-checkbox').forEach(el => {
      el.addEventListener('change', () => toggleComplete(el.dataset.id));
    });
    taskList.querySelectorAll('.task-delete').forEach(el => {
      el.addEventListener('click', () => removeTask(el.dataset.id));
    });
    taskList.querySelectorAll('.task-text').forEach(el => {
      el.addEventListener('dblclick', () => startEdit(el.dataset.id));
    });
    taskList.querySelectorAll('.task-edit').forEach(input => {
      input.focus();
      input.addEventListener('blur', () => finishEdit(input));
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          finishEdit(input);
        }
        if (e.key === 'Escape') {
          editingId = null;
          render();
        }
      });
    });
  }

  function toggleComplete(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
      task.completed = !task.completed;
      save();
    }
  }

  function removeTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    if (editingId === id) editingId = null;
    save();
  }

  function startEdit(id) {
    editingId = id;
    render();
  }

  function finishEdit(input) {
    const id = input.dataset.id;
    const text = input.value.trim();
    const task = tasks.find(t => t.id === id);
    if (task) {
      if (text) {
        task.text = text;
        save();
      } else {
        removeTask(id);
        return;
      }
    }
    editingId = null;
    render();
  }

  // --- Add task ---
  addTaskForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;
    tasks.push({
      id: 'id-' + Date.now(),
      text,
      completed: false
    });
    taskInput.value = '';
    save();
    taskInput.focus();
  });

  // --- Filters ---
  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      currentFilter = btn.dataset.filter;
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      render();
    });
  });

  // --- Clear completed ---
  clearCompleted.addEventListener('click', () => {
    tasks = tasks.filter(t => !t.completed);
    save();
  });

  // --- Init ---
  render();
})();
