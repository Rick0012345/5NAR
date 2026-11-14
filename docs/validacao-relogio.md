# Validação do relógio de parede

No Chromium, o relógio começou às 16h20. Em quatro intervalos completos medidos na tela, o ponteiro dos segundos avançou em 1.016, 1.000, 1.000 e 1.083 ms. No recorte ampliado, os ponteiros ficaram legíveis e sem marcas aparentes das posições anteriores ou junção visível no mostrador.

- A pausa pelo teclado e a preferência de movimento reduzido congelaram o relógio. Ao retomar, ele voltou a avançar. A troca de Marina para Roberto preservou a hora, o segundo e o quadro da planta durante a pausa.
- Fazer uma pergunta manteve o mesmo desenho de fundo. O WAV tocou e a boca animou. A cena em 390 px ficou sem rolagem horizontal. O fluxo terminou sem erros no console ou falhas HTTP.
- Na medição isolada de 12,2 segundos, a personagem e a planta exibiram 306 quadros cada, sem saltos detectados. O ciclo de ambas continuou em cerca de seis segundos. Uma primeira medição com outra instância aberta apresentou intervalos de até 167 ms.
- Os 21 testes automatizados passaram.

## Evidências

- [Cena em desktop](../output/playwright/qa-relogio-1440.png), [mostrador ampliado](../output/playwright/qa-relogio-detalhe.png) e [cena em 390 px](../output/playwright/qa-relogio-390.png)
- [Relógio, pausa e troca de paciente](../output/playwright/qa-relogio-fluxo.txt) e [cadência da personagem e da planta](../output/playwright/qa-relogio-cadencia.txt)
