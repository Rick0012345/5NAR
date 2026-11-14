# Movimento a 25 FPS

Pedido: aumentar a cadência para 25 quadros por segundo e suavizar o movimento abrupto das folhas.

- Reextrair os vídeos locais dos cinco pacientes para 150 quadros em seis segundos. Quatro fontes têm 30 FPS; André tem 24 FPS e exige seis repetições de quadro para completar 150, sem inventar movimento por deformação.
- Dividir cada personagem em três páginas de 50 quadros, mantendo 560 × 700 por quadro. Manter os arquivos comprimidos e somente duas páginas decodificadas (atual e seguinte), fechando o ImageBitmap anterior. Os quadros 49/50 e 99/100 precisam continuar sem saltos. A primeira tentativa com três imagens DOM decodificadas apresentou pausas no teste e foi substituída.
- Gerar um ciclo novo e contido para a planta direita, com movimentos intermediários reais e câmera fixa. Conferir a emenda, o vaso imóvel e o fundo alinhado antes de substituir a animação de seis posições.
- Manter os originais e sprites-v1 para reversão. Salvar a nova versão em sprites-v2. Vozes, casos e tela cheia não mudam.
- Validar relógio a cada 40ms, seis segundos por ciclo, troca de páginas, pausa, visibilidade, boca e cinco pacientes no navegador. Fazer revisão independente e comparação visual da planta.
