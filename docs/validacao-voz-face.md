# Validação da voz e da animação facial

No Chromium, o protótipo ficou em silêncio na abertura. Ativar vozes pelo teclado iniciou a reprodução do WAV local. Na fala inicial de Marina, a boca abriu e fechou de acordo com os níveis do áudio. O teste observou o avanço do tempo do arquivo no navegador. O conteúdo foi conferido separadamente por transcrição automática, conforme docs/vozes.md. Não houve escuta humana nem avaliação nativa do áudio pelo Codex.

- Repetir fala voltou ao início. Observar e verificar sinais vitais mantiveram a fala corrente. Três perguntas rápidas deixaram apenas a última fala tocando.
- Silenciar e decidir interromperam a voz e fecharam a boca. As aberturas certas tocaram nas trocas de paciente com a voz ativada. O resumo ficou silencioso. Ao reiniciar com a voz ainda ativada, a primeira fala voltou a tocar. Um evento de aba oculta simulado interrompeu o áudio, que permaneceu parado ao retornar.
- A pausa visual e a preferência de movimento reduzido ocultaram o piscar e a boca animada enquanto o WAV continuou. Observei Marina piscar em tempo real. Inspecionei também os cinco retratos com a fase do piscar selecionada no teste. Os ciclos foram de 5,7 a 7,4 segundos.
- Completei as cinco rodadas em 390 px. Os controles ficaram disponíveis pelo teclado, as etiquetas não se sobrepuseram e não houve rolagem horizontal nem erro de console no percurso normal. Capturei também a tela de 1440 px.
- Simulei manifesto indisponível, bloqueio de reprodução e WAV ausente. Em cada caso, a interface mostrou o erro e Repetir fala retomou a reprodução depois que a falha simulada deixou de ocorrer.

## Evidências

- [Percurso normal](../output/playwright/qa-voz-face-fluxo.txt)
- [Recuperação de falhas](../output/playwright/qa-voz-face-recuperacao.txt)
- [Ciclos de piscar](../output/playwright/qa-voz-face-piscar.txt)
- [Tela de 1440 px](../output/playwright/qa-voz-face-1440.png)
- Capturas em 390 px do piscar de [Marina](../output/playwright/qa-voz-face-390-marina-piscar.png), [Roberto](../output/playwright/qa-voz-face-390-roberto-piscar.png), [Lúcia](../output/playwright/qa-voz-face-390-lucia-piscar.png), [André](../output/playwright/qa-voz-face-390-andre-piscar.png) e [Helena](../output/playwright/qa-voz-face-390-helena-piscar.png).

