# Validação local do Plantão

O fluxo passou no Chromium, com o protótipo servido em `http://127.0.0.1:4173/`. A conferência incluiu desktop de 1440 px e janela de 390 px, sem rolagem horizontal na triagem ou no resumo.

- Completei os cinco atendimentos. Testei as quatro perguntas de Marina, a resposta no histórico e o bloqueio de perguntas repetidas. No celular, a última resposta ficou visível e o foco permaneceu no histórico.
- Verifiquei os sinais vitais e, em seguida, observei a paciente. As informações foram reveladas e o foco voltou para a ficha nos dois casos.
- Acionei ajuda imediata nos roteiros de Roberto e Helena antes de fazer perguntas. As escolhas e a coleta de informações ficaram bloqueadas após a decisão.
- Escolhi de propósito uma prioridade diferente da prevista para Lúcia. A interface exibiu a orientação de revisão, registrou o atendimento no resumo e apresentou o placar de 4 em 5.
- Usei Enter e Espaço nas perguntas e Tab para avançar após a decisão e para reiniciar no resumo. O reinício voltou à primeira paciente com perguntas e sinais vitais no estado inicial.
- A abertura em nova aba começou no topo, sem erro de console. A página, a folha de estilos e os dois scripts foram carregados do servidor local.

O teste cobre a interação do protótipo no Chromium. Os roteiros fictícios seguem pendentes de revisão clínica. A leitura em tecnologia assistiva e o uso em celular físico seguem sem teste.

## Evidências

- [Registro da execução](../output/playwright/qa-fluxo.txt)
- [Triagem no desktop](../output/playwright/qa-triagem-desktop.png)
- [Triagem em janela de 390 px](../output/playwright/qa-triagem-mobile-390.png)
- [Retorno após decisão em janela de 390 px](../output/playwright/qa-triagem-feedback-390.png)
- [Resumo em janela de 390 px](../output/playwright/qa-triagem-resumo-390.png)
