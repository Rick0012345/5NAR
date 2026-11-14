# Validação do movimento na cena de triagem

No Chromium, a animação de respiração manteve o mesmo retrato e a mesma posição no ciclo ao fazer perguntas, observar a paciente e verificar sinais vitais. Com o movimento ativo, a nova resposta apareceu com uma transição breve.

- Acionei a pausa pelo teclado. A respiração parou, as novas respostas apareceram sem transição e os cinco retratos ficaram visíveis durante a troca de rodadas. A pausa permaneceu até ser desativada.
- A preferência de movimento reduzido removeu as animações do retrato e da resposta. A rolagem até o retorno da decisão foi imediata. Simulei a mudança de visibilidade do documento e conferi a pausa e a retomada da respiração.
- Em 390 px, o botão coube ao lado das etiquetas nos cinco atendimentos, sem sobreposição ou rolagem horizontal. Completei a sequência até o resumo de 5 em 5 e voltei à primeira paciente pelo teclado. O console ficou sem erros.

A conferência foi feita no Chromium, com a largura de uma tela de celular e a preferência de movimento emuladas.

- [Registro da execução](../output/playwright/qa-movimento-fluxo.txt)
- [Cena com movimento pausado](../output/playwright/qa-movimento-390-pausa.png)
- [Cena com movimento reduzido](../output/playwright/qa-movimento-390-reduzido.png)
