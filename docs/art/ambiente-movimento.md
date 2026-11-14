# Movimento do consultório

Pedido: dar vida ao ambiente, incluindo as plantas ao fundo, mantendo a arte aprovada.

Implementação: a imagem original é apresentada em SVG, com deslocamento suave limitado por uma máscara nas duas folhagens e no interior da cortina. O ciclo de 14 segundos altera a forma do deslocamento e retorna ao início. Vasos, mobiliário, relógio, estrutura da janela e mesa ficam fora da máscara. Não foi gerado vídeo nem alterado o PNG original.

O botão de pausa e a preferência de movimento reduzido desativam o filtro. Ocultar a aba pausa a animação. Perguntar ou consultar a ficha preserva o tempo da animação ao reconstruir a interface. O enquadramento continua centralizado no celular.

Verificação principal: capturas do fundo isolado nos tempos 0, 3 e 7 segundos. Entre 0 e 7 s, a diferença média absoluta dos canais RGB foi 6,3244 na região da planta esquerda e 5,8618 na direita; regiões amostradas de armário, mesa e relógio tiveram diferença 0. As medições descrevem estas regiões e esta captura, não uma garantia de desempenho em todos os dispositivos.

Evidências: output/playwright/ambient-background-{0,3,7}.png; revisão independente em docs/validacao-ambiente.md. Sem alteração nos casos, gravações ou movimentos da boca.
