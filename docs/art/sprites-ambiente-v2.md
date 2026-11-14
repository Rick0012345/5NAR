# Folhas a 25 FPS

A versão de seis posições a 4 FPS foi substituída por um vídeo de seis segundos gerado com Gemini Omni 1.2 Flash, usando a planta do cenário original como referência. O arquivo de origem e o recibo estão em `output/sprites-v2/plant-right`.

O vídeo contém 144 quadros a 24 FPS. A exportação mantém esses quadros e repete seis posições para reproduzir 150 quadros a 25 FPS durante seis segundos. Não usa mistura temporal, fade entre poses ou deformação para simular movimento. Um único ajuste de registro fixa o vídeo à imagem original; uma máscara limita a substituição à folhagem. Vaso, carrinho e margens conservam os pixels originais.

`assets/sprites-v2/plant.webp` tem 2400 × 2700 pixels, em dez colunas e quinze linhas de 240 × 180. `plant.json` informa a cadência e a posição do recorte na sala. O canvas copia cada quadro para x1095/y312, mantendo o restante da sala intacto.

A diferença RGB média na emenda do ciclo foi 0,992 em escala de 0 a 255; o maior intervalo interno foi 1,071. Essa medição ajuda a detectar saltos, mas a aceitação depende também da inspeção no navegador. A geração anterior permanece em sprites-v1 como histórico.
