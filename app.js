(() => {
  'use strict';

  const STORAGE_KEY = 'daybook-2027-v1';
  const YEAR = 2027;
  const SCHOOL_START = '2027-01-05';
  const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const CATEGORY_NAMES = { school: 'School', workout: 'Workout', driving: 'Driving', focus: 'Focus', personal: 'Personal' };
  const byId = (id) => document.getElementById(id);
  let currentView = 'dashboard';
  let toastTimer;

  function makeId() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function defaults() {
    return {
      selectedDate: '2027-01-05',
      month: '2027-01',
      school: { start: '', end: '', days: [1, 2, 3, 4, 5] },
      schoolOff: {},
      events: {},
      habits: {},
      tasks: {},
      drives: [],
      targets: { water: 8, sleep: 8, walk: 20 },
      savings: [],
      goals: [
        { id: makeId(), name: 'Schoolwork focus sessions', target: 5, unit: 'sessions', period: 'week', progressByPeriod: {}, dailyMet: {}, notes: {} },
        { id: makeId(), name: 'Workouts', target: 3, unit: 'workouts', period: 'week', progressByPeriod: {}, dailyMet: {}, notes: {} },
        { id: makeId(), name: 'Driving practice', target: 2, unit: 'sessions', period: 'week', progressByPeriod: {}, dailyMet: {}, notes: {} }
      ],
      carryovers: []
    };
  }

  function normalizeState(value) {
    const base = defaults();
    if (!value || typeof value !== 'object' || Array.isArray(value)) return base;
    const normalized = {
      ...base,
      ...value,
      school: { ...base.school, ...(value.school || {}) },
      targets: { ...base.targets, ...(value.targets || {}) },
      schoolOff: value.schoolOff && typeof value.schoolOff === 'object' ? value.schoolOff : {},
      events: value.events && typeof value.events === 'object' ? value.events : {},
      habits: value.habits && typeof value.habits === 'object' ? value.habits : {},
      tasks: value.tasks && typeof value.tasks === 'object' ? value.tasks : {},
      drives: Array.isArray(value.drives) ? value.drives : [],
      savings: Array.isArray(value.savings) ? value.savings
        .filter((item) => item && typeof item === 'object' && isValidDate(item.date) && dateFromISO(item.date).getDay() === 5 && Number.isInteger(Number(item.amount)) && Number(item.amount) >= 5 && Number(item.amount) <= 260 && Number(item.amount) % 5 === 0)
        .map((item) => ({
          id: String(item.id || makeId()),
          date: String(item.date),
          amount: Number(item.amount),
          note: String(item.note || '').slice(0, 120)
        })) : [],
      goals: Array.isArray(value.goals) ? value.goals.map((goal) => ({
        id: goal.id || makeId(),
        name: String(goal.name || 'Untitled goal'),
        target: positive(goal.target, 1),
        unit: String(goal.unit || 'sessions'),
        period: ['week', 'month', 'year'].includes(goal.period) ? goal.period : 'week',
        progressByPeriod: goal.progressByPeriod && typeof goal.progressByPeriod === 'object'
          ? goal.progressByPeriod
          : { [goal.period === 'year' ? YEAR : '2027-01']: positive(goal.progress, 0) },
        dailyMet: goal.dailyMet && typeof goal.dailyMet === 'object' ? goal.dailyMet : {},
        notes: goal.notes && typeof goal.notes === 'object' ? goal.notes : {},
        sourceCarryOverId: goal.sourceCarryOverId || null
      })) : base.goals,
      carryovers: Array.isArray(value.carryovers) ? value.carryovers
        .filter((item) => item && typeof item === 'object')
        .map((item) => ({
          id: String(item.id || makeId()),
          title: String(item.title || 'Untitled carry-over').slice(0, 100),
          status: ['review', 'carried', 'set-aside'].includes(item.status) ? item.status : 'review',
          linkedGoalId: item.linkedGoalId ? String(item.linkedGoalId) : null
        })) : base.carryovers
    };
    if (!isValidDate(normalized.selectedDate)) normalized.selectedDate = SCHOOL_START;
    if (!/^2027-(0[1-9]|1[0-2])$/.test(normalized.month || '')) normalized.month = normalized.selectedDate.slice(0, 7);
    if (!Array.isArray(normalized.school.days)) normalized.school.days = [1, 2, 3, 4, 5];
    normalized.school.days = normalized.school.days.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6);
    normalized.targets.water = bounded(positive(normalized.targets.water, 8), 1, 30);
    normalized.targets.sleep = bounded(positive(normalized.targets.sleep, 8), 1, 24);
    normalized.targets.walk = bounded(positive(normalized.targets.walk, 20), 1, 180);
    return normalized;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? normalizeState(JSON.parse(raw)) : defaults();
    } catch (error) {
      return defaults();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      showToast('Could not save in this browser. Export a backup or free browser storage.');
    }
  }

  function positive(value, fallback) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : fallback;
  }

  function bounded(value, min, max) { return Math.min(max, Math.max(min, value)); }
  function dateFromISO(value) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(year, month - 1, day, 12, 0, 0, 0);
  }
  function isoDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  function isValidDate(value) {
    if (!/^2027-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value || '')) return false;
    const date = dateFromISO(value);
    return date.getFullYear() === YEAR && isoDate(date) === value;
  }
  function dateInYear(date) { return date.getFullYear() === YEAR; }
  function clampDate(date) {
    if (date.getFullYear() < YEAR) return new Date(YEAR, 0, 1, 12);
    if (date.getFullYear() > YEAR) return new Date(YEAR, 11, 31, 12);
    return date;
  }
  function monthBounds(monthString) {
    const [year, month] = monthString.split('-').map(Number);
    return { year, monthIndex: month - 1, days: new Date(year, month, 0).getDate() };
  }
  function mondayFirstIndex(day) { return (day + 6) % 7; }
  function formatLongDate(value) {
    return dateFromISO(value).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }
  function formatShortDate(value) {
    return dateFromISO(value).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }
  function monthTitle(monthString) {
    const [year, month] = monthString.split('-').map(Number);
    return `${MONTH_NAMES[month - 1]} ${year}`;
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }
  function timeLabel(time) {
    if (!time) return '';
    const [hourRaw, minute] = time.split(':').map(Number);
    const hour = hourRaw % 12 || 12;
    return `${hour}:${String(minute).padStart(2, '0')} ${hourRaw >= 12 ? 'PM' : 'AM'}`;
  }
  function durationLabel(minutes) {
    const value = Number(minutes) || 60;
    if (value < 60) return `${value} min`;
    const hours = Math.floor(value / 60);
    const remainder = value % 60;
    return remainder ? `${hours} hr ${remainder} min` : `${hours} hr`;
  }
  function habitFor(date) {
    if (!state.habits[date]) state.habits[date] = { water: 0, sleep: '', walk: 0, workout: false, focus: '', focusDone: false, notes: '' };
    const habit = state.habits[date];
    habit.water = bounded(positive(habit.water, 0), 0, 99);
    habit.sleep = habit.sleep === '' || habit.sleep == null ? '' : bounded(positive(habit.sleep, 0), 0, 24);
    habit.walk = bounded(positive(habit.walk, 0), 0, 1440);
    habit.workout = Boolean(habit.workout);
    habit.focus = String(habit.focus || '');
    habit.focusDone = Boolean(habit.focusDone);
    habit.notes = String(habit.notes || '');
    return habit;
  }
  function isSchoolDate(dateString) {
    const date = dateFromISO(dateString);
    return dateString >= SCHOOL_START && state.school.days.includes(date.getDay());
  }
  function hasSchoolTemplate() {
    if (!state.school.start || !state.school.end) return false;
    return state.school.end > state.school.start;
  }
  function schoolEventFor(dateString) {
    if (!hasSchoolTemplate() || !isSchoolDate(dateString) || state.schoolOff[dateString]) return null;
    const start = Number(state.school.start.slice(0, 2)) * 60 + Number(state.school.start.slice(3, 5));
    const end = Number(state.school.end.slice(0, 2)) * 60 + Number(state.school.end.slice(3, 5));
    return { id: `school-${dateString}`, title: 'School', time: state.school.start, duration: end - start, category: 'school', isSchoolTemplate: true };
  }
  function dayEvents(dateString) {
    const events = [...(Array.isArray(state.events[dateString]) ? state.events[dateString] : [])];
    const school = schoolEventFor(dateString);
    if (school) events.push(school);
    return events.sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
  }
  function schoolMinutes(start, end) {
    if (!start || !end || end <= start) return 0;
    return Number(end.slice(0, 2)) * 60 + Number(end.slice(3, 5)) - Number(start.slice(0, 2)) * 60 - Number(start.slice(3, 5));
  }
  function goalPeriodKey(goal, dateString = state.selectedDate) {
    if (goal.period === 'year') return '2027';
    if (goal.period === 'month') return dateString.slice(0, 7);
    const date = dateFromISO(dateString);
    const monday = new Date(date);
    monday.setDate(date.getDate() - mondayFirstIndex(date.getDay()));
    return isoDate(monday);
  }
  function goalPeriodLabel(goal, dateString = state.selectedDate) {
    const key = goalPeriodKey(goal, dateString);
    if (goal.period === 'year') return 'this year';
    if (goal.period === 'month') return `in ${monthTitle(key)}`;
    const monday = dateFromISO(key);
    const sunday = new Date(monday);
    sunday.setDate(sunday.getDate() + 6);
    return `week of ${monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  }
  function calculateScore(habit) {
    let score = 0;
    if (habit.focusDone) score += 25;
    if (Number(habit.water) >= Number(state.targets.water)) score += 20;
    if (Number(habit.sleep) >= Number(state.targets.sleep)) score += 20;
    if (Number(habit.walk) >= Number(state.targets.walk)) score += 15;
    if (habit.workout) score += 20;
    return score;
  }

  function showToast(message) {
    const toast = byId('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600);
  }

  function setView(view) {
    if (!['dashboard', 'day', 'calendar', 'goals', 'driving', 'home'].includes(view)) return;
    currentView = view;
    document.querySelectorAll('.view-panel').forEach((panel) => { panel.hidden = panel.id !== `view-${view}`; });
    document.querySelectorAll('.nav-link').forEach((button) => button.classList.toggle('active', button.dataset.view === view));
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function setSelectedDate(value) {
    if (!isValidDate(value)) return;
    state.selectedDate = value;
    state.month = value.slice(0, 7);
    if (byId('driveDate')) byId('driveDate').value = value;
    saveState();
    renderAll();
  }

  function renderDay() {
    const date = state.selectedDate;
    const dateObj = dateFromISO(date);
    const habit = habitFor(date);
    byId('selectedDateLabel').textContent = formatLongDate(date);
    byId('previousDay').disabled = date === '2027-01-01';
    byId('nextDay').disabled = date === '2027-12-31';
    byId('focusInput').value = habit.focus;
    byId('focusDone').checked = habit.focusDone;
    byId('notesInput').value = habit.notes;
    byId('sleepInput').value = habit.sleep;
    byId('walkInput').value = habit.walk || '';
    byId('workoutDone').checked = habit.workout;
    byId('waterSummary').textContent = `${habit.water} / ${state.targets.water} cups`;
    byId('walkSummary').textContent = `${habit.walk} / ${state.targets.walk} min`;
    byId('waterProgress').style.width = `${Math.min(100, (habit.water / state.targets.water) * 100)}%`;
    byId('sleepProgress').style.width = `${Math.min(100, (Number(habit.sleep || 0) / state.targets.sleep) * 100)}%`;
    byId('walkProgress').style.width = `${Math.min(100, (habit.walk / state.targets.walk) * 100)}%`;
    const score = calculateScore(habit);
    byId('scoreValue').textContent = score;
    byId('scoreRing').setAttribute('aria-label', `Daily score ${score} out of 100`);
    byId('scoreLabel').textContent = score === 0 ? 'A fresh start' : score >= 80 ? 'Look at you go' : score >= 40 ? 'Steady progress' : 'One step at a time';
    renderTasks(date);
    renderEvents(date);
    renderDayGoals(date);
    byId('scheduleDateCaption').textContent = date === SCHOOL_START ? 'First day of school' : formatShortDate(date);
    const schoolVisible = hasSchoolTemplate() && isSchoolDate(date);
    byId('schoolOffWrap').hidden = !schoolVisible;
    byId('schoolOff').checked = Boolean(state.schoolOff[date]);
    renderMiniCalendar();
    renderSideDrivingStats();
  }

  // Days left in 2027, counting from real today (not the planner's selected day).
  function renderCountdown() {
    const numberEl = byId('daysLeftNumber');
    if (!numberEl) return;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yearStart = new Date(YEAR, 0, 1);
    const yearEnd = new Date(YEAR, 11, 31);
    const dayMs = 24 * 60 * 60 * 1000;
    const calendarDay = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
    let daysLeft;
    let label;
    if (today < yearStart) {
      const untilStart = Math.round((calendarDay(yearStart) - calendarDay(today)) / dayMs);
      daysLeft = 365;
      label = `${untilStart} ${untilStart === 1 ? 'day' : 'days'} until 2027 begins`;
    } else if (today > yearEnd) {
      daysLeft = 0;
      label = '2027 is in the books';
    } else {
      daysLeft = Math.round((calendarDay(yearEnd) - calendarDay(today)) / dayMs) + 1; // today still counts
      label = `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left in 2027`;
    }
    numberEl.textContent = String(daysLeft);
    byId('countdownDetail').textContent = label;
    const totalDays = 365; // 2027 is not a leap year
    const elapsed = today < yearStart ? 0 : today > yearEnd ? totalDays : totalDays - daysLeft;
    const percent = Math.min(100, Math.max(0, Math.round((elapsed / totalDays) * 100)));
    byId('countdownProgressBar').style.width = `${percent}%`;
    byId('countdownSub').textContent = today < yearStart
      ? 'The year starts January 1 — your planner is ready when you are.'
      : today > yearEnd
        ? 'Every day you planned in 2027 still counts here.'
        : `${percent}% of the year gone · ${formatShortDate(state.selectedDate)} in your planner`;
  }

  // "Goals met today" list for the daily view, with a note box per goal.
  function renderDayGoals(date) {
    const listEl = byId('dayGoalsList');
    if (!listEl) return;
    const metCount = state.goals.filter((goal) => goal.dailyMet && goal.dailyMet[date]).length;
    byId('dayGoalsCount').textContent = `${metCount} met`;
    byId('dayGoalsEmpty').hidden = state.goals.length > 0;
    listEl.innerHTML = state.goals.map((goal) => {
      const met = Boolean(goal.dailyMet && goal.dailyMet[date]);
      const note = goal.notes && goal.notes[date] ? String(goal.notes[date]) : '';
      const key = goalPeriodKey(goal, date);
      const progress = positive(goal.progressByPeriod && goal.progressByPeriod[key], 0);
      return `<article class="day-goal ${met ? 'is-met' : ''}" data-id="${escapeHtml(goal.id)}">
        <div class="day-goal-top">
          <span class="day-goal-check" aria-hidden="true">${met ? '✓' : ''}</span>
          <div class="day-goal-copy">
            <strong>${escapeHtml(goal.name)}</strong>
            <small>${progress} / ${goal.target} ${escapeHtml(goal.unit)} · ${escapeHtml(goalPeriodLabel(goal, date))}</small>
          </div>
          <button type="button" class="button ${met ? 'button-outline' : 'button-dark'} day-goal-toggle" data-day-goal-action="toggle" aria-pressed="${met}">${met ? 'Met today ✓' : 'Mark met today'}</button>
        </div>
        <label class="visually-hidden" for="note-${escapeHtml(goal.id)}">Note for ${escapeHtml(goal.name)} on ${escapeHtml(formatShortDate(date))}</label>
        <textarea class="day-goal-note" id="note-${escapeHtml(goal.id)}" rows="2" maxlength="300" data-day-goal-note placeholder="A quick note about this goal today…">${escapeHtml(note)}</textarea>
      </article>`;
    }).join('');
  }

  function renderDashboard() {
    const date = state.selectedDate;
    const habit = habitFor(date);
    const tasks = Array.isArray(state.tasks[date]) ? state.tasks[date] : [];
    const openTasks = tasks.filter((task) => !task.done);
    const events = dayEvents(date);
    const driving = sumDriving();
    byId('dashboardDateLabel').textContent = dateFromISO(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    byId('dashboardPreviousDay').disabled = date === '2027-01-01';
    byId('dashboardNextDay').disabled = date === '2027-12-31';
    byId('dashTaskSummary').textContent = `${tasks.filter((task) => task.done).length} / ${tasks.length}`;
    byId('dashEventSummary').textContent = String(events.length);
    byId('dashDrivingSummary').textContent = formatHours(driving.day + driving.night);
    byId('dashboardFocusText').textContent = habit.focus.trim() || 'Choose one thing to focus on.';
    byId('dashboardFocusStatus').textContent = habit.focusDone ? 'Focus progress checked off — nice work.' : 'A small next step is enough.';
    byId('dashWaterCheck').textContent = `${habit.water} / ${state.targets.water}`;
    byId('dashSleepCheck').textContent = habit.sleep === '' ? '— hrs' : `${habit.sleep} hrs`;
    byId('dashMoveCheck').textContent = `${habit.walk} min`;
    byId('dashWorkoutCheck').textContent = habit.workout ? 'Done' : 'Not yet';

    const agenda = byId('dashboardAgendaList');
    byId('dashboardAgendaCount').textContent = `${events.length} ${events.length === 1 ? 'item' : 'items'}`;
    byId('dashboardAgendaEmpty').hidden = events.length > 0;
    agenda.innerHTML = events.slice(0, 4).map((event) => `
      <div class="dashboard-agenda-item"><span class="agenda-time">${escapeHtml(timeLabel(event.time) || 'Anytime')}</span><i class="agenda-line ${escapeHtml(event.category || 'personal')}"></i><strong>${escapeHtml(event.title)}</strong><small>${escapeHtml(CATEGORY_NAMES[event.category] || 'Personal')}</small></div>`).join('');

    const taskList = byId('dashboardTasksPreview');
    byId('dashboardTaskCount').textContent = `${openTasks.length} open`;
    byId('dashboardTasksEmpty').hidden = openTasks.length > 0;
    taskList.innerHTML = openTasks.slice(0, 3).map((task) => `<div class="dashboard-task-row"><span class="task-mini-check" aria-hidden="true"></span><strong>${escapeHtml(task.text)}</strong></div>`).join('');

    const goals = state.goals.slice(0, 3);
    byId('dashboardGoalsEmpty').hidden = goals.length > 0;
    byId('dashboardGoalsPreview').innerHTML = goals.map((goal) => {
      const key = goalPeriodKey(goal, date);
      const progress = positive(goal.progressByPeriod && goal.progressByPeriod[key], 0);
      const percent = Math.min(100, Math.round((progress / goal.target) * 100));
      return `<article class="dashboard-goal"><div class="dashboard-goal-copy"><strong>${escapeHtml(goal.name)}</strong><small>${progress} / ${goal.target} ${escapeHtml(goal.unit)}</small></div><span class="dashboard-goal-percent">${percent}%</span><div class="dashboard-goal-track"><span style="width:${percent}%"></span></div></article>`;
    }).join('');

    const selected = dateFromISO(date);
    const weekStart = new Date(selected);
    weekStart.setDate(selected.getDate() - mondayFirstIndex(selected.getDay()));
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    const shortRange = (value) => value.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    byId('dashboardWeekCaption').textContent = `${shortRange(weekStart)} — ${shortRange(weekEnd)}`;
    byId('dashboardPulseGrid').innerHTML = Array.from({ length: 7 }, (_, index) => {
      const day = new Date(weekStart);
      day.setDate(weekStart.getDate() + index);
      const inYear = dateInYear(day);
      const dayString = isoDate(day);
      const weekHabit = state.habits[dayString] || { focusDone: false, water: 0, sleep: '', walk: 0, workout: false };
      const score = inYear ? calculateScore(weekHabit) : 0;
      const label = day.toLocaleDateString('en-US', { weekday: 'short' });
      return `<div class="pulse-day" aria-label="${label} ${day.getDate()}, check-in score ${score}"><div class="pulse-bar-shell"><span class="pulse-bar-fill" style="height:${score}%"></span><i></i></div><small>${label}</small><strong>${inYear ? score : '—'}</strong></div>`;
    }).join('');
  }

  function renderTasks(date) {
    const tasks = Array.isArray(state.tasks[date]) ? state.tasks[date] : [];
    const completed = tasks.filter((task) => task.done).length;
    byId('taskCount').textContent = `${completed} / ${tasks.length}`;
    byId('taskEmpty').hidden = tasks.length > 0;
    byId('taskList').innerHTML = tasks.map((task) => `
      <li class="task-row ${task.done ? 'is-done' : ''}" data-id="${escapeHtml(task.id)}">
        <button type="button" class="task-toggle ${task.done ? 'done' : ''}" data-task-action="toggle" aria-label="${task.done ? 'Mark incomplete' : 'Mark complete'}">${task.done ? '✓' : ''}</button>
        <span class="task-text">${escapeHtml(task.text)}</span>
        <button type="button" class="delete-button" data-task-action="delete" aria-label="Delete task">×</button>
      </li>`).join('');
  }

  function renderEvents(date) {
    const events = dayEvents(date);
    byId('eventEmpty').hidden = events.length > 0;
    byId('eventList').innerHTML = events.map((event) => `
      <li class="event-row" data-id="${escapeHtml(event.id)}">
        <span class="event-time">${escapeHtml(timeLabel(event.time))}</span>
        <span class="event-color ${escapeHtml(event.category || 'personal')}"></span>
        <span class="event-details"><strong>${escapeHtml(event.title)}</strong><small>${escapeHtml(CATEGORY_NAMES[event.category] || 'Personal')}${event.isSchoolTemplate ? ' · weekday template' : ''}</small></span>
        <span class="event-duration">${escapeHtml(durationLabel(event.duration))}</span>
        ${event.isSchoolTemplate ? '<span></span>' : '<button type="button" class="delete-button" data-event-action="delete" aria-label="Remove scheduled item">×</button>'}
      </li>`).join('');
  }

  function calendarHasItems(dateString) {
    return (Array.isArray(state.events[dateString]) && state.events[dateString].length > 0) || Boolean(schoolEventFor(dateString));
  }

  function renderMiniCalendar() {
    const month = state.month;
    byId('miniMonthTitle').textContent = monthTitle(month);
    const { year, monthIndex } = monthBounds(month);
    const first = new Date(year, monthIndex, 1, 12);
    const leading = mondayFirstIndex(first.getDay());
    let markup = '';
    for (let index = 0; index < 42; index += 1) {
      const dayNumber = index - leading + 1;
      const date = new Date(year, monthIndex, dayNumber, 12);
      const dateString = isoDate(date);
      const inMonth = date.getMonth() === monthIndex;
      const canSelect = dateInYear(date);
      const isSelected = dateString === state.selectedDate;
      const hasEvent = canSelect && calendarHasItems(dateString);
      const classes = ['mini-day', !inMonth ? 'outside' : '', isSelected ? 'selected' : '', hasEvent ? 'has-event' : ''].filter(Boolean).join(' ');
      markup += `<button type="button" class="${classes}" data-date="${dateString}" ${canSelect ? '' : 'disabled'} aria-label="${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}${isSelected ? ', selected' : ''}">${date.getDate()}</button>`;
    }
    byId('miniCalendarGrid').innerHTML = markup;
    byId('dashboardCalendarGrid').innerHTML = markup;
    byId('dashboardMonthTitle').textContent = monthTitle(month);
    byId('miniPrevMonth').disabled = month === '2027-01';
    byId('miniNextMonth').disabled = month === '2027-12';
    byId('dashboardPrevMonth').disabled = month === '2027-01';
    byId('dashboardNextMonth').disabled = month === '2027-12';
  }

  function renderFullCalendar() {
    const month = state.month;
    byId('calendarMonthTitle').textContent = monthTitle(month);
    const { year, monthIndex } = monthBounds(month);
    const first = new Date(year, monthIndex, 1, 12);
    const leading = mondayFirstIndex(first.getDay());
    let markup = '';
    for (let index = 0; index < 42; index += 1) {
      const dayNumber = index - leading + 1;
      const date = new Date(year, monthIndex, dayNumber, 12);
      const dateString = isoDate(date);
      const inMonth = date.getMonth() === monthIndex;
      const canSelect = dateInYear(date);
      const isSelected = dateString === state.selectedDate;
      const isSchoolStart = dateString === SCHOOL_START;
      const schoolEvent = schoolEventFor(dateString);
      const userEvents = Array.isArray(state.events[dateString]) ? state.events[dateString] : [];
      const allEvents = [...(schoolEvent ? [schoolEvent] : []), ...userEvents];
      const classes = ['calendar-cell', !inMonth ? 'outside' : '', !canSelect ? 'outside' : '', isSelected ? 'selected' : '', isSchoolStart ? 'school-start' : ''].filter(Boolean).join(' ');
      const dots = `${schoolEvent ? '<i class="school-mark" title="School"></i>' : ''}${userEvents.length ? '<i title="Planned item"></i>' : ''}`;
      const preview = allEvents.slice(0, 1).map((event) => `<span class="cell-event-preview ${event.category === 'school' ? '' : 'user-event'}">${escapeHtml(event.time ? `${timeLabel(event.time)} ` : '')}${escapeHtml(event.title)}</span>`).join('');
      markup += `<button type="button" class="${classes}" data-date="${dateString}" ${canSelect ? '' : 'disabled'} aria-label="${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}${isSelected ? ', selected' : ''}"><span class="cell-day">${date.getDate()}</span><span class="cell-dots">${dots}</span>${preview}</button>`;
    }
    byId('fullCalendarGrid').innerHTML = markup;
    byId('calendarPrevMonth').disabled = month === '2027-01';
    byId('calendarNextMonth').disabled = month === '2027-12';
    document.querySelectorAll('[data-jump-month]').forEach((chip) => {
      chip.classList.toggle('is-current', chip.dataset.jumpMonth === month);
    });
    const jumpInput = byId('calendarDateJump');
    if (jumpInput) jumpInput.value = state.selectedDate;
    const selectedLine = byId('calendarSelectedLine');
    if (selectedLine) {
      const dayItems = dayEvents(state.selectedDate);
      selectedLine.textContent = `Selected: ${formatLongDate(state.selectedDate)} · ${dayItems.length} ${dayItems.length === 1 ? 'item' : 'items'} planned`;
    }
    byId('schoolStart').value = state.school.start || '';
    byId('schoolEnd').value = state.school.end || '';
    document.querySelectorAll('.weekday-picks input').forEach((input) => { input.checked = state.school.days.includes(Number(input.value)); });
    const schoolStatus = byId('schoolSaveStatus');
    if (!state.school.start && !state.school.end) schoolStatus.textContent = 'The template is optional and editable.';
    else if (!hasSchoolTemplate()) schoolStatus.textContent = 'Add a valid start and end time to show school blocks.';
    else schoolStatus.textContent = `School blocks begin ${formatShortDate(SCHOOL_START)} on selected weekdays.`;
  }

  function renderGoals() {
    byId('goalCount').textContent = `${state.goals.length} ${state.goals.length === 1 ? 'goal' : 'goals'}`;
    byId('goalEmpty').hidden = state.goals.length > 0;
    byId('goalList').innerHTML = state.goals.map((goal) => {
      const key = goalPeriodKey(goal);
      const progress = positive(goal.progressByPeriod && goal.progressByPeriod[key], 0);
      const percent = Math.min(100, Math.round((progress / goal.target) * 100));
      const periodCopy = goal.period === 'week' ? 'Each week' : goal.period === 'month' ? 'Each month' : 'For the year';
      return `<article class="goal-item" data-id="${escapeHtml(goal.id)}">
        <div class="goal-item-top"><div class="goal-name-wrap"><h3>${escapeHtml(goal.name)}</h3><span class="goal-meta">${escapeHtml(periodCopy)} · ${escapeHtml(goalPeriodLabel(goal))}</span></div><span class="goal-progress-value">${progress} / ${goal.target} ${escapeHtml(goal.unit)}</span></div>
        <div class="goal-progress-track"><span style="width:${percent}%"></span></div>
        <div class="goal-item-actions"><span class="goal-meta">${percent >= 100 ? 'Target reached — well done.' : `${percent}% of this target`}</span><span class="goal-action-group"><button type="button" class="goal-progress-button" data-goal-action="minus" aria-label="Reduce goal progress">−</button><button type="button" class="goal-progress-button" data-goal-action="plus" aria-label="Add goal progress">+</button><button type="button" class="delete-button goal-delete" data-goal-action="delete" aria-label="Delete goal">×</button></span></div>
      </article>`;
    }).join('');
    byId('waterTargetInput').value = state.targets.water;
    byId('sleepTargetInput').value = state.targets.sleep;
    byId('walkTargetInput').value = state.targets.walk;
  }

  function renderCarryovers() {
    const items = Array.isArray(state.carryovers) ? state.carryovers : [];
    const toReview = items.filter((item) => item.status === 'review').length;
    byId('carryoverCount').textContent = `${toReview} to review`;
    byId('carryoverEmpty').hidden = items.length > 0;
    byId('carryoverList').innerHTML = items.map((item) => {
      const statusLabel = item.status === 'carried' ? 'Added to 2027 goals' : item.status === 'set-aside' ? 'Set aside' : 'Still deciding';
      let actions = '';
      if (item.status === 'review') {
        actions = `<button type="button" class="button button-dark carryover-action" data-carry-action="carry">Carry into 2027 goals</button><button type="button" class="button button-quiet carryover-action" data-carry-action="set-aside">Set aside</button>`;
      } else if (item.status === 'carried') {
        actions = `<button type="button" class="button button-quiet carryover-action" data-carry-action="undo">Undo carry-forward</button>`;
      } else {
        actions = `<button type="button" class="button button-quiet carryover-action" data-carry-action="restore">Bring back to review</button>`;
      }
      return `<article class="carryover-item status-${escapeHtml(item.status)}" data-id="${escapeHtml(item.id)}">
        <div class="carryover-item-copy"><strong>${escapeHtml(item.title)}</strong><span class="carryover-status">${escapeHtml(statusLabel)}</span></div>
        <div class="carryover-actions">${actions}<button type="button" class="delete-button carryover-delete" data-carry-action="delete" aria-label="Remove carry-over">×</button></div>
      </article>`;
    }).join('');
  }

  function sumDriving() {
    return state.drives.reduce((totals, drive) => {
      totals.day += positive(drive.day, 0);
      totals.night += positive(drive.night, 0);
      return totals;
    }, { day: 0, night: 0 });
  }

  function renderSideDrivingStats() {
    const totals = sumDriving();
    byId('sideDrivingTotal').textContent = formatHours(totals.day + totals.night);
    byId('sideDayHours').textContent = formatHours(totals.day);
    byId('sideNightHours').textContent = formatHours(totals.night);
  }

  function formatHours(value) { return Number(value || 0).toFixed(2).replace(/\.00$/, ''); }

  function renderDriving() {
    const totals = sumDriving();
    byId('driveTotalLarge').textContent = formatHours(totals.day + totals.night);
    byId('driveDayLarge').textContent = formatHours(totals.day);
    byId('driveNightLarge').textContent = formatHours(totals.night);
    byId('driveCount').textContent = `${state.drives.length} ${state.drives.length === 1 ? 'session' : 'sessions'}`;
    byId('driveEmpty').hidden = state.drives.length > 0;
    const drives = [...state.drives].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    byId('driveLogList').innerHTML = drives.map((drive) => `
      <article class="drive-log-item" data-id="${escapeHtml(drive.id)}">
        <span class="drive-date">${escapeHtml(formatShortDate(drive.date))}${drive.note ? `<small>${escapeHtml(drive.note)}</small>` : ''}</span>
        <span class="drive-hours"><strong>${formatHours(drive.day)}h</strong><small>day</small></span>
        <span class="drive-hours night"><strong>${formatHours(drive.night)}h</strong><small>night</small></span>
        <button type="button" class="delete-button" data-drive-action="delete" aria-label="Delete driving session">×</button>
      </article>`).join('');
    byId('driveDate').value = state.selectedDate;
  }

  function renderAll() {
    renderDay();
    renderDashboard();
    renderCountdown();
    renderSavings();
    renderFullCalendar();
    renderGoals();
    renderCarryovers();
    renderDriving();
    if (loadGoogleConfig().token && googleRequestedMonth !== state.month) googleLoadEvents();
  }

  // Friday savings challenge: $5–$260 in $5 increments, stored only in
  // this browser's planner state (state.savings, included in backups).
  const SAVINGS_FRIDAYS = (() => {
    const fridays = [];
    const first = new Date(YEAR, 0, 1, 12);
    const offset = (5 - first.getDay() + 7) % 7; // days until the first Friday
    first.setDate(first.getDate() + offset);
    for (let day = new Date(first); day.getFullYear() === YEAR; day.setDate(day.getDate() + 7)) {
      fridays.push(isoDate(day));
    }
    return fridays;
  })();

  function savingsTotal() {
    return (Array.isArray(state.savings) ? state.savings : []).reduce((sum, item) => sum + positive(item.amount, 0), 0);
  }

  function nextSavingsFriday() {
    const today = isoDate(new Date());
    const upcoming = SAVINGS_FRIDAYS.find((friday) => friday >= today);
    return upcoming || SAVINGS_FRIDAYS[SAVINGS_FRIDAYS.length - 1] || '2027-01-01';
  }

  function formatMoney(value) {
    const amount = positive(value, 0);
    return `$${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;
  }

  function renderSavings() {
    const totalEl = byId('savingsTotal');
    if (!totalEl) return;
    const entries = Array.isArray(state.savings) ? state.savings : [];
    const total = savingsTotal();
    const markedFridays = new Set(entries.map((item) => item.date));
    const count = markedFridays.size;
    const nextFriday = nextSavingsFriday();
    const challengeEnded = isoDate(new Date()) > '2027-12-31';
    const nextEntry = entries.find((item) => item.date === nextFriday);
    const fridayLabel = (value) => dateFromISO(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    totalEl.textContent = formatMoney(total);
    const miniDetail = byId('savingsMiniDetail');
    if (miniDetail) {
      miniDetail.textContent = challengeEnded
        ? 'The 2027 challenge is complete.'
        : nextEntry
          ? `${formatMoney(nextEntry.amount)} saved for Friday, ${fridayLabel(nextFriday)}`
          : `Next up: Friday, ${fridayLabel(nextFriday)} — choose $5–$260`;
    }
    byId('savingsTotalMain').textContent = formatMoney(total);
    byId('savingsTotalSub').textContent = `${count} ${count === 1 ? 'Friday' : 'Fridays'} saved · ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`;
    byId('savingsWeekCount').textContent = `${count} of ${SAVINGS_FRIDAYS.length} Fridays`;
    byId('savingsThisFriday').textContent = challengeEnded ? 'Complete' : nextEntry ? `${formatMoney(nextEntry.amount)} saved ✓` : '$5–$260';
    byId('savingsThisFridaySub').textContent = challengeEnded ? '2027 has ended' : nextEntry
      ? `for Friday, ${fridayLabel(nextFriday)}`
      : `choose an amount for ${fridayLabel(nextFriday)}`;
    byId('savingsProgressBar').style.width = `${SAVINGS_FRIDAYS.length ? Math.min(100, Math.round((count / SAVINGS_FRIDAYS.length) * 100)) : 0}%`;

    const dateInput = byId('savingsDate');
    if (dateInput && !dateInput.value) dateInput.value = nextFriday;

    const sorted = [...entries].sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.id).localeCompare(String(a.id)));
    byId('savingsEmpty').hidden = sorted.length > 0;
    byId('savingsList').innerHTML = sorted.map((item) => `
      <article class="savings-item" data-id="${escapeHtml(item.id)}">
        <span class="savings-item-check" aria-hidden="true">✓</span>
        <span class="savings-item-copy">
          <strong>${formatMoney(item.amount)} saved</strong>
          <small>${escapeHtml(formatShortDate(item.date))}${item.note ? ` · ${escapeHtml(item.note)}` : ''}</small>
        </span>
        <button type="button" class="delete-button" data-savings-action="delete" aria-label="Remove this Friday savings entry">×</button>
      </article>`).join('');
  }

  function bindSavings() {
    const form = byId('savingsForm');
    if (!form) return;
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const date = byId('savingsDate').value;
      const amount = Number(byId('savingsAmount').value);
      if (!isValidDate(date)) {
        showToast('Pick a Friday in 2027 first.');
        return;
      }
      const dayOfWeek = dateFromISO(date).getDay();
      if (dayOfWeek !== 5) {
        showToast('That date is not a Friday — the challenge is for Fridays. Pick the Friday of that week.');
        return;
      }
      if (!Number.isInteger(amount) || amount < 5 || amount > 260 || amount % 5 !== 0) {
        showToast('Choose $5 to $260 in $5 increments.');
        return;
      }
      if (!Array.isArray(state.savings)) state.savings = [];
      const existing = state.savings.find((item) => item.date === date);
      if (existing) {
        existing.amount = amount;
        existing.note = byId('savingsNote').value.trim().slice(0, 120);
        showToast(`Updated ${formatShortDate(date)} to ${formatMoney(amount)}.`);
      } else {
        state.savings.push({ id: makeId(), date, amount, note: byId('savingsNote').value.trim().slice(0, 120) });
        showToast(`Recorded ${formatMoney(amount)} for ${formatShortDate(date)}. Nice work.`);
      }
      byId('savingsNote').value = '';
      saveState();
      renderSavings();
    });
    byId('savingsList').addEventListener('click', (event) => {
      const button = event.target.closest('[data-savings-action="delete"]');
      if (!button) return;
      const card = button.closest('[data-id]');
      if (!card) return;
      state.savings = (Array.isArray(state.savings) ? state.savings : []).filter((item) => item.id !== card.dataset.id);
      saveState();
      renderSavings();
      showToast('Friday savings entry removed.');
    });
  }

  function updateHabitInput(field, value) {
    const habit = habitFor(state.selectedDate);
    habit[field] = value;
    saveState();
    renderDay();
  }

  function addMonths(month, delta) {
    const [year, monthNum] = month.split('-').map(Number);
    const newDate = new Date(year, monthNum - 1 + delta, 1, 12);
    if (newDate.getFullYear() !== YEAR) return month;
    return `${YEAR}-${String(newDate.getMonth() + 1).padStart(2, '0')}`;
  }

  function addDaysToSelected(delta) {
    const next = dateFromISO(state.selectedDate);
    next.setDate(next.getDate() + delta);
    const clamped = clampDate(next);
    setSelectedDate(isoDate(clamped));
  }

  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function backupPayload() {
    return JSON.stringify({ app: 'Daybook 2027', exportedAt: new Date().toISOString(), data: state }, null, 2);
  }

  function exportBackup() {
    downloadFile('daybook-2027-backup.json', backupPayload(), 'application/json');
    showToast('Planner backup downloaded.');
  }

  async function saveBackupToPhone() {
    const content = backupPayload();
    const file = new File([content], 'daybook-2027-backup.json', { type: 'application/json' });
    let canShareFile = false;
    try {
      canShareFile = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
    } catch (error) {
      canShareFile = false;
    }
    if (typeof navigator.share === 'function' && canShareFile) {
      try {
        await navigator.share({
          title: 'Daybook 2027 backup',
          text: 'Choose Save to Files or Downloads to keep a copy of your planner backup.',
          files: [file]
        });
        showToast('Phone backup share action complete.');
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
      }
    }
    downloadFile('daybook-2027-backup.json', content, 'application/json');
    showToast('Backup downloaded. Keep it in Files or Downloads on your phone.');
  }

  function icsEscape(value) {
    return String(value).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  }
  function icsDateTime(dateString, time) {
    return `${dateString.replace(/-/g, '')}T${String(time || '09:00').replace(':', '')}00`;
  }
  function exportMonthCalendar() {
    const month = state.month;
    const { year, monthIndex, days } = monthBounds(month);
    const items = [];
    for (let day = 1; day <= days; day += 1) {
      const date = `${YEAR}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      dayEvents(date).forEach((event) => {
        if (!event.time) return;
        const startMinutes = Number(event.time.slice(0, 2)) * 60 + Number(event.time.slice(3, 5));
        const duration = Math.max(5, Number(event.duration) || 60);
        const endMinutes = startMinutes + duration;
        const endDate = new Date(YEAR, monthIndex, day, 12);
        endDate.setDate(endDate.getDate() + Math.floor(endMinutes / 1440));
        const endClock = endMinutes % 1440;
        const endTime = `${String(Math.floor(endClock / 60)).padStart(2, '0')}:${String(endClock % 60).padStart(2, '0')}`;
        items.push({ event, date, endDate: isoDate(endDate), endTime });
      });
    }
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Daybook//2027 Planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
    items.forEach(({ event, date, endDate, endTime }) => {
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${event.id}-${date}@daybook2027.local`);
      lines.push(`DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`);
      lines.push(`DTSTART:${icsDateTime(date, event.time)}`);
      lines.push(`DTEND:${icsDateTime(endDate, endTime)}`);
      lines.push(`SUMMARY:${icsEscape(event.title)}`);
      lines.push(`CATEGORIES:${icsEscape(CATEGORY_NAMES[event.category] || 'Personal')}`);
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    downloadFile(`daybook-${month}.ics`, `${lines.join('\r\n')}\r\n`, 'text/calendar;charset=utf-8');
    showToast(items.length ? `Exported ${items.length} calendar ${items.length === 1 ? 'item' : 'items'}.` : 'No timed items in this month yet.');
  }

  function bindEvents() {
    document.querySelectorAll('.nav-link').forEach((button) => button.addEventListener('click', () => setView(button.dataset.view)));
    document.querySelectorAll('[data-go-view]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.goView)));
    byId('dashboardPreviousDay').addEventListener('click', () => addDaysToSelected(-1));
    byId('dashboardNextDay').addEventListener('click', () => addDaysToSelected(1));
    byId('dashboardPrevMonth').addEventListener('click', () => { state.month = addMonths(state.month, -1); saveState(); renderAll(); });
    byId('dashboardNextMonth').addEventListener('click', () => { state.month = addMonths(state.month, 1); saveState(); renderAll(); });
    byId('dashboardOpenCalendar').addEventListener('click', () => setView('calendar'));
    byId('previousDay').addEventListener('click', () => addDaysToSelected(-1));
    byId('nextDay').addEventListener('click', () => addDaysToSelected(1));
    byId('miniPrevMonth').addEventListener('click', () => { state.month = addMonths(state.month, -1); saveState(); renderAll(); });
    byId('miniNextMonth').addEventListener('click', () => { state.month = addMonths(state.month, 1); saveState(); renderAll(); });
    byId('calendarPrevMonth').addEventListener('click', () => { state.month = addMonths(state.month, -1); saveState(); renderAll(); });
    byId('calendarNextMonth').addEventListener('click', () => { state.month = addMonths(state.month, 1); saveState(); renderAll(); });
    byId('openFullCalendar').addEventListener('click', () => { state.month = state.selectedDate.slice(0, 7); saveState(); setView('calendar'); });
    byId('exportICS').addEventListener('click', exportMonthCalendar);
    document.querySelectorAll('[data-jump-month]').forEach((chip) => {
      chip.addEventListener('click', () => { state.month = chip.dataset.jumpMonth; saveState(); renderAll(); });
    });
    byId('calendarJumpGo').addEventListener('click', () => {
      const value = byId('calendarDateJump').value;
      if (!isValidDate(value)) { showToast('Pick a date in 2027 first.'); return; }
      setSelectedDate(value);
    });
    byId('dayGoalsList').addEventListener('click', (event) => {
      const button = event.target.closest('[data-day-goal-action="toggle"]');
      if (!button) return;
      const card = button.closest('[data-id]');
      const goal = state.goals.find((item) => item.id === card.dataset.id);
      if (!goal) return;
      if (!goal.dailyMet) goal.dailyMet = {};
      if (!goal.notes) goal.notes = {};
      if (!goal.progressByPeriod) goal.progressByPeriod = {};
      const date = state.selectedDate;
      const wasMet = Boolean(goal.dailyMet[date]);
      goal.dailyMet[date] = !wasMet;
      const key = goalPeriodKey(goal, date);
      goal.progressByPeriod[key] = Math.max(0, positive(goal.progressByPeriod[key], 0) + (wasMet ? -1 : 1));
      saveState();
      renderAll();
      showToast(wasMet ? `Unmarked “${goal.name}” for today.` : `Nice — “${goal.name}” marked met today.`);
    });
    byId('dayGoalsList').addEventListener('input', (event) => {
      const note = event.target.closest('[data-day-goal-note]');
      if (!note) return;
      const card = note.closest('[data-id]');
      const goal = state.goals.find((item) => item.id === card.dataset.id);
      if (!goal) return;
      if (!goal.notes) goal.notes = {};
      goal.notes[state.selectedDate] = note.value.slice(0, 300);
      saveState();
    });
    byId('exportBackup').addEventListener('click', exportBackup);
    byId('phoneBackup').addEventListener('click', saveBackupToPhone);
    byId('importBackupButton').addEventListener('click', () => byId('importBackupInput').click());
    byId('importBackupInput').addEventListener('change', async (event) => {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      try {
        const imported = JSON.parse(await file.text());
        const data = imported.data || imported;
        if (!data || typeof data !== 'object' || !Array.isArray(data.goals) || !Array.isArray(data.drives)) throw new Error('This file does not look like a Daybook backup.');
        if (!window.confirm('Import this backup and replace the planner data saved in this browser?')) return;
        state = normalizeState(data);
        saveState();
        if (byId('driveDate')) byId('driveDate').value = state.selectedDate;
        renderAll();
        showToast('Planner backup imported.');
      } catch (error) {
        showToast(error.message || 'That backup file could not be read.');
      } finally {
        event.target.value = '';
      }
    });

    byId('focusInput').addEventListener('input', (event) => { habitFor(state.selectedDate).focus = event.target.value; saveState(); });
    byId('focusDone').addEventListener('change', (event) => updateHabitInput('focusDone', event.target.checked));
    byId('notesInput').addEventListener('input', (event) => { habitFor(state.selectedDate).notes = event.target.value; saveState(); byId('notesSaved').textContent = 'Saved'; });
    byId('sleepInput').addEventListener('input', (event) => {
      const value = event.target.value;
      habitFor(state.selectedDate).sleep = value === '' ? '' : bounded(Number(value) || 0, 0, 24);
      saveState();
      renderDay();
      byId('sleepInput').focus();
    });
    byId('walkInput').addEventListener('input', (event) => {
      const value = event.target.value;
      habitFor(state.selectedDate).walk = value === '' ? 0 : bounded(Number(value) || 0, 0, 1440);
      saveState();
      renderDay();
      byId('walkInput').focus();
    });
    byId('workoutDone').addEventListener('change', (event) => updateHabitInput('workout', event.target.checked));
    document.querySelectorAll('[data-water]').forEach((button) => button.addEventListener('click', () => {
      const habit = habitFor(state.selectedDate);
      habit.water = bounded(habit.water + (button.dataset.water === 'plus' ? 1 : -1), 0, 99);
      saveState();
      renderDay();
    }));
    byId('schoolOff').addEventListener('change', (event) => {
      state.schoolOff[state.selectedDate] = event.target.checked;
      saveState();
      renderDay();
      renderFullCalendar();
    });

    byId('taskForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const input = byId('taskInput');
      const text = input.value.trim();
      if (!text) return;
      if (!Array.isArray(state.tasks[state.selectedDate])) state.tasks[state.selectedDate] = [];
      state.tasks[state.selectedDate].push({ id: makeId(), text, done: false });
      input.value = '';
      saveState();
      renderTasks(state.selectedDate);
    });
    byId('taskList').addEventListener('click', (event) => {
      const actionButton = event.target.closest('[data-task-action]');
      if (!actionButton) return;
      const row = actionButton.closest('[data-id]');
      const tasks = state.tasks[state.selectedDate] || [];
      const task = tasks.find((item) => item.id === row.dataset.id);
      if (!task) return;
      if (actionButton.dataset.taskAction === 'toggle') task.done = !task.done;
      else state.tasks[state.selectedDate] = tasks.filter((item) => item.id !== task.id);
      saveState();
      renderTasks(state.selectedDate);
    });

    byId('eventForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const title = byId('eventTitle').value.trim();
      const time = byId('eventTime').value;
      if (!title || !time) return;
      if (!Array.isArray(state.events[state.selectedDate])) state.events[state.selectedDate] = [];
      state.events[state.selectedDate].push({
        id: makeId(), title, time,
        duration: bounded(Number(byId('eventDuration').value) || 60, 5, 1440),
        category: byId('eventCategory').value
      });
      byId('eventForm').reset();
      byId('eventDuration').value = 60;
      saveState();
      renderDay();
      renderFullCalendar();
    });
    byId('eventList').addEventListener('click', (event) => {
      const button = event.target.closest('[data-event-action="delete"]');
      if (!button) return;
      const id = button.closest('[data-id]').dataset.id;
      state.events[state.selectedDate] = (state.events[state.selectedDate] || []).filter((item) => item.id !== id);
      saveState();
      renderDay();
      renderFullCalendar();
    });

    byId('schoolForm').addEventListener('submit', (event) => {
      event.preventDefault();
      state.school.start = byId('schoolStart').value;
      state.school.end = byId('schoolEnd').value;
      state.school.days = Array.from(document.querySelectorAll('.weekday-picks input:checked')).map((input) => Number(input.value));
      saveState();
      renderDay();
      renderFullCalendar();
      showToast(hasSchoolTemplate() ? 'School template saved.' : 'School settings saved. Add valid hours to show school blocks.');
    });

    byId('carryoverForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const title = byId('carryoverInput').value.trim();
      if (!title) return;
      state.carryovers.push({ id: makeId(), title, status: 'review', linkedGoalId: null });
      byId('carryoverInput').value = '';
      saveState();
      renderCarryovers();
    });
    byId('carryoverList').addEventListener('click', (event) => {
      const button = event.target.closest('[data-carry-action]');
      if (!button) return;
      const card = button.closest('[data-id]');
      const item = state.carryovers.find((entry) => entry.id === card.dataset.id);
      if (!item) return;
      const action = button.dataset.carryAction;
      const linkedGoal = item.linkedGoalId ? state.goals.find((goal) => goal.id === item.linkedGoalId) : null;
      if (action === 'carry') {
        let goal = linkedGoal || state.goals.find((entry) => entry.sourceCarryOverId === item.id);
        if (!goal) {
          goal = { id: makeId(), name: item.title, target: 1, unit: 'milestone', period: 'year', progressByPeriod: {}, dailyMet: {}, notes: {}, sourceCarryOverId: item.id };
          state.goals.push(goal);
        }
        item.linkedGoalId = goal.id;
        item.status = 'carried';
        showToast('Added to your 2027 goals.');
      } else if (action === 'set-aside') {
        item.status = 'set-aside';
      } else if (action === 'restore') {
        item.status = 'review';
      } else if (action === 'undo') {
        if (linkedGoal && !window.confirm('Undo this carry-forward and remove its linked 2027 goal and progress?')) return;
        if (linkedGoal) state.goals = state.goals.filter((goal) => goal.id !== linkedGoal.id);
        item.linkedGoalId = null;
        item.status = 'review';
      } else if (action === 'delete') {
        const message = linkedGoal
          ? 'Remove this carry-over and its linked 2027 goal and progress?'
          : 'Remove this carry-over from the review list?';
        if (!window.confirm(message)) return;
        if (linkedGoal) state.goals = state.goals.filter((goal) => goal.id !== linkedGoal.id);
        state.carryovers = state.carryovers.filter((entry) => entry.id !== item.id);
      }
      saveState();
      renderCarryovers();
      renderGoals();
    });

    byId('goalForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const name = byId('goalName').value.trim();
      const unit = byId('goalUnit').value.trim();
      if (!name || !unit) return;
      state.goals.push({ id: makeId(), name, target: bounded(Number(byId('goalTarget').value) || 1, 1, 999), unit, period: byId('goalPeriod').value, progressByPeriod: {}, dailyMet: {}, notes: {} });
      byId('goalForm').reset();
      byId('goalTarget').value = 3;
      byId('goalUnit').value = 'sessions';
      saveState();
      renderGoals();
    });
    byId('goalList').addEventListener('click', (event) => {
      const button = event.target.closest('[data-goal-action]');
      if (!button) return;
      const card = button.closest('[data-id]');
      const goal = state.goals.find((item) => item.id === card.dataset.id);
      if (!goal) return;
      if (button.dataset.goalAction === 'delete') {
        if (!window.confirm(`Delete “${goal.name}” and its progress history?`)) return;
        const carryover = goal.sourceCarryOverId ? state.carryovers.find((item) => item.id === goal.sourceCarryOverId) : null;
        if (carryover) {
          carryover.status = 'review';
          carryover.linkedGoalId = null;
        }
        state.goals = state.goals.filter((item) => item.id !== goal.id);
      } else {
        const key = goalPeriodKey(goal);
        if (!goal.progressByPeriod) goal.progressByPeriod = {};
        const current = positive(goal.progressByPeriod[key], 0);
        goal.progressByPeriod[key] = Math.max(0, current + (button.dataset.goalAction === 'plus' ? 1 : -1));
      }
      saveState();
      renderGoals();
    });
    [['waterTargetInput', 'water', 1, 30], ['sleepTargetInput', 'sleep', 1, 24], ['walkTargetInput', 'walk', 1, 180]].forEach(([id, key, min, max]) => {
      byId(id).addEventListener('change', (event) => {
        state.targets[key] = bounded(Number(event.target.value) || (key === 'water' ? 8 : key === 'sleep' ? 8 : 20), min, max);
        event.target.value = state.targets[key];
        saveState();
        renderDay();
      });
    });

    byId('driveForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const date = byId('driveDate').value;
      const day = bounded(Number(byId('driveDayInput').value) || 0, 0, 24);
      const night = bounded(Number(byId('driveNightInput').value) || 0, 0, 24);
      if (!isValidDate(date) || day + night <= 0) {
        showToast('Choose a 2027 date and enter at least some practice time.');
        return;
      }
      state.drives.push({ id: makeId(), date, day, night, note: byId('driveNote').value.trim(), createdAt: new Date().toISOString() });
      byId('driveDayInput').value = '0';
      byId('driveNightInput').value = '0';
      byId('driveNote').value = '';
      saveState();
      renderDriving();
      renderSideDrivingStats();
      showToast('Driving session saved.');
    });
    byId('driveLogList').addEventListener('click', (event) => {
      const button = event.target.closest('[data-drive-action="delete"]');
      if (!button) return;
      const id = button.closest('[data-id]').dataset.id;
      state.drives = state.drives.filter((drive) => drive.id !== id);
      saveState();
      renderDriving();
      renderSideDrivingStats();
    });
    byId('miniCalendarGrid').addEventListener('click', (event) => {
      const button = event.target.closest('[data-date]');
      if (button && !button.disabled) setSelectedDate(button.dataset.date);
    });
    byId('dashboardCalendarGrid').addEventListener('click', (event) => {
      const button = event.target.closest('[data-date]');
      if (button && !button.disabled) setSelectedDate(button.dataset.date);
    });
    byId('fullCalendarGrid').addEventListener('click', (event) => {
      const button = event.target.closest('[data-date]');
      if (button && !button.disabled) {
        setSelectedDate(button.dataset.date);
        setView('day');
      }
    });
    byId('resetThisYear').addEventListener('click', () => {
      if (!window.confirm('Reset all Daybook planner data saved in this browser? Export a backup first if you may need it later.')) return;
      state = defaults();
      saveState();
      setView('day');
      showToast('Planner reset. Your 2027 plan is fresh.');
    });
  }

  /* Home Assistant (Matter lights via HA light entities).
     Config lives ONLY in this browser's localStorage under its own key.
     No token is ever in source files, commits, or the exported planner backup. */
  const HA_KEY = 'daybook-home-assistant-v1';
  let haLights = [];

  function loadHaConfig() {
    try {
      const raw = localStorage.getItem(HA_KEY);
      if (!raw) return null;
      const cfg = JSON.parse(raw);
      return cfg && cfg.baseUrl && cfg.token ? { baseUrl: String(cfg.baseUrl).replace(/\/+$/, ''), token: String(cfg.token) } : null;
    } catch (error) { return null; }
  }
  function saveHaConfig(cfg) {
    try { localStorage.setItem(HA_KEY, JSON.stringify(cfg)); } catch (error) { /* private mode */ }
  }
  function clearHaConfig() {
    try { localStorage.removeItem(HA_KEY); } catch (error) { /* ignore */ }
  }
  function haSetStatus(message, kind) {
    const el = byId('haStatus');
    if (!el) return;
    el.textContent = message;
    el.className = 'ha-status' + (kind ? ` is-${kind}` : '');
    const pill = byId('haConnectionPill');
    if (pill) pill.textContent = kind === 'ok' ? 'Connected' : kind === 'error' ? 'Connection problem' : 'Not connected';
  }
  async function haRequest(cfg, path, options = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      return await fetch(`${cfg.baseUrl}${path}`, {
        ...options,
        signal: controller.signal,
        headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json', ...(options.headers || {}) }
      });
    } finally { clearTimeout(timer); }
  }
  function haFriendlyError(error, cfg) {
    if (error && error.name === 'AbortError') return 'Home Assistant took too long to respond. Check the URL and your connection, then try Refresh.';
    if (cfg && location.protocol === 'https:' && !cfg.baseUrl.startsWith('https:')) {
      return 'This dashboard is served over HTTPS, so the browser blocks plain HTTP Home Assistant addresses (like http://192.168…). Use an HTTPS Home Assistant address — Home Assistant Cloud or your own HTTPS proxy.';
    }
    return 'Could not reach Home Assistant from this browser. Check the URL, make sure Home Assistant is online, and that it allows access from this site (CORS). If you use a local http:// address, switch to an HTTPS address such as Home Assistant Cloud.';
  }
  function haRenderLights() {
    const wrap = byId('haLights');
    if (!wrap) return;
    wrap.innerHTML = '';
    haLights.forEach((light) => {
      const on = light.state === 'on';
      const card = document.createElement('article');
      card.className = 'ha-light-card' + (on ? ' is-on' : '');
      card.dataset.entityId = light.entity_id;
      const name = (light.attributes && light.attributes.friendly_name) || light.entity_id;
      card.innerHTML = `<div class="ha-light-top"><span class="ha-light-icon" aria-hidden="true">◐</span><span class="ha-light-name"><strong></strong><small></small></span><span class="ha-light-state">${on ? 'On' : 'Off'}</span></div><div class="ha-light-controls"><button type="button" class="button ${on ? 'button-outline' : 'button-dark'}" data-ha-action="turn_on" ${on ? 'disabled' : ''}>Turn on</button><button type="button" class="button ${on ? 'button-dark' : 'button-outline'}" data-ha-action="turn_off" ${on ? '' : 'disabled'}>Turn off</button></div>`;
      card.querySelector('.ha-light-name strong').textContent = name;
      card.querySelector('.ha-light-name small').textContent = light.entity_id;
      wrap.appendChild(card);
    });
    byId('haLightCount').textContent = `${haLights.length} ${haLights.length === 1 ? 'light' : 'lights'}`;
    byId('haLightsEmpty').hidden = haLights.length > 0;
  }
  async function haLoadLights(cfg) {
    haSetStatus('Connecting to Home Assistant…');
    const response = await haRequest(cfg, '/api/states');
    if (response.status === 401 || response.status === 403) throw Object.assign(new Error('auth'), { status: response.status });
    if (!response.ok) throw new Error(`Home Assistant returned ${response.status}.`);
    const states = await response.json();
    haLights = (Array.isArray(states) ? states : []).filter((s) => s && typeof s.entity_id === 'string' && s.entity_id.startsWith('light.'));
    haRenderLights();
    haSetStatus(haLights.length ? `Connected — ${haLights.length} light${haLights.length === 1 ? '' : 's'} found, including your Matter lights.` : 'Connected, but Home Assistant has no light entities yet. Matter lights appear here once they are added in Home Assistant.', 'ok');
    byId('haRefresh').disabled = false;
  }
  async function haConnect() {
    const baseUrl = byId('haBaseUrl').value.trim().replace(/\/+$/, '');
    const token = byId('haToken').value.trim();
    if (!baseUrl || !token) { haSetStatus('Enter both your Home Assistant URL and your long-lived access token.', 'error'); return; }
    let parsed;
    try { parsed = new URL(baseUrl); } catch (error) { haSetStatus('That Home Assistant URL does not look valid. Paste the full address, for example https://your-home.ui.nabu.casa', 'error'); return; }
    if (!['http:', 'https:'].includes(parsed.protocol)) { haSetStatus('The Home Assistant URL must start with https:// (or http:// on a local network).', 'error'); return; }
    const cfg = { baseUrl, token };
    saveHaConfig(cfg);
    try { await haLoadLights(cfg); }
    catch (error) {
      if (error.status === 401 || error.status === 403) haSetStatus('Home Assistant rejected that token. Create a fresh long-lived access token in your Home Assistant profile and paste it again.', 'error');
      else haSetStatus(haFriendlyError(error, cfg), 'error');
    }
  }
  async function haToggle(entityId, action) {
    const cfg = loadHaConfig();
    if (!cfg) { haSetStatus('Connect to Home Assistant first.', 'error'); return; }
    try {
      const response = await haRequest(cfg, `/api/services/light/${action}`, { method: 'POST', body: JSON.stringify({ entity_id: entityId }) });
      if (response.status === 401 || response.status === 403) { haSetStatus('Home Assistant rejected that token. Paste a fresh long-lived access token.', 'error'); return; }
      if (!response.ok) { haSetStatus(`Home Assistant could not ${action === 'turn_on' ? 'turn on' : 'turn off'} that light (error ${response.status}).`, 'error'); return; }
      const light = haLights.find((l) => l.entity_id === entityId);
      if (light) light.state = action === 'turn_on' ? 'on' : 'off';
      haRenderLights();
      haSetStatus(`Sent ${action === 'turn_on' ? 'on' : 'off'} to ${entityId}.`, 'ok');
    } catch (error) { haSetStatus(haFriendlyError(error, cfg), 'error'); }
  }
  function haInit() {
    const cfg = loadHaConfig();
    if (cfg) {
      byId('haBaseUrl').value = cfg.baseUrl;
      byId('haToken').value = cfg.token;
      haLoadLights(cfg).catch((error) => {
        if (error.status === 401 || error.status === 403) haSetStatus('Saved token was rejected. Paste a fresh long-lived access token and connect again.', 'error');
        else haSetStatus(haFriendlyError(error, cfg), 'error');
      });
    }
    byId('haForm').addEventListener('submit', (event) => { event.preventDefault(); haConnect(); });
    byId('haRefresh').addEventListener('click', () => {
      const current = loadHaConfig();
      if (!current) { haSetStatus('Connect to Home Assistant first.', 'error'); return; }
      haLoadLights(current).catch((error) => haSetStatus(error.status ? 'Home Assistant rejected that token. Paste a fresh one.' : haFriendlyError(error, current), 'error'));
    });
    byId('haDisconnect').addEventListener('click', () => {
      clearHaConfig();
      haLights = [];
      byId('haToken').value = '';
      byId('haRefresh').disabled = true;
      haRenderLights();
      haSetStatus('Disconnected. Your Home Assistant URL and token were removed from this browser.');
    });
    byId('haLights').addEventListener('click', (event) => {
      const button = event.target.closest('[data-ha-action]');
      if (!button || button.disabled) return;
      const card = button.closest('[data-entity-id]');
      if (card) haToggle(card.dataset.entityId, button.dataset.haAction);
    });
  }

  /* Google Calendar, read-only. Optional and browser-only: the OAuth Client
     ID (public identifier, not a secret) and the access token live only in
     this browser's localStorage. No event is ever created, edited, or
     deleted, and no Google data is published anywhere. */
  const GOOGLE_KEY = 'daybook-google-calendar-v1';
  const GOOGLE_SCOPE = 'https://www.googleapis.com/auth/calendar.events.owned.readonly';
  let googleTokenClient = null;
  let googleEvents = [];
  let googleRequestedMonth = null;
  let googleRequestId = 0;

  function loadGoogleConfig() {
    try {
      const raw = localStorage.getItem(GOOGLE_KEY);
      if (!raw) return { clientId: '', token: '', expiresAt: 0 };
      const cfg = JSON.parse(raw);
      return {
        clientId: String(cfg.clientId || ''),
        token: String(cfg.token || ''),
        expiresAt: Number(cfg.expiresAt) || 0
      };
    } catch (error) { return { clientId: '', token: '', expiresAt: 0 }; }
  }
  function saveGoogleConfig(cfg) {
    try { localStorage.setItem(GOOGLE_KEY, JSON.stringify(cfg)); } catch (error) { /* private mode */ }
  }
  function clearGoogleConfig() {
    try { localStorage.removeItem(GOOGLE_KEY); } catch (error) { /* ignore */ }
  }
  function googleSetStatus(message, kind) {
    const el = byId('googleStatus');
    if (!el) return;
    el.textContent = message;
    el.className = 'google-status' + (kind ? ` is-${kind}` : '');
    const disconnect = byId('googleDisconnect');
    if (disconnect) disconnect.hidden = !loadGoogleConfig().token;
  }
  function renderGoogleEvents() {
    const wrap = byId('googleEventsList');
    if (!wrap) return;
    wrap.innerHTML = googleEvents.map((event) => {
      const when = event.start && event.start.dateTime
        ? new Date(event.start.dateTime).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
        : event.start && event.start.date
          ? formatLongDate(event.start.date)
          : 'No time set';
      return `<div class="google-event-row"><strong>${escapeHtml(event.summary || '(no title)')}</strong><small>${escapeHtml(when)}${event.location ? ` · ${escapeHtml(event.location)}` : ''}</small></div>`;
    }).join('');
    byId('googleEventsEmpty').hidden = !loadGoogleConfig().token || googleEvents.length > 0;
  }
  async function googleLoadEvents() {
    const cfg = loadGoogleConfig();
    const month = state.month;
    const requestId = ++googleRequestId;
    googleRequestedMonth = month;
    googleEvents = [];
    renderGoogleEvents();
    byId('googleEventsEmpty').hidden = true;
    if (!cfg.token) { googleSetStatus('Not connected. The .ics export works without connecting.'); return; }
    if (cfg.expiresAt && Date.now() > cfg.expiresAt) {
      googleSetStatus('Your Google sign-in expired. Tap Connect again to refresh it (read-only).', 'error');
      return;
    }
    googleSetStatus(`Reading your primary Google Calendar for ${monthTitle(month)}…`);
    const [year, monthNumber] = month.split('-').map(Number);
    const timeMin = new Date(year, monthNumber - 1, 1).toISOString();
    const timeMax = new Date(year, monthNumber, 1).toISOString();
    try {
      let pageToken = '';
      const items = [];
      do {
        const params = new URLSearchParams({ singleEvents: 'true', orderBy: 'startTime', maxResults: '250', timeMin, timeMax });
        if (pageToken) params.set('pageToken', pageToken);
        const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`, {
          headers: { Authorization: `Bearer ${cfg.token}` }
        });
        if (requestId !== googleRequestId) return;
        if (response.status === 401) {
          googleSetStatus('Google sign-in expired or was revoked. Tap Connect again (read-only).', 'error');
          return;
        }
        if (!response.ok) throw new Error(`Google returned ${response.status}.`);
        const data = await response.json();
        if (requestId !== googleRequestId) return;
        if (Array.isArray(data.items)) items.push(...data.items);
        pageToken = data.nextPageToken || '';
      } while (pageToken);
      googleEvents = items;
      renderGoogleEvents();
      googleSetStatus(`Connected (read-only) — ${googleEvents.length} Google ${googleEvents.length === 1 ? 'event' : 'events'} in ${monthTitle(month)}.`, 'ok');
    } catch (error) {
      if (requestId !== googleRequestId) return;
      googleSetStatus('Could not read Google Calendar from this browser. Check your connection, then try connecting again.', 'error');
    }
  }
  function googleConnect() {
    const clientId = byId('googleClientId').value.trim();
    if (!clientId.endsWith('.apps.googleusercontent.com')) {
      googleSetStatus('Paste your Google OAuth Client ID first (it ends in .apps.googleusercontent.com). It is stored only in this browser.', 'error');
      return;
    }
    const cfg = loadGoogleConfig();
    saveGoogleConfig({ ...cfg, clientId });
    if (!window.google || !window.google.accounts || !window.google.accounts.oauth2) {
      googleSetStatus('Google sign-in library did not load. Check your connection and tap Connect again.', 'error');
      return;
    }
    googleTokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_SCOPE,
      callback: (response) => {
        if (response.error) {
          googleSetStatus('Google sign-in was cancelled or blocked. You can try again.', 'error');
          return;
        }
        saveGoogleConfig({ clientId, token: response.access_token, expiresAt: Date.now() + (Number(response.expires_in) || 3600) * 1000 });
        googleLoadEvents();
      }
    });
    googleTokenClient.requestAccessToken({ prompt: '' });
  }
  function googleInit() {
    const cfg = loadGoogleConfig();
    if (cfg.clientId) byId('googleClientId').value = cfg.clientId;
    byId('googleClientId').addEventListener('change', (event) => {
      const current = loadGoogleConfig();
      const clientId = event.target.value.trim();
      if (clientId === current.clientId) return;
      ++googleRequestId;
      googleRequestedMonth = null;
      googleEvents = [];
      saveGoogleConfig({ clientId, token: '', expiresAt: 0 });
      renderGoogleEvents();
      googleSetStatus('Client ID updated. Connect to view your Google Calendar.');
    });
    byId('googleConnect').addEventListener('click', googleConnect);
    byId('googleDisconnect').addEventListener('click', () => {
      ++googleRequestId;
      googleRequestedMonth = null;
      clearGoogleConfig();
      googleEvents = [];
      googleTokenClient = null;
      byId('googleClientId').value = '';
      renderGoogleEvents();
      googleSetStatus('Disconnected. Your Google Client ID and sign-in token were removed from this browser.');
    });
    renderGoogleEvents();
    if (cfg.token) googleLoadEvents();
    else googleSetStatus('Not connected. The .ics export works without connecting.');
  }

  bindEvents();
  bindSavings();
  haInit();
  googleInit();
  renderAll();
  setInterval(renderCountdown, 60000);
  setInterval(renderSavings, 60000);
})();
