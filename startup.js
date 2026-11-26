import { createAssetLoader } from './asset-loader.js';

export function showStartScreen(app) {
  const loader = createAssetLoader();
  app.innerHTML = `
    <section class="startup" aria-labelledby="startup-title">
      <div class="startup-panel">
        <p class="startup-eyebrow">Hospital Escola · Simulação de triagem</p>
        <h1 id="startup-title" tabindex="-1">Plantão</h1>
        <p class="startup-intro">Receba cinco pacientes. Escute o que cada um tem a dizer, use os instrumentos da mesa e escolha a prioridade de cada atendimento.</p>
        <dl class="startup-guide">
          <div><dt>Paciente</dt><dd>Clique para conversar.</dd></div>
          <div><dt>Instrumentos</dt><dd>Confira os sinais vitais.</dd></div>
          <div><dt>Prancheta</dt><dd>Leia a ficha e registre sua decisão.</dd></div>
        </dl>
        <div class="startup-actions">
          <button id="startup-start" type="button">Iniciar plantão</button>
          <div class="startup-files" hidden>
            <progress aria-label="Arquivos do jogo carregados" max="1" value="0"></progress>
            <p class="startup-count"></p>
          </div>
        </div>
        <p id="startup-status" class="startup-status" role="status" tabindex="-1"></p>
        <p class="startup-disclaimer">Casos fictícios para fins educativos, sem validação clínica.</p>
      </div>
    </section>`;

  const section = app.querySelector('.startup');
  const button = section.querySelector('#startup-start');
  const files = section.querySelector('.startup-files');
  const progress = files.querySelector('progress');
  const count = files.querySelector('.startup-count');
  const status = section.querySelector('#startup-status');
  section.querySelector('#startup-title').focus({ preventScroll: true });

  return new Promise(resolve => {
    button.addEventListener('click', async () => {
      if (button.disabled) return;
      button.disabled = true;
      button.textContent = 'Carregando…';
      files.hidden = false;
      status.textContent = 'Carregando os arquivos da simulação.';
      status.focus({ preventScroll: true });
      try {
        await loader.load(({ completed, total }) => {
          progress.max = total;
          progress.value = completed;
          count.textContent = `${completed} de ${total} arquivos`;
        });
      } catch {
        status.textContent = 'Alguns arquivos não carregaram. Os arquivos já carregados serão reaproveitados.';
        button.textContent = 'Tentar novamente';
        button.disabled = false;
        button.focus({ preventScroll: true });
        return;
      }
      resolve();
    });
  });
}
