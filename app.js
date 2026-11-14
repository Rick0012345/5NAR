import {scene, wireScene, portraitId, setMouthLevel} from './scene.js';
import {VoicePlayer} from './voice-player.js';
import {cases, questions, priorities} from './cases.js';
const app = document.querySelector('#app');
let round = 0, asked = new Set(), measured = false, observed = false, decision = null, results = [], dialogue = [];
const voice = new VoicePlayer({onState: updateVoiceControls, onLevel: setMouthLevel});
function updateVoiceControls(state) {
 const toggle = app.querySelector('#voice-toggle');
 if (!toggle) return;
 toggle.textContent = state.enabled ? 'Silenciar vozes' : 'Ativar vozes';
 toggle.setAttribute('aria-pressed', String(state.enabled));
 const replay = app.querySelector('#voice-replay');
 replay.disabled = !state.enabled || !state.clipId;
 const labels = {off:'Vozes em português · Gemini',idle:state.clipId?'Pronto para ouvir novamente.':'Atendimento concluído.',loading:'Carregando fala…',playing:'Paciente falando…',error:state.error};
 app.querySelector('#voice-status').textContent = labels[state.status] || '';
}
function wireVoiceControls() {
 app.querySelector('#voice-toggle').onclick = () => voice.state.enabled ? voice.mute() : voice.enable();
 app.querySelector('#voice-replay').onclick = () => voice.replay();
 updateVoiceControls(voice.state);
}
function render(focus, animateReply = false) {
 const p=cases[round];
 if(round>=cases.length){summary();return;}
 const previousRoom = app.querySelector('.first-person');
 const motionTimes = previousRoom?.querySelector('.patient-art')?.getAnimations({subtree:true}).map(a => ({name:a.animationName,time:a.currentTime})) || [];
 app.innerHTML=`<div class="heading"><div><p class="eyebrow">Hospital Escola · Recepção</p><h1>Sala de triagem</h1><p>Escute com atenção. Investigue. Escolha o próximo cuidado.</p></div><div class="round"><strong>Rodada ${round+1}<span> / 5</span></strong><div class="dots">${cases.map((_,i)=>`<i class="${i<=round?'filled':''}"></i>`).join('')}</div></div></div>
 <div class="layout"><section class="encounter" aria-label="Atendimento">${scene(p)}
 <div class="conversation"><div class="section-heading"><h2>Conversa com ${p.name}</h2><span>${asked.size} de 4 perguntas</span></div><div class="voice-controls"><button id="voice-toggle" type="button" aria-pressed="false">Ativar vozes</button><button id="voice-replay" type="button" disabled>Repetir fala</button><span id="voice-status" class="voice-status" role="status" aria-live="polite">Vozes em português · Gemini</span></div><div class="dialogue" tabindex="0" aria-label="Histórico da conversa">${dialogue.map(d=>`<div class="message ${d.who==='Você'?'self':''}"><small>${d.who}</small><p>${d.text}</p></div>`).join('')}</div><div id="response" class="sr-only" aria-live="polite">${dialogue.at(-1)?.text||''}</div><div class="questions">${questions.map(([id,label])=>`<button data-question="${id}" ${asked.has(id)||decision?'disabled':''}><span>${label}</span><b>${asked.has(id)?'✓':'+'}</b></button>`).join('')}</div></div></section>
 <aside><section class="sheet" tabindex="-1" aria-label="Ficha atualizada"><div class="section-heading"><h2>Ficha de acolhimento</h2><span class="paper-icon">▤</span></div><p class="muted">Paciente ${String(round+1).padStart(2,'0')} · Plantão de treinamento</p><h3>Queixa principal</h3><p>${p.opening}</p><h3>Observação inicial</h3>${observed?`<p>${p.observation}</p>`:`<button class="outline" id="observe" ${decision?'disabled':''}>Observar o paciente</button>`}<div class="section-heading vitals-title"><h3>Sinais vitais</h3><span>${measured?'Verificados':'Não verificados'}</span></div><div class="vitals">${['Pressão arterial','Frequência cardíaca','Frequência respiratória','Saturação de O₂','Temperatura'].map((label,i)=>`<div><span>${label}</span><strong>${measured?p.vitals[i]:'—'}</strong></div>`).join('')}</div>${!measured?`<button class="outline" id="measure" ${decision?'disabled':''}>Verificar sinais vitais</button>`:''}</section>
 <section class="decision"><h2>Qual é o próximo passo?</h2><p class="muted">Prioridades simplificadas para esta simulação.</p>${priorities.map(o=>`<button class="priority ${o.id} ${decision===o.id?'selected':''}" data-priority="${o.id}" ${decision?'disabled':''}><i></i><span><strong>${o.label}</strong><small>${o.detail}</small></span></button>`).join('')}<p class="hint">Se reconhecer sinais de alarme, acione ajuda sem esperar completar a ficha.</p></section></aside></div>
 ${decision?feedback(p):`<div class="mentor"><span>✦</span><p><strong>Seu primeiro plantão, com orientação.</strong> Faça as perguntas que considerar relevantes. Você pode consultar a conversa antes de decidir.</p></div>`}`;
 const nextRoom = app.querySelector('.first-person');
 if (previousRoom?.dataset.patient === nextRoom.dataset.patient) {
   nextRoom.replaceWith(previousRoom);
   previousRoom.querySelector('.patient-art').getAnimations({subtree:true}).forEach(a => {
     const previous = motionTimes.find(t => t.name === a.animationName);
     if (previous && previous.time !== null) a.currentTime = previous.time;
   });
 }
 wireScene();
 wireVoiceControls();
 if (animateReply) app.querySelector('.message:last-child')?.classList.add('reply-arrive');
 app.querySelectorAll('[data-question]').forEach(b=>b.onclick=()=>{if(decision||asked.has(b.dataset.question))return;const id=b.dataset.question;asked.add(id);dialogue.push({who:'Você',text:questions.find(q=>q[0]===id)[1]},{who:p.name,text:p[id]});render(undefined,true);voice.setClip(portraitId(p)+'.'+id);app.querySelector('.dialogue').scrollTop=99999;const next=app.querySelector('[data-question]:not(:disabled)');(next||app.querySelector('.dialogue')).focus({preventScroll:true});app.querySelector('.dialogue').scrollIntoView({block:'nearest'});});
 const observe=app.querySelector('#observe');if(observe)observe.onclick=()=>{observed=true;render('.sheet');};
 const measure=app.querySelector('#measure');if(measure)measure.onclick=()=>{measured=true;render('.sheet');};
 app.querySelectorAll('[data-priority]').forEach(b=>b.onclick=()=>{if(decision)return;voice.setClip(null);decision=b.dataset.priority;results.push({name:p.name,correct:decision===p.priority,choice:decision,asked:[...asked],measured,observed});render('#feedback');app.querySelector('#feedback').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});});
 const next=app.querySelector('#next');if(next)next.onclick=()=>{round++;startRound();window.scrollTo(0,0);};
 if(focus)app.querySelector(focus)?.focus({preventScroll:true});
}
function feedback(p){const correct=decision===p.priority;const missing=p.key.filter(k=>!asked.has(k));return `<section id="feedback" class="feedback" tabindex="-1"><span class="eyebrow">Pausa para aprender</span><h2>${correct?'Decisão alinhada ao cenário':'Vamos rever essa decisão'}</h2><p>${p.reason}</p><p><strong>Para levar ao próximo atendimento:</strong> ${p.lesson}</p>${missing.length?`<p>Para aprofundar sua avaliação, explore: ${missing.map(k=>questions.find(q=>q[0]===k)[1]).join(' / ')}</p>`:''}<p class="muted">Esta comparação considera apenas o roteiro fictício, não certifica competência clínica.</p><button class="primary" id="next">${round===4?'Ver resumo do plantão':'Chamar próximo paciente'} <span>→</span></button></section>`;}
function summary(){app.innerHTML=`<section class="summary"><span class="cross">✚</span><p class="eyebrow">Cinco encontros. Um primeiro passo.</p><h1>Plantão concluído</h1><p>Você acolheu cinco pessoas e praticou decisões diferentes.</p><div class="score"><strong>${results.filter(r=>r.correct).length}<span> / 5</span></strong><p>decisões alinhadas aos roteiros</p></div><div class="results">${results.map((r,i)=>`<article><span>${i+1}</span><div><h2>${r.name}</h2><p>${priorities.find(p=>p.id===r.choice).label}</p><small>${cases[i].lesson}</small></div><b>${r.correct?'Alinhada':'Revisar'}</b></article>`).join('')}</div><p class="muted">Resultado de uma demonstração, não de uma avaliação profissional. Os casos precisam de validação docente antes do uso em formação.</p><button class="primary" id="restart">Começar novo plantão ↻</button></section>`;app.querySelector('#restart').onclick=()=>{round=0;results=[];startRound();window.scrollTo(0,0);};app.querySelector('h1').tabIndex=-1;app.querySelector('h1').focus();}
function startRound(){voice.setClip(null);asked=new Set();measured=false;observed=false;decision=null;if(round<cases.length)dialogue=[{who:cases[round].name,text:cases[round].opening}];render(round<cases.length?'[data-question]':null);if(round<cases.length)voice.setClip(portraitId(cases[round])+'.opening');}
startRound();








