# Postura ancorada dos pacientes

Problema confirmado: a animação anterior aplicava translateY e scaleY ao retrato inteiro. Isso movia mãos, roupa, cabeça e base juntos, produzindo um efeito de flutuação.

Correção: removida a animação patient-breathe do contêiner. O contêiner tem apenas entrada por opacidade e não muda de posição ou tamanho durante o atendimento. Um renderizador WebGL usa as imagens aprovadas como texturas e aplica deformação localizada: expansão horizontal do tronco até 0,5%, inclinação lateral suave da cabeça com pausas e parte inferior estável. Nenhuma deformação a partir de 73% da altura do retrato. O efeito não é uma simulação fisiológica.

Olhos e boca usam as mesmas coordenadas deformadas do rosto. As imagens originais não foram alteradas. A variação de inclinação tem intervalos de repouso e defasagem entre os cinco personagens. O estado é mantido ao perguntar/observar/medir.

Pausa congela a pose; movimento reduzido mostra repouso; aba oculta deixa de desenhar. A troca de paciente libera texturas/contexto, e o resumo encerra o renderizador. Se WebGL estiver indisponível ou perder o contexto, as imagens com piscadas/fala continuam disponíveis como antes, sem o sobe-e-desce.

Limites: animação gráfica 2D das artes existentes; não é captura de atuação nem vídeo de movimentos corporais completos. O desenho em tela depende do suporte gráfico do navegador.

Verificação: revisão independente em docs/validacao-postura.md; capturas em output/playwright/postura-*.png. Os testes do controlador de áudio continuam separados.
