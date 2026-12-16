const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const appSource = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const DRAFT_KEY = 'lalamoz.ascend.onboarding.v1';
const RESULT_KEY = 'lalamoz.ascend.onboarding.result';

class FakeClassList {
  constructor() { this.values = new Set(); }
  add(value) { this.values.add(value); }
  remove(value) { this.values.delete(value); }
  contains(value) { return this.values.has(value); }
  toggle(value, force) {
    const shouldAdd = force === undefined ? !this.values.has(value) : Boolean(force);
    if (shouldAdd) this.values.add(value); else this.values.delete(value);
    return shouldAdd;
  }
}

class FakeElement {
  constructor({ id = '', dataset = {}, tagName = 'DIV' } = {}) {
    this.id = id;
    this.dataset = dataset;
    this.tagName = tagName;
    this.hidden = false;
    this.disabled = false;
    this.value = '';
    this.textContent = '';
    this.innerHTML = '';
    this.style = {};
    this.attributes = new Map();
    this.classList = new FakeClassList();
    this.listeners = new Map();
    this.children = new Map();
    this.open = false;
  }
  addEventListener(type, handler) {
    const items = this.listeners.get(type) || [];
    items.push(handler);
    this.listeners.set(type, items);
  }
  dispatch(type, event) {
    for (const handler of this.listeners.get(type) || []) handler(event);
  }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  removeAttribute(name) { this.attributes.delete(name); if (name === 'open') this.open = false; }
  matches(selector) { return selector === 'button' && this.tagName === 'BUTTON'; }
  closest(selector) { return this.closestMap?.get(selector) || null; }
  querySelector(selector) { return this.children.get(selector) || null; }
  focus() { this.focused = true; }
  showModal() { this.open = true; this.setAttribute('open', ''); }
  close() { this.open = false; this.removeAttribute('open'); }
}

function createHarness(initialStorage = {}) {
  const storage = new Map(Object.entries(initialStorage));
  const byId = new Map();
  const documentListeners = new Map();
  const make = (id, tagName) => {
    const el = new FakeElement({ id, tagName });
    byId.set(id, el);
    return el;
  };

  const screens = Array.from({ length: 7 }, (_, index) => {
    const screen = make('screen-' + index);
    screen.dataset.screen = String(index);
    screen.heading = make('heading-' + index, index ? 'H2' : 'H1');
    screen.querySelector = selector => selector === 'h1,h2' ? screen.heading : null;
    return screen;
  });

  const ids = [
    'controls', 'progress-fill', 'progress-track', 'progress-value', 'progress-label',
    'next-button', 'toast', 'resume-dialog', 'player-name', 'goal-input',
    'name-counter', 'goal-counter', 'domain-count', 'final-name', 'profile-name',
    'profile-domains', 'profile-minutes', 'profile-rhythm', 'quest-title', 'quest-description',
    'domain-grid'
  ];
  for (const id of ids) if (!byId.has(id)) make(id, id === 'next-button' ? 'BUTTON' : 'DIV');
  const skip = new FakeElement({ id: 'skip-button', tagName: 'BUTTON', dataset: { action: 'skip' } });
  const areaButtons = ['mind', 'body', 'craft', 'mindset', 'relations', 'balance'].map(area => {
    const button = new FakeElement({ tagName: 'BUTTON', dataset: { area } });
    button.children.set('.domain-card__check', new FakeElement());
    return button;
  });
  const paceButtons = [15, 30, 45].map(minutes => new FakeElement({ tagName: 'BUTTON', dataset: { minutes: String(minutes) } }));
  const rhythmButtons = ['morning', 'day', 'night'].map(rhythm => new FakeElement({ tagName: 'BUTTON', dataset: { rhythm } }));
  const document = {
    body: new FakeElement({ id: 'body' }),
    querySelectorAll(selector) {
      if (selector === '[data-screen]') return screens;
      if (selector === '[data-area]') return areaButtons;
      if (selector === '[data-minutes]') return paceButtons;
      if (selector === '[data-rhythm]') return rhythmButtons;
      return [];
    },
    querySelector(selector) { return selector === '[data-action="skip"]' ? skip : null; },
    getElementById(id) { return byId.get(id) || null; },
    addEventListener(type, handler) {
      const items = documentListeners.get(type) || [];
      items.push(handler);
      documentListeners.set(type, items);
    },
    dispatch(type, event) {
      for (const handler of documentListeners.get(type) || []) handler(event);
    }
  };
  const window = {
    localStorage: {
      getItem(key) { return storage.has(key) ? storage.get(key) : null; },
      setItem(key, value) { storage.set(key, String(value)); },
      removeItem(key) { storage.delete(key); }
    },
    setTimeout() { return 1; },
    clearTimeout() {}
  };
  vm.runInNewContext(appSource, { document, window, Date, Object, Array, Set, String, Number, Math, JSON });

  function clickable(dataset, tagName = 'BUTTON') {
    const element = new FakeElement({ tagName, dataset });
    const closest = new Map();
    if (dataset.action) closest.set('[data-action]', element);
    if (dataset.area) closest.set('[data-area]', element);
    if (dataset.minutes) closest.set('[data-minutes]', element);
    if (dataset.rhythm) closest.set('[data-rhythm]', element);
    if (dataset.prompt) closest.set('[data-prompt]', element);
    element.closestMap = closest;
    return element;
  }
  function click(dataset, tagName = 'BUTTON') {
    const target = clickable(dataset, tagName);
    document.dispatch('click', { target });
    return target;
  }
  function input(id, value) {
    const target = byId.get(id);
    target.value = value;
    target.dispatch('input', { target });
    return target;
  }
  function clickArea(area) {
    const target = clickable({ area });
    byId.get('domain-grid').dispatch('click', { target });
  }
  return { storage, byId, screens, areaButtons, paceButtons, rhythmButtons, document, window, click, input, clickArea, skip };
}

test('starts at the cinematic welcome screen with no visible step controls', () => {
  const app = createHarness();
  assert.equal(app.screens[0].hidden, false);
  assert.equal(app.screens.slice(1).every(screen => screen.hidden), true);
  assert.equal(app.byId.get('controls').hidden, true);
});

test('enforces area and goal validation, completes the journey, and persists the sample result', () => {
  const app = createHarness();
  app.click({ action: 'next' });
  assert.equal(app.screens[1].hidden, false);
  app.input('player-name', 'آرمان');
  app.click({ action: 'next' });
  assert.equal(app.screens[2].hidden, false);
  assert.equal(app.byId.get('next-button').disabled, true);

  app.clickArea('mind');
  app.clickArea('body');
  app.clickArea('craft');
  app.clickArea('relations');
  assert.equal(app.storage.has(DRAFT_KEY), true);
  assert.equal(JSON.parse(app.storage.get(DRAFT_KEY)).areas.length, 3);
  app.click({ action: 'next' });
  assert.equal(app.screens[3].hidden, false);
  assert.equal(app.byId.get('next-button').disabled, true);

  app.input('goal-input', 'ساخت عادت پایدار');
  app.click({ action: 'next' });
  assert.equal(app.screens[4].hidden, false);
  app.click({ minutes: '45' });
  app.click({ action: 'next' });
  assert.equal(app.screens[5].hidden, false);
  app.click({ rhythm: 'morning' });
  app.click({ action: 'next' });

  assert.equal(app.screens[6].hidden, false);
  assert.equal(app.byId.get('final-name').textContent, 'آرمان');
  assert.equal(app.byId.get('profile-domains').textContent, '۳');
  assert.equal(app.byId.get('profile-minutes').textContent, '۴۵ دقیقه');
  assert.equal(app.byId.get('profile-rhythm').textContent, 'صبح');
  assert.equal(app.storage.has(DRAFT_KEY), false);

  app.click({ action: 'finish' });
  const result = JSON.parse(app.storage.get(RESULT_KEY));
  assert.equal(result.playerName, 'آرمان');
  assert.deepEqual(Array.from(result.areas), ['mind', 'body', 'craft']);
  assert.equal(result.minutes, 45);
  assert.equal(result.rhythm, 'morning');
  assert.ok(result.createdAt);
});

test('normalizes malformed or tampered drafts before using them', () => {
  const malformed = JSON.stringify({
    name: 7,
    areas: ['mind', 'mind', 'unknown', 'body', 'craft', 'relations'],
    goal: { text: 'not a string' },
    minutes: 999,
    rhythm: 'invalid',
    step: 3.8
  });
  const app = createHarness({ [DRAFT_KEY]: malformed });
  assert.equal(app.byId.get('resume-dialog').open, true);
  app.click({ action: 'resume' });
  assert.equal(app.screens[1].hidden, false);
  assert.equal(app.byId.get('player-name').value, '');
  assert.equal(app.byId.get('goal-input').value, '');
  assert.equal(app.byId.get('domain-count').textContent, '۳ از ۳ انتخاب شده');
  assert.equal(app.paceButtons[1].getAttribute('aria-pressed'), 'true');
});

test('ignores a structurally empty draft and removes old results on restart', () => {
  const app = createHarness({ [DRAFT_KEY]: JSON.stringify({ areas: [] }), [RESULT_KEY]: '{"old":true}' });
  assert.equal(app.byId.get('resume-dialog').open, false);
  app.click({ action: 'restart' });
  assert.equal(app.storage.has(RESULT_KEY), false);
  assert.equal(app.screens[0].hidden, false);
});

test('resumes a valid saved draft at the exact step with its selections restored', () => {
  const saved = {
    name: 'بازیکن نمونه', areas: ['body', 'mind'], goal: 'بهبود تمرکز روزانه',
    minutes: 15, rhythm: 'night', step: 4
  };
  const app = createHarness({ [DRAFT_KEY]: JSON.stringify(saved) });
  assert.equal(app.byId.get('resume-dialog').open, true);
  app.click({ action: 'resume' });
  assert.equal(app.screens[4].hidden, false);
  assert.equal(app.byId.get('player-name').value, 'بازیکن نمونه');
  assert.equal(app.byId.get('goal-input').value, 'بهبود تمرکز روزانه');
  assert.equal(app.paceButtons[0].getAttribute('aria-pressed'), 'true');
  assert.equal(app.rhythmButtons[2].getAttribute('aria-pressed'), 'true');
  assert.equal(app.byId.get('progress-track').getAttribute('aria-valuenow'), '80');
});

test('supports backward navigation without losing entered information', () => {
  const app = createHarness();
  app.click({ action: 'next' });
  app.input('player-name', 'نمونه');
  app.click({ action: 'next' });
  app.clickArea('mind');
  app.click({ action: 'next' });
  app.input('goal-input', 'تمرین مستمر');
  app.click({ action: 'next' });
  app.click({ action: 'back' });
  assert.equal(app.screens[3].hidden, false);
  assert.equal(app.byId.get('goal-input').value, 'تمرین مستمر');
  app.click({ action: 'back' });
  assert.equal(app.screens[2].hidden, false);
  assert.equal(app.areaButtons[0].getAttribute('aria-pressed'), 'true');
});
