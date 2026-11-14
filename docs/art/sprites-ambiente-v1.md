# Planta da direita por quadros

Fonte: ferramenta nativa de geração de imagens, com `assets/pixel-v2/room.png` como referência. Foram gerados um fundo sem a planta direita e uma folha transparente com seis desenhos do vaso e folhas, em três colunas por duas linhas. Arquivos: `assets/sprites-v1/room-clean.png` e `plant-right.png`.

O jogo conserva o cenário original e substitui somente a região x1095/y312/largura240/altura180 pela área equivalente do fundo limpo. Sobre ela desenha um quadro da planta. A folha tem 1536×1024; cada célula mede 512×512. Na cena, cada célula ocupa 260×213 em x1086/y304. Não há filtro SVG, shader, deformação ou interpolação geométrica.

São seis quadros distintos a 4 FPS, ciclo de 1,5 segundo. A planta esquerda e a cortina permanecem estáticas nesta versão. Pausa, aba oculta e preferência de movimento reduzido congelam o quadro atual; o tempo oculto não é acumulado. Se algum arquivo falhar, permanece o cenário original.

A inspeção visual no navegador conferiu encaixe do vaso no carrinho e preservação da parede. A arte é uma interpretação gerada a partir da planta original e não uma cópia pixel a pixel das folhas. As versões anteriores documentadas em ambiente-movimento.md e postura-v2.md são históricas e não descrevem o renderizador atual.

