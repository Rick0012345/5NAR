# Animação dos pacientes

Cada personagem tem uma sequência de repouso com 150 quadros em 6 segundos, reproduzida a 25 FPS. Cada sequência ocupa três folhas WebP com transparência, com 50 quadros de 560 × 700 pixels por folha. O arquivo `assets/sprites-v2/manifest.json` registra as folhas, seus intervalos de quadros e a geometria de cada paciente. A versão anterior a 8 FPS fica em `assets/sprites-v1`.

Os quadros vêm de vídeos gerados a partir dos retratos aprovados em `assets/pixel-v2`. O mesmo PNG foi enviado como entrada e imagem final ao Higgsfield. No Gemini, o mesmo PNG foi enviado duas vezes e a instrução identificou a primeira e a última imagem. A preparação mantém o mesmo enquadramento durante todo o vídeo e remove o verde do fundo e do contorno. A posição do rosto é medida a cada quadro pela região do nariz e das bochechas, entre os olhos e a boca. `faceOffsets` traz o deslocamento horizontal e vertical em pixels do quadro.

| Paciente | Origem do vídeo | FPS na origem |
| --- | --- | --- |
| Marina | Higgsfield · Wan 2.7 | 30 |
| Roberto | Higgsfield · Wan 2.7 | 30 |
| Lúcia | Higgsfield · Wan 2.7 | 30 |
| Helena | Higgsfield · Wan 2.7 | 30 |
| André | Google · Gemini Omni 1.2 Flash | 24 |

Para André, a cadência de 25 FPS repete seis quadros da fonte de 24 FPS, mantendo os 144 quadros originais e a duração de seis segundos. A extração usa os vídeos locais e preserva as poses da origem.

O Higgsfield aceitou e concluiu quatro clipes de seis segundos. O pedido de André retornou `not_enough_credits`. O clipe dele foi concluído no Gemini Omni 1.2 Flash, que reportou 34.752 tokens de saída de vídeo. A tabela pública do Higgsfield indica uma faixa estimada de US$ 1,20 a US$ 1,80 pelos quatro clipes. A tarifa pública do Google corresponde a aproximadamente US$ 0,42 pela saída de vídeo de André. Os valores são estimativas. [Wan 2.7](https://open.higgsfield.ai/models/wan/v2.7/image-to-video/playground) · [Preços do Gemini](https://aistudio.google.com/docs/pricing#gemini-omni-1.2-flash)

## Arquivos de revisão e comandos

Em `output/sprites-v1/<paciente>` ficam a entrada, o clipe e o recibo da geração. As medições a 25 FPS e a comparação visual de cinco momentos do vídeo com o retrato aprovado estão em `output/sprites-v2/<paciente>`. A extração usa FFmpeg, Python, Pillow, NumPy e OpenCV.

A verificação decodificou as 15 folhas e conferiu as regiões transparentes e opacas nos 750 quadros. Nenhum pixel com alfa superior a 80 e canal verde mais de 24 unidades acima do vermelho e do azul foi encontrado na faixa de três pixels do contorno. A correlação mínima na medição do rosto ficou entre 0,931 e 0,947. André teve deslocamento de até 7 pixels e os quatro outros rostos ficaram no mesmo ponto de registro.

```powershell
py scripts/pack-idle.py marina --publish
```
