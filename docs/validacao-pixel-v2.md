# Validação da cena em primeira pessoa

No Chromium, completei as cinco rodadas em janelas de 1440 px e 390 px. Em cada rodada, conferi que o cenário e o retrato correspondente carregaram, que o nome estava correto e que as ações voltaram ao estado inicial. As duas execuções terminaram com cinco registros, placar de 5 em 5 e reinício na primeira paciente.

- Usei Enter e Espaço nas perguntas. A última resposta ficou visível e o foco permaneceu no histórico. A ficha recebeu foco após verificar sinais vitais e observar a paciente.
- As decisões bloquearam as perguntas e as prioridades. Usei Tab e Enter para passar ao próximo atendimento e reiniciar após o resumo.
- Conferi as capturas da cena. Os cinco rostos e os nomes permaneceram visíveis. A mesa cobriu a parte inferior dos retratos sem ocultar as expressões. Em 390 px, o recorte esconde o monitor à direita e parte da prancheta à esquerda, com o tampo e o estetoscópio ainda visíveis.
- A triagem e o resumo ficaram sem rolagem horizontal. A execução terminou sem erros no console, respostas HTTP com falha ou requisições externas.

A validação cobriu interação e composição no Chromium. Celular físico, leitor de tela e revisão clínica dos roteiros seguem pendentes.

## Evidências

- [Registro da execução](../output/playwright/qa-pixel-v2-fluxo.txt)
- [Triagem em desktop](../output/playwright/qa-pixel-v2-1440.png)
- [Triagem em 390 px](../output/playwright/qa-pixel-v2-390.png)
- Capturas em 390 px de [Marina](../output/playwright/qa-pixel-v2-390-marina.png), [Roberto](../output/playwright/qa-pixel-v2-390-roberto.png), [Lúcia](../output/playwright/qa-pixel-v2-390-lucia.png), [André](../output/playwright/qa-pixel-v2-390-andre.png) e [Helena](../output/playwright/qa-pixel-v2-390-helena.png).
- [Resumo em 390 px](../output/playwright/qa-pixel-v2-390-resumo.png)
