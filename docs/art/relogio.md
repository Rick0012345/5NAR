# Relógio da parede

O relógio usa três folhas de sprites, cada uma com 60 posições do ponteiro. Os ponteiros foram extraídos do desenho original e preparados em `scripts/bake-clock.js`; as variantes de horas, minutos e segundos usam comprimentos e espessuras diferentes. O mostrador sem ponteiros foi editado pela ferramenta nativa de imagem, usando o cenário original como referência. Só o recorte do relógio é aplicado na cena.

O plantão começa às 16:20. O ponteiro de segundos troca de quadro uma vez por segundo; minutos e horas avançam conforme o tempo ativo acumulado. O mostrador conserva o ritmo de um relógio de parede, enquanto personagens e folhas mantêm 25 FPS. Não há shader, deformação ou rotação da imagem do cenário durante a reprodução.

O mesmo relógio de animação controla a pausa e a preferência de movimento reduzido. Ocultar a aba não acumula tempo no retorno. O horário continua entre pacientes. A nova camada adiciona três folhas de 1280 × 768 pixels e não usa chamadas externas ao jogar.

Arquivos: `clock-time.js`, `clock-sprites.js`, integração em `ambient-sprites.js`, assets `assets/sprites-v2/clock-*.png`. O sprite anterior do ambiente e o cenário original permanecem preservados.
