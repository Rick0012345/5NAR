# Validação dos sprites a 25 quadros por segundo

No Chromium local, Marina e a planta exibiram 306 quadros cada em 12,2 segundos, sem saltos na amostra contínua e com ciclos de aproximadamente 6 segundos. Antes de limitar a decodificação às duas páginas mais próximas, o mesmo teste mediu aproximadamente 15 quadros por segundo e intervalos de até 883 ms entre atualizações. A versão final abriu o primeiro quadro dos pacientes em cerca de 1,0 a 1,35 segundo no teste local.

- Nas cinco rodadas, conferi os quadros 49 e 50, 99 e 100, e 149 e 0. Todos estavam na página esperada e tinham conteúdo no ponto amostrado. O teste que leu pixels durante o desenho observou um salto de um quadro em três pacientes, com intervalos de 67 a 84 ms. A amostra sem leitura de pixels não registrou saltos em Marina ou na planta.
- A pausa preservou o quadro ao perguntar, observar e verificar sinais vitais. A boca acompanhou a reprodução do WAV ao retomar e parou no modo de movimento reduzido. As cinco rodadas, o resumo e o reinício passaram sem erro de console ou HTTP.
- Entrei em tela cheia pelo teclado e saí com Esc. Em 390 px não houve rolagem horizontal. A conferência foi feita com a largura do celular emulada no Chromium.
- Na montagem de cinco momentos da planta, as folhas mudam e o vaso e as bordas amostradas coincidem com o cenário original. Não observei junção aparente entre o recorte e o fundo.
- A suíte automatizada passou nos 19 testes.

## Evidências

- [Cadência sem leitura de pixels](../output/playwright/qa25-cadencia-bitmap.txt)
- [Cadência anterior à correção](../output/playwright/qa25-cadencia.txt)
- [Quadros de transição e tempo de carga dos cinco pacientes](../output/playwright/qa25-atores-bitmap.txt)
- [Cinco momentos da planta](../output/playwright/qa25-planta-comparacao.png) e [comparação das bordas](../output/playwright/qa25-planta-bordas.txt)
- [Tela cheia](../output/playwright/qa25-fullscreen.png) e [Marina falando em 390 px](../output/playwright/qa25-390-marina-fala.png)
