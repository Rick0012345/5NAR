import { priorities, questions, encounterQuestions } from './cases.js';
import { vitalControls } from './encounter-state.js';
import { createClipboardMotion } from './clipboard-motion.js';

export function createClipboard({ state, cases, onDecision, onAdvance }) {
  const dialog = document.createElement('dialog');
  dialog.className = 'clipboard';
  dialog.setAttribute('aria-labelledby', 'clipboard-title');
  dialog.setAttribute('aria-modal', 'true');
  dialog.innerHTML = `
    <div class="clipboard-tools">
      <div class="clipboard-top">
        <h2 id="clipboard-title" tabindex="-1" autofocus>Ficha de acolhimento</h2>
        <button type="button" data-clipboard="close">Devolver à mesa</button>
      </div>
      <nav class="clipboard-nav" aria-label="Fichas visitadas">
        <button type="button" data-clipboard="previous" aria-label="Folha anterior"><span aria-hidden="true">←</span> <span class="clipboard-nav-label">Folha anterior</span></button>
        <span data-clipboard-page role="status"></span>
        <button type="button" data-clipboard="next" aria-label="Folha próxima"><span class="clipboard-nav-label">Folha próxima</span> <span aria-hidden="true">→</span></button>
      </nav>
      <nav class="clipboard-sections" aria-label="Seções da ficha">
        <button type="button" data-section="relato">Relato</button>
        <button type="button" data-section="sinais">Sinais</button>
        <button type="button" data-section="respostas">Respostas</button>
        <button type="button" data-section="conduta">Conduta</button>
      </nav>
    </div>
    <p class="sr-only" data-clipboard-announcement role="status"></p>
    <div class="clipboard-content"></div>
    <div class="clipboard-action-footer"></div>`;

  const title = dialog.querySelector('#clipboard-title');
  const content = dialog.querySelector('.clipboard-content');
  const actionFooter = dialog.querySelector('.clipboard-action-footer');
  const previous = dialog.querySelector('[data-clipboard="previous"]');
  const next = dialog.querySelector('[data-clipboard="next"]');
  const page = dialog.querySelector('[data-clipboard-page]');
  const announcement = dialog.querySelector('[data-clipboard-announcement]');
  let session;

  function lockBackground(room) {
    const restore = new Map();
    let level = dialog;
    while (level !== document.body) {
      const parent = level.parentElement;
      for (const sibling of parent.children) {
        if (sibling === level || !(sibling instanceof HTMLElement)) continue;
        restore.set(sibling, sibling.inert);
        sibling.inert = true;
      }
      level = parent;
    }
    const previousTabIndex = room.getAttribute('tabindex');
    room.tabIndex = -1;
    room.focus({ preventScroll: true });
    return () => {
      for (const [element, inert] of restore) element.inert = inert;
      if (previousTabIndex === null) room.removeAttribute('tabindex');
      else room.setAttribute('tabindex', previousTabIndex);
    };
  }

  function finish(current, advance = false) {
    if (session !== current) return;
    session = undefined;
    document.removeEventListener('keydown', onKeydown, true);
    current.room.removeEventListener('pointerdown', onOutsidePointer);
    current.removalObserver.disconnect();
    if (dialog.open) dialog.close();
    dialog.remove();
    current.motion?.dispose();
    delete current.room.dataset.clipboardPhase;
    delete current.room.dataset.clipboardFallback;
    current.unlock();
    if (current.review) {
      current.room.remove();
      current.reviewSummary.scrollTop = current.reviewScrollTop;
    }
    if (advance) onAdvance();
    else if (current.opener?.isConnected) {
      const destination = current.returnToEnding ? current.room.querySelector('[data-end-encounter]') : current.opener;
      destination?.focus({ preventScroll: true });
    }
  }

  function onOutsidePointer(event) {
    if (session?.phase !== 'reading' || dialog.contains(event.target)) return;
    const bounds = session.room.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    // The wooden board is wider than the paper. Only clicks off the object close it.
    if (x < .16 || x > .84 || y < .035 || y > .965) void close();
  }

  async function close(advance = false) {
    const current = session;
    if (!current || current.phase === 'closing') return;
    if (current.phase === 'opening') {
      current.closeRequested = true;
      return;
    }
    current.phase = 'closing';
    current.room.dataset.clipboardPhase = current.phase;
    dialog.close();
    current.room.focus({ preventScroll: true });
    try {
      if (current.lifted) await current.motion.close();
    } catch {
      // Remove the animation canvas even when the room can no longer render it.
    } finally {
      finish(current, advance);
    }
  }

  function onKeydown(event) {
    if (!session) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      void close();
    }
    if (event.key !== 'Tab') return;
    if (session.phase !== 'reading') {
      event.preventDefault();
      return;
    }
    const controls = [...dialog.querySelectorAll('button:not(:disabled), summary')];
    const first = controls[0];
    const last = controls.at(-1);
    const active = document.activeElement;
    if ((event.shiftKey && (active === first || active === title)) || (!event.shiftKey && active === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first)?.focus();
    }
  }

  function refresh() {
    if (!dialog.open) return;
    const { viewing } = session;
    const record = state.recordAt(viewing);
    if (!record) return;
    const current = viewing === state.active?.index;
    const patient = cases[viewing];
    previous.disabled = viewing === 0;
    next.disabled = viewing === state.visited - 1;
    const pageLabel = `Ficha ${viewing + 1} de ${state.visited}`;
    if (page.textContent !== pageLabel) page.textContent = pageLabel;
    const section = session.section;
    dialog.querySelectorAll('[data-section]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.section === section)));
    const sheet = `
      <section class="clipboard-record">
        <div class="clipboard-patient"><h3>${patient.name}</h3><span>${patient.age} anos · ${patient.job}</span></div>
        <p class="clipboard-record-status">${current ? (record.decision ? 'Atendimento concluído' : 'Atendimento atual') : 'Atendimento anterior · somente leitura'}</p>
        ${section === 'relato' ? `<h4>Queixa principal</h4><p>${patient.opening}</p>
        <h4>Observação inicial</h4><p>${record.observation || 'Ainda não registrada.'}</p>
        ` : ''}
        ${section === 'sinais' ? `<h4>Sinais vitais</h4>
        <dl class="clipboard-vitals">${vitalControls.map(({ action, label }) => `
          <div><dt>${label}</dt><dd data-vital="${action}">${record.measurements[action] || (current && state.pending?.action === action ? 'Aferindo…' : 'Não aferido')}</dd></div>`).join('')}</dl>
        ` : ''}
        ${section === 'respostas' ? (record.asked.length ? `<dl class="clipboard-answers">${record.asked.map(key => `<dt>${encounterQuestions(patient, record.asked).find(([id]) => id === key)[1]}</dt><dd>${patient[key]}</dd>`).join('')}</dl>` : '<p>Nenhuma pergunta registrada. Converse com o paciente para conhecer seu relato.</p>') : ''}
      </section>`;
    content.innerHTML = `${sheet}${section === 'conduta' ? (record.decision ? feedback(record, patient, current, record.index + 1 === cases.length) : decision()) : ''}`;
    actionFooter.innerHTML = current && record.decision ? `<button type="button" class="primary" data-clipboard="advance">${patient.endings ? 'Voltar para ' + patient.name : record.index + 1 === cases.length ? 'Ver resumo do plantão' : 'Chamar próximo paciente'}</button>` : '';
  }

  dialog.addEventListener('click', event => {
    if (session?.phase !== 'reading') return;
    const button = event.target.closest('button');
    if (!button) return;
    const command = button.dataset.clipboard;
    if (button.dataset.section) {
      session.section = button.dataset.section;
      refresh();
      content.scrollTop = 0;
      return;
    }
    if (command === 'close') {
      void close();
      return;
    }
    if (command === 'previous' || command === 'next') {
      const index = session.viewing + (command === 'previous' ? -1 : 1);
      if (!state.recordAt(index)) return;
      session.viewing = index;
      refresh();
      if (button.disabled) title.focus({ preventScroll: true });
      dialog.scrollTop = 0;
      content.scrollTop = 0;
    }
    if (session.viewing !== state.active?.index) return;
    if (button.dataset.priority && onDecision(button.dataset.priority)) {
      session.returnToEnding = Boolean(cases[session.viewing].endings);
      session.section = 'conduta';
      refresh();
      dialog.querySelector('#clipboard-feedback')?.focus();
    }
    if (command === 'advance') {
      session.returnToEnding = Boolean(cases[session.viewing].endings);
      void close(!session.returnToEnding);
    }
  });

  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    void close();
  });

  return {
    get phase() { return session?.phase ?? 'closed'; },
    async open(source, { reviewIndex } = {}) {
      if (session || !state.visited) return;
      const review = !state.active;
      const reviewSummary = review ? document.querySelector('#app .summary') : null;
      const reviewScrollTop = reviewSummary?.scrollTop;
      const room = review ? createReviewRoom(reviewSummary) : document.querySelector('#app .room.first-person');
      if (!room) return;
      room.append(dialog);
      const current = session = {
        room, review, reviewSummary, reviewScrollTop, opener: source,
        viewing: state.active?.index ?? reviewIndex ?? state.visited - 1,
        phase: 'opening', section: review ? 'conduta' : 'relato', unlock: lockBackground(room),
        removalObserver: new MutationObserver(() => {
          if (!room.isConnected) finish(current);
        }),
      };
      current.removalObserver.observe(document.body, { childList: true, subtree: true });
      room.dataset.clipboardPhase = current.phase;
      document.addEventListener('keydown', onKeydown, true);
      room.addEventListener('pointerdown', onOutsidePointer);
      announcement.textContent = '';
      try {
        current.motion = createClipboardMotion(room);
        current.lifted = await current.motion.open();
      } catch {
        current.lifted = false;
      }
      if (session !== current) return;
      if (!current.lifted) {
        current.motion?.dispose();
        current.motion = undefined;
      }
      current.phase = 'reading';
      room.dataset.clipboardPhase = current.phase;
      if (current.closeRequested) {
        await close();
        return;
      }
      if (!current.lifted) room.dataset.clipboardFallback = 'true';
      dialog.show();
      refresh();
      title.focus({ preventScroll: true });
      dialog.scrollTop = 0;
      content.scrollTop = 0;
    },
    measurementFinished(action, label, value) {
      if (session?.phase !== 'reading' || session.viewing !== state.active?.index) return;
      const field = content.querySelector(`[data-vital="${action}"]`);
      if (field) field.textContent = value;
      announcement.textContent = `${label}: ${value}.`;
    },
  };
}

function createReviewRoom(summary) {
  if (!summary) return null;
  const room = document.createElement('div');
  room.className = 'room prancheta-review';
  room.setAttribute('role', 'group');
  room.setAttribute('aria-label', 'Mesa de triagem');
  room.innerHTML = '<img class="room-art ambient-room" src="assets/pixel-v2/room.png" alt="">';
  summary.prepend(room);
  return room;
}

function decision() {
  return `<section class="clipboard-decision">
    <h3>Qual é o próximo passo?</h3>
    <p>Se reconhecer sinais de alarme, acione ajuda sem esperar completar a ficha.</p>
    ${priorities.map(priority => `<button type="button" class="priority ${priority.id}" data-priority="${priority.id}"><i aria-hidden="true"></i><span><strong>${priority.label}</strong><small>${priority.detail}</small></span></button>`).join('')}
  </section>`;
}

function feedback(record, patient, current, last) {
  const correct = record.decision === patient.priority;
  const missing = patient.key.filter(key => !record.asked.includes(key));
  const label = priorities.find(priority => priority.id === record.decision).label;
  return `<section class="clipboard-decision clipboard-feedback">
    <h3 id="clipboard-feedback" tabindex="-1">${correct ? 'Decisão alinhada ao cenário' : 'Vamos rever essa decisão'}</h3>
    <p><strong>Decisão registrada</strong> · ${label}</p>
    <p>${patient.reason}</p>
    <p><strong>Para levar ao próximo atendimento</strong> · ${patient.lesson}</p>
    ${missing.length ? `<p>Para aprofundar sua avaliação, explore ${missing.map(key => questions.find(([id]) => id === key)[1]).join(' ')}</p>` : ''}
    <p class="clipboard-note">Esta comparação considera o roteiro fictício da simulação.</p>
  </section>`;
}
