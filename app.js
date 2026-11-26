import { scene, wireScene, portraitId, setMouthLevel } from './scene.js';
import { VoicePlayer } from './voice-player.js';
import { cases, encounterQuestions, priorities } from './cases.js';
import { EncounterState, vitalControls } from './encounter-state.js';
import { createClipboard } from './clipboard.js';
import { showStartScreen } from './startup.js';

const app = document.querySelector('#app');
const state = new EncounterState(cases);
const voice = new VoicePlayer({ onState: updateVoiceControls, onLevel: setMouthLevel });
const clipboard = createClipboard({ state, cases, onDecision: decide, onAdvance: advance });
let measurementTimer;
let talkOpener;
let toolsOpener;

function updateVoiceControls(status) {
  const toggle = app.querySelector('#voice-toggle');
  if (!toggle) return;
  toggle.textContent = status.enabled ? 'Silenciar vozes' : 'Ativar vozes';
  toggle.setAttribute('aria-pressed', String(status.enabled));
  app.querySelector('#voice-replay').disabled = !status.enabled || !status.clipId;
  const labels = {
    off: '', idle: '',
    loading: 'Carregando fala…', playing: 'Paciente falando…', error: status.error,
  };
  app.querySelector('#voice-status').textContent = labels[status.status] || '';
}

function dismissTalk(restoreFocus = false) {
  app.querySelector('#scene-talk').hidden = true;
  app.querySelectorAll('[data-desk-action="talk"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
  if (restoreFocus) talkOpener?.focus({ preventScroll: true });
  talkOpener = undefined;
}

function setTools(open, source) {
  const menu = app.querySelector('.scene-tools');
  if (!menu) return;
  menu.hidden = !open;
  app.querySelectorAll('[data-desk-action="tools"]:not([data-close-tools])').forEach(button => {
    button.setAttribute('aria-expanded', String(open));
  });
  if (open) {
    toolsOpener = source;
    menu.querySelector('[data-close-tools]')?.focus({ preventScroll: true });
  } else {
    if (source) toolsOpener?.focus({ preventScroll: true });
    toolsOpener = undefined;
  }
}

function showTalk(opener) {
  const panel = app.querySelector('#scene-talk');
  if (!panel.hidden) {
    dismissTalk(true);
    return;
  }
  setTools(false);
  talkOpener = opener;
  panel.hidden = false;
  app.querySelectorAll('[data-desk-action="talk"]').forEach(button => button.setAttribute('aria-expanded', 'true'));
  const focus = panel.querySelector('[data-question]:not(:disabled)') || panel.querySelector('[data-close-talk]');
  focus.focus();
}

function syncEncounter() {
  const record = state.active;
  const room = app.querySelector('.first-person');
  room.dataset.heartRate = record.measurements.heart ? parseInt(record.measurements.heart, 10) : '';
  room.dataset.pressure = record.measurements.pressure || '';
  room.dataset.encounterLocked = String(Boolean(record.decision));
  room.dataset.measuring = state.pending?.action || '';

  app.querySelectorAll('button[data-desk-action]').forEach(button => {
    const action = button.dataset.deskAction;
    if (action === 'clipboard') {
      button.setAttribute('aria-haspopup', 'dialog');
      return;
    }
    if (action === 'talk') {
      button.setAttribute('aria-controls', 'scene-talk');
      button.setAttribute('aria-expanded', String(!app.querySelector('#scene-talk').hidden));
      return;
    }
    if (action !== 'observe' && !vitalControls.some(vital => vital.action === action)) return;
    const done = action === 'observe' ? Boolean(record.observation) : Object.hasOwn(record.measurements, action);
    const isBusy = state.pending?.action === action;
    const isDisabled = Boolean(record.decision || done || (action !== 'observe' && state.pending));
    button.dataset.done = String(done);
    button.dataset.busy = String(isBusy);
    button.setAttribute('aria-disabled', String(isDisabled));
  });
  app.querySelectorAll('[data-question]').forEach(button => {
    button.disabled = Boolean(record.decision || record.asked.includes(button.dataset.question));
  });
  wireScene();
}

function renderQuestions(patient, record) {
  const choices = encounterQuestions(patient, record.asked);
  app.querySelector('.scene-questions').innerHTML = choices.map(([id, label]) => {
    const answered = record.asked.includes(id);
    return `<button type="button" data-question="${id}" ${answered || record.decision ? 'disabled' : ''}><span>${label}</span><b aria-hidden="true">${answered ? '✓' : '+'}</b></button>`;
  }).join('');
  const count = app.querySelector('#question-count');
  if (count) count.textContent = `${record.asked.length} de ${choices.length} perguntas`;
}

function renderEncounter() {
  const { index } = state.active;
  const patient = cases[index];
  talkOpener = undefined;
  toolsOpener = undefined;
  app.innerHTML = `<section class="encounter" aria-label="Sala de triagem">${scene(patient)}</section>`;
  const room = app.querySelector('.first-person');
  room.insertAdjacentHTML('beforeend', `
    <h1 class="game-round" tabindex="-1" aria-label="Sala de triagem, paciente ${index + 1} de ${cases.length}"><span>Paciente</span> ${index + 1} / ${cases.length}</h1>
    <div class="scene-voice" aria-label="Voz do paciente">
      <button id="voice-toggle" type="button" aria-pressed="false">Ativar vozes</button>
      <button id="voice-replay" type="button" disabled>Repetir fala</button>
      <span id="voice-status" role="status"></span>
    </div>
    <p class="desk-status" id="desk-status" role="status"></p>
    <div class="patient-speech" id="patient-speech">
      <div class="speech-heading"><strong>${patient.name}</strong><button class="scene-close" type="button" data-close-speech aria-label="Fechar fala">×</button></div>
      <p id="response" aria-live="polite">${patient.opening}</p>
    </div>
    <section class="scene-talk" id="scene-talk" aria-labelledby="scene-talk-title" hidden>
      <div class="speech-heading"><h2 id="scene-talk-title">Perguntas</h2><button class="scene-close" type="button" data-close-talk aria-label="Fechar perguntas">×</button></div>
      ${patient.followUp ? '' : '<p id="question-count"></p>'}
      <div class="scene-questions"></div>
    </section>`);
  renderQuestions(patient, state.active);
  syncEncounter();
  updateVoiceControls(voice.state);
  app.querySelector('h1').focus({ preventScroll: true });
  voice.setClip(`${portraitId(patient)}.opening`);
}

function ask(button) {
  const id = button.dataset.question;
  if (!state.ask(id)) return;
  const { index } = state.active;
  const patient = cases[index];
  app.querySelector('#patient-speech').hidden = false;
  app.querySelector('#response').textContent = patient[id];
  renderQuestions(patient, state.active);
  voice.setClip(id === patient.followUp?.id ? null : `${portraitId(patient)}.${id}`);
  const next = app.querySelector('[data-question]:not(:disabled)') || app.querySelector('[data-close-talk]');
  next.focus();
}

function notify(text) {
  app.querySelector('#desk-status').textContent = text;
}

function measure(action) {
  const pending = state.beginMeasurement(action);
  if (!pending) return;
  dismissTalk();
  const { label } = vitalControls.find(vital => vital.action === action);
  notify(`Aferindo ${label.toLocaleLowerCase('pt-BR')}…`);
  syncEncounter();
  measurementTimer = setTimeout(() => {
    measurementTimer = undefined;
    if (!state.finishMeasurement(pending)) return;
    notify(`${label}: ${state.active.measurements[action]}. Registrado na prancheta.`);
    syncEncounter();
    clipboard.measurementFinished(action, label, state.active.measurements[action]);
  }, 1400);
}

function decide(choice) {
  if (!state.decide(choice)) return false;
  clearTimeout(measurementTimer);
  voice.setClip(null);
  const ending = cases[state.active.index].endings?.[choice];
  if (ending) {
    const speech = app.querySelector('#patient-speech');
    speech.hidden = false;
    speech.querySelector('[data-close-speech]').remove();
    speech.querySelector('#response').textContent = ending;
    speech.insertAdjacentHTML('beforeend', '<button type="button" class="primary" data-end-encounter aria-describedby="response">Chamar próximo paciente</button>');
  }
  notify('Decisão registrada na prancheta.');
  syncEncounter();
  return true;
}

function advance() {
  if (!state.advance()) return;
  clearTimeout(measurementTimer);
  voice.setClip(null);
  if (state.active) renderEncounter();
  else renderSummary();
}

function renderSummary() {
  const results = state.results;
  const aligned = results.filter(result => result.correct).length;
  const rows = results.map((result, index) => {
    const choice = priorities.find(priority => priority.id === result.choice).label;
    return `
      <li>
        <button type="button" class="shift-case" data-review-index="${index}" aria-haspopup="dialog"
          aria-label="Rever ficha de ${result.name}" aria-describedby="shift-case-choice-${index} shift-case-status-${index}">
          <span class="shift-portrait" aria-hidden="true">
            <img src="assets/pixel-v2/${portraitId(cases[index])}.png" alt="">
          </span>
          <span class="shift-patient">
            <strong>${result.name}</strong>
            <span id="shift-case-choice-${index}">${choice}</span>
          </span>
          <span class="shift-case-status" id="shift-case-status-${index}" data-aligned="${result.correct}">
            ${result.correct ? 'Alinhada' : 'Para rever'}
          </span>
          <span class="shift-case-arrow" aria-hidden="true">→</span>
        </button>
      </li>`;
  }).join('');

  app.innerHTML = `
    <section class="summary shift-summary" aria-labelledby="shift-summary-title">
      <div class="shift-layout">
        <div class="shift-overview">
          <h1 id="shift-summary-title" tabindex="-1">Plantão concluído</h1>
          <div class="shift-score">
            <p class="shift-score-value" aria-hidden="true">${aligned}<span> / ${results.length}</span></p>
            <span class="sr-only">${aligned} de ${results.length} decisões alinhadas aos roteiros</span>
            <p aria-hidden="true">Decisões alinhadas aos roteiros</p>
            <div class="shift-score-bar" aria-hidden="true">
              ${results.map(result => `<span data-aligned="${result.correct}"></span>`).join('')}
            </div>
          </div>
        </div>
        <div class="shift-review">
          <h2>Atendimentos do plantão</h2>
          <p class="shift-review-intro">Abra uma ficha para rever sua decisão.</p>
          <ol class="shift-cases" role="list">${rows}</ol>
          <div class="shift-footer">
            <p>Casos fictícios para fins educativos, sem validação clínica.</p>
            <button type="button" id="restart">Começar novo plantão <span aria-hidden="true">↻</span></button>
          </div>
        </div>
      </div>
    </section>`;
  app.querySelector('#shift-summary-title').focus();
}

app.addEventListener('desk-action', event => {
  if (!state.active || clipboard.phase !== 'closed') return;
  const action = event.detail?.action;
  const source = event.detail?.source || event.target.closest('button') || document.activeElement;
  if (action === 'clipboard') {
    dismissTalk();
    setTools(false);
    clipboard.open(source);
  } else if (action === 'talk') {
    showTalk(source);
  } else if (action === 'tools') {
    const menu = app.querySelector('.scene-tools');
    if (!menu) return;
    dismissTalk();
    setTools(menu.hidden, source);
  } else if (action === 'observe') {
    if (!state.observe()) return;
    dismissTalk();
    notify(state.active.observation);
    syncEncounter();
  } else if (vitalControls.some(vital => vital.action === action)) {
    measure(action);
  }
});

app.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.hasAttribute('data-close-talk')) dismissTalk(true);
  if (button.hasAttribute('data-close-speech')) {
    app.querySelector('#patient-speech').hidden = true;
    app.querySelector('[data-desk-action="talk"]')?.focus({ preventScroll: true });
  }
  if (button.dataset.question) ask(button);
  if (button.hasAttribute('data-end-encounter')) advance();
  if (button.id === 'voice-toggle') voice.state.enabled ? voice.mute() : voice.enable();
  if (button.id === 'voice-replay') voice.replay();
  if (button.hasAttribute('data-review-index')) clipboard.open(button, { reviewIndex: Number(button.dataset.reviewIndex) });
  if (button.id === 'restart') {
    clearTimeout(measurementTimer);
    voice.setClip(null);
    state.restart();
    renderEncounter();
  }
});

app.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || clipboard.phase !== 'closed' || !state.active) return;
  const talk = app.querySelector('#scene-talk');
  const tools = app.querySelector('.scene-tools');
  if (talk && !talk.hidden) dismissTalk(true);
  else if (tools && !tools.hidden) setTools(false, true);
  else return;
  event.preventDefault();
});

await showStartScreen(app);
renderEncounter();
