import {wireActorMotion} from './actor-motion.js';
import {wireAmbientSprites} from './ambient-sprites.js';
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
    <div class="room-label"><span class="live"></span>Consultório 01</div>
    <div class="patient-tag"><strong>${patient.name}</strong><span>${patient.age} anos · ${patient.job}</span></div>
    <span class="perspective-label">Você está na mesa de triagem</span>
    <button class="motion-toggle" type="button" aria-pressed="false">Pausar movimento</button>
  </div>`;
}

let paused = false;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

export function wireScene() {
  const motionOff = paused || document.hidden || reducedMotion.matches;
  document.documentElement.classList.toggle('motion-off', motionOff);
  const room = document.querySelector('.first-person');
  if (!room) return;
  wireActorMotion(room.querySelector('.patient-art'));
  const button = room.querySelector('.motion-toggle');
  room.classList.toggle('motion-paused', motionOff);
  wireAmbientSprites(room);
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

