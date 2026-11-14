# Validação dos sprites e da tela cheia

No Chromium, percorri as cinco rodadas a 390 px. Os cinco pacientes usaram sprites de 560 × 700 pixels e a cena ficou sem rolagem horizontal. Na amostra de Marina, passaram dez quadros consecutivos em 1,2 s, compatível com 8 quadros por segundo. A planta exibiu seis quadros distintos, com cerca de 250 ms por quadro e sem filtro. A comparação visual ampliada não revelou junção aparente no vaso ou no azulejo.

- Com a animação pausada, perguntas, observação e sinais vitais mantiveram o mesmo quadro do paciente. Ao retomar, a boca acompanhou o áudio local. A pausa e o movimento reduzido mantiveram o áudio e suprimiram a animação facial.
- A simulação de aba oculta congelou os sprites e interrompeu o áudio. Ao voltar, a animação prosseguiu e a voz permaneceu em silêncio. A decisão também interrompeu o áudio. O resumo mostrou cinco registros e o reinício voltou a Marina. O console ficou sem erros.
- No Chromium de desktop, entrei em tela cheia com Enter e saí tanto com Esc quanto pelo botão. O rótulo acompanhou o estado. Em 390 px, conferi o layout em uma janela redimensionada.

O teste observou reprodução e tempo do áudio no navegador. A escuta e a tela cheia em um celular físico não fizeram parte desta validação.

## Evidências

- [Registro dos cinco pacientes](../output/playwright/qa-sprites-atores.txt)
- [Registro da planta e da tela cheia](../output/playwright/qa-sprites-ambiente-fullscreen.txt)
- [Comparação dos seis quadros da planta](../output/playwright/qa-sprites-planta-comparacao.png)
- [Tela cheia no desktop](../output/playwright/qa-sprites-fullscreen-1440.png) e [tela em 390 px](../output/playwright/qa-sprites-390.png)
- [Fala de Marina em 390 px](../output/playwright/qa-sprites-marina-fala.png)
