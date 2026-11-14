# Correção da iluminação das expressões

O recorte original copiava a pele de `faces-v1` diretamente sobre o vídeo do paciente. As duas imagens tinham iluminação diferente; a borda elíptica tornava visível uma região mais clara na boca e, em algumas piscadas, nos olhos.

`face-blend.js` usa a pele do quadro atual como limite de cor e transfere os detalhes da expressão com uma correção harmônica local. A margem tem transição de dois pixels; os pixels externos ao recorte ficam intactos. Os deslocamentos por quadro continuam sendo aplicados para acompanhar o rosto.

O cálculo acontece em recortes pequenos, separados do canvas principal, e fica armazenado por quadro para as próximas repetições. As folhas de animação, o áudio, a cadência e as artes originais não foram alterados. O caminho estático de carregamento foi conferido com atraso de sete segundos: o retrato original e as expressões correspondentes não exibiram a diferença de luz encontrada no vídeo.

Os testes verificam que pele clara uniforme não ilumina uma imagem mais escura e que a expressão é transferida sem alterar pixels externos ou transparência. A revisão no navegador cobre fala e piscada dos cinco pacientes; os registros estão em `docs/validacao-rosto.md`.
