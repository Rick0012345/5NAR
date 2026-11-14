# Movimento discreto sobre as artes aprovadas

Implementado no navegador, sem alterar os PNGs: entrada de 500 ms por opacidade; respiração visual com período de 5,6 s, deslocamento de 1 px e escala vertical máxima 1,006 ancorada na parte inferior; resposta de 220 ms por opacidade/deslocamento de 3 px.

Botão para pausar/ativar movimento, preservado entre atendimentos. Pausa congela a respiração, suprime transições de resposta e mantém a entrada concluída para o retrato ficar visível. Preferência de movimento reduzido desliga animações e rolagem suave do feedback; aba oculta pausa a respiração. Ao atualizar perguntas e ficha, elemento da cena e tempos das animações são preservados para evitar reinício perceptível. Não bloqueia cliques, respostas, urgência ou avanço.

Limites: transformação visual da imagem estática, não simulação fisiológica e não animação facial. Não há piscadas, articulação de boca, vídeo gerado ou sincronização de voz. As rotas de vídeo verificadas estão indisponíveis neste ambiente; nenhuma geração de vídeo foi executada.

Validação principal executada em Chromium: continuidade do tempo da respiração após perguntar; pausa; manutenção da pausa ao medir; retomada; ausência de animações com movimento reduzido. Revisão independente em docs/validacao-movimento.md.

Evolução preparada: a partir de cada retrato aprovado, produzir clipes separados de repouso, escuta e fala com câmera fixa, roupa/rosto/paleta preservados, sem movimentos clínicos improvisados. Integrar somente após revisar identidade, contorno transparente e repetição do clipe. Dublagem exige sua própria gravação/síntese.

