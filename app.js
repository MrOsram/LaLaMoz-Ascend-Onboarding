(() => {
  'use strict';

  const STORAGE_KEY = 'lalamoz.ascend.onboarding.v1';
  const RESULT_KEY = 'lalamoz.ascend.onboarding.result';
  const screens = [...document.querySelectorAll('[data-screen]')];
  const controls = document.getElementById('controls');
  const progressFill = document.getElementById('progress-fill');
  const progressTrack = document.getElementById('progress-track');
  const progressValue = document.getElementById('progress-value');
  const progressLabel = document.getElementById('progress-label');
  const nextButton = document.getElementById('next-button');
  const skipButton = document.querySelector('[data-action="skip"]');
  const toast = document.getElementById('toast');
  const resumeDialog = document.getElementById('resume-dialog');

  const labels = ['ساخت پروفایل', 'انتخاب حوزه‌ها', 'تعریف هدف', 'تنظیم ریتم', 'زمان مناسب'];
  const areaNames = {
    mind: 'ذهن و یادگیری', body: 'سلامت و بدن', craft: 'کار و ساختن',
    mindset: 'رشد فردی', relations: 'روابط', balance: 'زندگی و تعادل'
  };
  const rhythmNames = { morning: 'صبح', day: 'میانهٔ روز', night: 'شب' };
  const allowedMinutes = new Set([15, 30, 45]);
  const freshState = () => ({ name: '', areas: [], goal: '', minutes: 30, rhythm: 'day', step: 0 });
  let state = freshState();
  let toastTimer = 0;

  function normalizeDraft(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;

    const areas = Array.isArray(value.areas)
      ? [...new Set(value.areas.filter(area => typeof area === 'string' && Object.hasOwn(areaNames, area)))].slice(0, 3)
      : [];
    const requestedStep = Number(value.step);
    const step = Number.isInteger(requestedStep) ? Math.min(5, Math.max(1, requestedStep)) : 1;
    const hasProgress = Boolean((typeof value.name === 'string' && value.name.length) || areas.length || (typeof value.goal === 'string' && value.goal.length) || (Number.isInteger(requestedStep) && requestedStep > 0));
    if (!hasProgress) return null;

    const normalized = {
      ...freshState(),
      name: typeof value.name === 'string' ? value.name.slice(0, 24) : '',
      areas,
      goal: typeof value.goal === 'string' ? value.goal.slice(0, 180) : '',
      minutes: allowedMinutes.has(Number(value.minutes)) ? Number(value.minutes) : 30,
      rhythm: typeof value.rhythm === 'string' && Object.hasOwn(rhythmNames, value.rhythm) ? value.rhythm : 'day',
      step
    };

    return normalized;
  }

  function loadDraft() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return normalizeDraft(JSON.parse(raw));
    } catch {
      return null;
    }
  }

  function saveDraft() {
    if (state.step < 1 || state.step > 5) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Storage can be disabled or full; the flow still works in memory.
    }
  }

  function removeStoredValue(key) {
    try { window.localStorage.removeItem(key); } catch { /* Storage may be unavailable. */ }
  }

  function removeDraft() {
    removeStoredValue(STORAGE_KEY);
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2600);
  }

  function faNumber(value) {
    return String(value).replace(/[0-9]/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  }

  function updateInputs() {
    const name = document.getElementById('player-name');
    const goal = document.getElementById('goal-input');
    name.value = state.name;
    goal.value = state.goal;
    document.getElementById('name-counter').textContent = `${faNumber(state.name.length)} / ۲۴`;
    document.getElementById('goal-counter').textContent = `${faNumber(state.goal.length)} / ۱۸۰`;
    document.getElementById('domain-count').textContent = `${faNumber(state.areas.length)} از ۳ انتخاب شده`;

    document.querySelectorAll('[data-area]').forEach(button => {
      const selected = state.areas.includes(button.dataset.area);
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
      const check = button.querySelector('.domain-card__check');
      if (check) check.textContent = selected ? '✓' : '+';
    });

    document.querySelectorAll('[data-minutes]').forEach(button => {
      const selected = Number(button.dataset.minutes) === state.minutes;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });

    document.querySelectorAll('[data-rhythm]').forEach(button => {
      const selected = button.dataset.rhythm === state.rhythm;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function renderSummary() {
    const playerName = state.name.trim() || 'بازیکن';
    document.getElementById('final-name').textContent = playerName;
    document.getElementById('profile-name').textContent = state.name.trim() || 'PLAYER ONE';
    document.getElementById('profile-domains').textContent = faNumber(state.areas.length);
    document.getElementById('profile-minutes').textContent = `${faNumber(state.minutes)} دقیقه`;
    document.getElementById('profile-rhythm').textContent = rhythmNames[state.rhythm] || rhythmNames.day;
    const selected = state.areas.map(key => areaNames[key]).join('، ');
    document.getElementById('quest-title').textContent = state.goal.trim().slice(0, 70) || 'یک قدم واقعی بردار';
    document.getElementById('quest-description').textContent = selected
      ? `از ${selected} شروع کن؛ روزانه ${faNumber(state.minutes)} دقیقه برای قدم بعدی وقت بگذار.`
      : 'هر روز، یک اقدام کوچک در مسیر هدفت انجام بده.';
  }

  function render() {
    screens.forEach((screen, index) => {
      const active = index === state.step;
      screen.hidden = !active;
      screen.classList.toggle('is-active', active);
      screen.setAttribute('aria-hidden', String(!active));
    });

    const isFlow = state.step > 0 && state.step < 6;
    controls.hidden = !isFlow;
    if (isFlow) {
      const position = state.step;
      const percentage = Math.round(position / 5 * 100);
      progressFill.style.width = `${percentage}%`;
      progressTrack.setAttribute('aria-valuenow', String(percentage));
      progressValue.textContent = `${faNumber(position)} از ۵`;
      progressLabel.textContent = labels[position - 1] || 'تکمیل مسیر';
      skipButton.hidden = state.step !== 1;
      nextButton.innerHTML = state.step === 5
        ? 'ساخت پروفایل <span class="button__arrow" aria-hidden="true">←</span>'
        : 'ادامه <span class="button__arrow" aria-hidden="true">←</span>';
      nextButton.disabled = (state.step === 2 && state.areas.length === 0)
        || (state.step === 3 && state.goal.trim().length < 3);
    }

    updateInputs();
    if (state.step === 6) renderSummary();
    if (isFlow) saveDraft();
    else if (state.step === 6) removeDraft();

    const heading = screens[state.step]?.querySelector('h1,h2');
    if (heading && !resumeDialog.open) {
      heading.setAttribute('tabindex', '-1');
      window.setTimeout(() => heading.focus({ preventScroll: true }), 40);
    }
  }

  function canAdvance() {
    if (state.step === 2 && state.areas.length === 0) {
      showToast('حداقل یک حوزه را انتخاب کن.');
      return false;
    }
    if (state.step === 3 && state.goal.trim().length < 3) {
      showToast('هدفت را کمی واضح‌تر بنویس.');
      document.getElementById('goal-input').focus();
      return false;
    }
    return true;
  }

  function next() {
    if (state.step === 0) state.step = 1;
    else if (state.step < 5 && canAdvance()) state.step += 1;
    else if (state.step === 5) state.step = 6;
    render();
  }

  function back() {
    if (state.step > 0 && state.step < 6) state.step -= 1;
    else if (state.step === 6) state.step = 5;
    render();
  }

  function closeResumeDialog() {
    try {
      if (resumeDialog.open && typeof resumeDialog.close === 'function') resumeDialog.close();
      else resumeDialog.removeAttribute('open');
    } catch {
      resumeDialog.removeAttribute('open');
    }
  }

  function reset() {
    state = freshState();
    removeDraft();
    removeStoredValue(RESULT_KEY);
    closeResumeDialog();
    render();
  }

  document.addEventListener('click', event => {
    const target = event.target;
    const actionButton = target?.closest?.('[data-action]');
    const action = actionButton?.dataset.action;

    if (action === 'next') next();
    else if (action === 'back') back();
    else if (action === 'skip') { state.name = ''; state.step = 2; render(); }
    else if (action === 'restart') reset();
    else if (action === 'finish') {
      const payload = {
        source: 'LaLaMoz Ascend Onboarding prototype',
        ...state,
        playerName: state.name.trim() || null,
        createdAt: new Date().toISOString()
      };
      try {
        window.localStorage.setItem(RESULT_KEY, JSON.stringify(payload));
        showToast('پروفایل نمونه در همین مرورگر ذخیره شد.');
      } catch {
        showToast('پروفایل نمونه آماده شد؛ اما ذخیره‌سازی در این مرورگر در دسترس نیست.');
      }
      removeDraft();
    } else if (action === 'motion') {
      const calm = document.body.classList.toggle('is-calm');
      actionButton.setAttribute('aria-pressed', String(calm));
      const label = actionButton.querySelector('.sound-toggle__text');
      if (label) label.textContent = calm ? 'حرکت خاموش' : 'حرکت آرام';
    } else if (action === 'resume') {
      state = loadDraft() || freshState();
      closeResumeDialog();
      render();
    } else if (action === 'discard') {
      reset();
    }

    const prompt = target?.closest?.('[data-prompt]');
    if (prompt) {
      const field = document.getElementById('goal-input');
      field.value = prompt.dataset.prompt.slice(0, 180);
      state.goal = field.value;
      document.getElementById('goal-counter').textContent = `${faNumber(state.goal.length)} / ۱۸۰`;
      nextButton.disabled = state.goal.trim().length < 3;
      saveDraft();
    }

    const pace = target?.closest?.('[data-minutes]');
    if (pace) {
      const minutes = Number(pace.dataset.minutes);
      if (allowedMinutes.has(minutes)) state.minutes = minutes;
      updateInputs();
      saveDraft();
    }

    const rhythm = target?.closest?.('[data-rhythm]');
    if (rhythm && Object.hasOwn(rhythmNames, rhythm.dataset.rhythm)) {
      state.rhythm = rhythm.dataset.rhythm;
      updateInputs();
      saveDraft();
    }
  });

  document.getElementById('player-name').addEventListener('input', event => {
    state.name = event.target.value.slice(0, 24);
    document.getElementById('name-counter').textContent = `${faNumber(state.name.length)} / ۲۴`;
    saveDraft();
  });

  document.getElementById('goal-input').addEventListener('input', event => {
    state.goal = event.target.value.slice(0, 180);
    document.getElementById('goal-counter').textContent = `${faNumber(state.goal.length)} / ۱۸۰`;
    nextButton.disabled = state.goal.trim().length < 3;
    saveDraft();
  });

  document.getElementById('domain-grid').addEventListener('click', event => {
    const button = event.target?.closest?.('[data-area]');
    if (!button) return;
    const key = button.dataset.area;
    if (!Object.hasOwn(areaNames, key)) return;
    if (state.areas.includes(key)) state.areas = state.areas.filter(area => area !== key);
    else if (state.areas.length < 3) state.areas.push(key);
    else { showToast('برای حفظ تمرکز، حداکثر سه حوزه انتخاب می‌شود.'); return; }
    updateInputs();
    nextButton.disabled = state.areas.length === 0;
    saveDraft();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !resumeDialog.open && state.step > 0 && state.step < 6) back();
    if (event.key === 'Enter' && !event.defaultPrevented && event.target.tagName !== 'TEXTAREA'
      && !event.target.matches('button') && !event.target.closest('dialog[open]')) {
      if (state.step > 0 && state.step < 6) next();
    }
  });

  const draft = loadDraft();
  if (draft) {
    state = draft;
    try {
      if (typeof resumeDialog.showModal === 'function') resumeDialog.showModal();
      else resumeDialog.setAttribute('open', '');
    } catch {
      resumeDialog.setAttribute('open', '');
    }
  }
  render();
})();
