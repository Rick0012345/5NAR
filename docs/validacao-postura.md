# Validação da postura da personagem

No Chromium, a cabeça inclinou e o tronco variou sem deslocar a base do retrato. A comparação com o rosto em repouso registrou diferença RGB média de 4,10 na cabeça e zero na parte inferior da personagem. A inspeção da cena de 1440 px confirmou o retrato na orientação correta, com mãos e colo no lugar.

- O mesmo canvas permaneceu ativo ao fazer uma pergunta. A inclinação continuou do ponto em que estava. A fala WAV acionou a boca no canvas, silenciar fechou a boca e a camada de olhos respondeu ao piscar.
- A pausa manteve a postura. A preferência de movimento reduzido voltou à posição de repouso. A simulação de aba oculta interrompeu o desenho de novos quadros.
- As cinco rodadas passaram em 390 px, sem rolagem horizontal. O resumo exibiu cinco registros. O canvas saiu da tela e os contextos WebGL foram liberados ao concluir. O console ficou sem erros e avisos durante o percurso.
- Com WebGL indisponível por simulação, o retrato original ficou visível e a animação de olhos e boca continuou pelas imagens. O WAV tocou nesse modo. A conferência observou a reprodução no navegador.

## Evidências

- [Postura inicial](../output/playwright/postura-a.png) e [inclinação](../output/playwright/postura-b.png)
- [Piscar](../output/playwright/qa-postura-piscar.png) e [fala](../output/playwright/qa-postura-fala.png)
- [Cena em 390 px](../output/playwright/qa-postura-390-marina.png) e [alternativa sem WebGL](../output/playwright/qa-postura-390-sem-webgl.png)
- [Registro do percurso](../output/playwright/qa-postura-fluxo.txt) e [teste sem WebGL](../output/playwright/qa-postura-sem-webgl.txt)
