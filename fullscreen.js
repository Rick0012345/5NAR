const page = document.documentElement;
const button = document.getElementById('fullscreen-toggle');
const status = document.getElementById('fullscreen-status');
let changing = false;

function syncFullscreen() {
  button.textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia';
  status.textContent = '';
}

document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('keydown', event => {
  if (document.querySelector('dialog[open]')) return;
  if (event.key === 'Escape' && document.fullscreenElement && !event.defaultPrevented) toggleFullscreen();
});
button.addEventListener('click', toggleFullscreen);

async function toggleFullscreen() {
  if (changing) return;

  const exiting = Boolean(document.fullscreenElement);
  if (!exiting && (!document.fullscreenEnabled || !page.requestFullscreen)) {
    status.textContent = 'A tela cheia está indisponível neste navegador ou nesta janela.';
    return;
  }

  changing = true;
  status.textContent = '';
  try {
    if (exiting) await document.exitFullscreen();
    else await page.requestFullscreen();
    syncFullscreen();
  } catch {
    status.textContent = exiting
      ? 'Não foi possível sair da tela cheia. Pressione Esc.'
      : 'Não foi possível abrir a tela cheia. Tente novamente.';
  } finally {
    changing = false;
  }
}
