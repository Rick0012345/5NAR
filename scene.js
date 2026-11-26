import {wireActorMotion} from './actor-motion.js';
import {wireAmbientSprites} from './ambient-sprites.js';
import {wireMonitorSprites} from './monitor-sprites.js';
import {drawDeskDevice, drawToolCase} from './desk-device.js';
const portraits = {
  Marina: 'marina', Roberto: 'roberto', 'Lúcia': 'lucia', 'André': 'andre', Helena: 'helena'
};
export const portraitId = patient => portraits[patient.name];

function background() {
  return `<img class="room-art ambient-room" src="assets/pixel-v2/room.png" alt="Consultório em pixel art">`;
}
export function scene(patient) {
  const portrait = portraits[patient.name];
  return `<div class="room first-person" data-patient="${portrait}" role="group" aria-label="Visão em primeira pessoa, atrás da mesa de triagem">
    ${background()}
    <div class="patient-art" data-portrait="${portrait}" role="img" aria-label="${patient.name}, paciente à sua frente">
      <img class="patient-base" src="assets/pixel-v2/${portrait}.png" alt="${patient.name}, paciente à sua frente" fetchpriority="high">
      <img class="face-eyes" src="assets/faces-v1/${portrait}.png" alt="" aria-hidden="true">
      <img class="face-mouth" src="assets/faces-v1/${portrait}.png" alt="" aria-hidden="true">
    </div>
    <div class="desk-foreground" aria-hidden="true"></div>
    <canvas class="monitor-display" width="128" height="144" role="img" aria-label="Monitor com traçado ilustrativo"></canvas>
    <span class="monitor-caption" aria-hidden="true">Ilustrativo</span>
    <canvas class="pressure-device" width="190" height="110" aria-hidden="true"></canvas>
    <canvas class="tool-case" width="140" height="76" aria-hidden="true"></canvas>
    <button class="desk-object object-talk" type="button" data-desk-action="talk" aria-label="Conversar com paciente"><span>Conversar <b aria-hidden="true">↗</b></span></button>
    <button class="desk-object object-clipboard" type="button" data-desk-action="clipboard" aria-label="Abrir prancheta de atendimento"><span>Prancheta <b>↗</b></span></button>
    <button class="desk-object object-heart" type="button" data-desk-action="heart" aria-label="Usar estetoscópio para verificar frequência cardíaca"><span>Estetoscópio <b>↗</b></span></button>
    <button class="desk-object object-pressure" type="button" data-desk-action="pressure" aria-label="Usar aparelho de pressão arterial"><span>Medir pressão <b>↗</b></span></button>
    <button class="desk-object object-tools" type="button" data-desk-action="tools" aria-controls="scene-tools" aria-expanded="false"><span>Instrumentos <b aria-hidden="true">↗</b></span></button>
    <section class="scene-tools" id="scene-tools" aria-labelledby="scene-tools-title" hidden>
      <div class="scene-tools-heading">
        <h2 id="scene-tools-title">Instrumentos</h2>
        <button type="button" data-desk-action="tools" data-close-tools aria-label="Fechar instrumentos">Fechar</button>
      </div>
      <div class="scene-tools-grid">
        <button type="button" data-desk-action="oxygen">Oxímetro</button>
        <button type="button" data-desk-action="temperature">Termômetro</button>
        <button type="button" data-desk-action="respiration">Contar respirações</button>
        <button type="button" data-desk-action="observe">Observar paciente</button>
      </div>
    </section>
    <div class="patient-tag"><strong>${patient.name}</strong><span>${patient.age} anos · ${patient.job}</span></div>
    <button class="motion-toggle" type="button" aria-pressed="false">Pausar movimento</button>
  </div>`;
}

let paused = false;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const wiredDevices = new WeakSet();

function wireDeskDevices(room) {
  if (wiredDevices.has(room)) return;
  const pressureDevice = room.querySelector('.pressure-device');
  const updatePressure = () => drawDeskDevice(pressureDevice, room.dataset.pressure);
  updatePressure();
  drawToolCase(room.querySelector('.tool-case'));
  new MutationObserver(updatePressure).observe(room, {attributes: true, attributeFilter: ['data-pressure']});
  wiredDevices.add(room);
}

export function wireScene() {
  const motionOff = paused || document.hidden || reducedMotion.matches;
  document.documentElement.classList.toggle('motion-off', motionOff);
  const room = document.querySelector('.first-person');
  if (!room) return;
  wireActorMotion(room.querySelector('.patient-art'));
  const button = room.querySelector('.motion-toggle');
  room.classList.toggle('motion-paused', motionOff);
  wireAmbientSprites(room);
  wireMonitorSprites(room);
  wireDeskDevices(room);
  room.querySelectorAll('[data-desk-action]').forEach(control => {
    control.onclick = () => control.dispatchEvent(new CustomEvent('desk-action', {bubbles:true,detail:{action:control.dataset.deskAction}}));
  });
  if (motionOff) room.querySelector('.patient-art').getAnimations().filter(a=>a.animationName==='patient-arrive').forEach(a=>a.finish());
  button.disabled = reducedMotion.matches;
  button.setAttribute('aria-pressed', String(paused || reducedMotion.matches));
  button.textContent = reducedMotion.matches ? 'Movimento reduzido' : paused ? 'Ativar movimento' : 'Pausar movimento';
  button.onclick = () => { paused = !paused; wireScene(); };
}

export function setMouthLevel(level) {
  const actor = document.querySelector('.patient-art');
  if (actor) actor.classList.toggle('is-speaking', Number.isFinite(level) && level > 0.1);
}

document.addEventListener('visibilitychange', wireScene);
reducedMotion.addEventListener('change', wireScene);

