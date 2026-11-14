# Validação da animação facial

Comparei a imagem do defeito com as capturas de Marina em repouso, falando e piscando. A mancha clara ao redor da boca não apareceu nas capturas corrigidas. Inspecionei os mesmos estados dos cinco pacientes. As regiões animadas acompanharam o rosto sem contorno elíptico aparente.

- Com a pausa visual e a preferência de movimento reduzido, a boca parou de animar e o áudio continuou. Ao simular atraso nas folhas de Marina, a imagem inicial reproduziu a fala com a boca animada e sem a mancha aparente na captura.
- No ensaio isolado de 12,2 s, a personagem e a planta exibiram 306 quadros cada, sem saltos observados. Foram observados 207 quadros de fala e 10 de piscar, com três repetições da fala. Um ensaio anterior em condições de execução diferentes exibiu 202 quadros da personagem no mesmo intervalo. A queda não se repetiu no ensaio isolado.
- Completei as cinco rodadas no Chromium. O resumo mostrou cinco registros, sem erros de console ou falhas HTTP. A janela de 390 px ficou sem rolagem horizontal. Os 23 testes automatizados passaram.

## Evidências

- Marina [falando](../output/playwright/qa-face-marina-speaking.png), [piscando](../output/playwright/qa-face-marina-blink.png) e [em repouso](../output/playwright/qa-face-marina-rest.png)
- [Imagem inicial com carregamento atrasado](../output/playwright/qa-face-fallback.png)
- [Cinco pacientes e primeira medição](../output/playwright/qa-face-fluxo.txt) e [cadência isolada](../output/playwright/qa-face-cadencia.txt)
