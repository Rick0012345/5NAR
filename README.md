# Plantão

Protótipo de um jogo de acolhimento e triagem, em português.

**[Jogar online](https://207.180.239.208:12443/)**

## Jogar

Com Node.js 22.16 ou superior instalado, clone este repositório, execute `npm start` nesta pasta e abra http://127.0.0.1:4173. O jogo não tem dependências npm para instalar.

```sh
git clone https://github.com/Rick0012345/5NAR.git
cd 5NAR
npm start
```
Faça perguntas, observe o paciente, verifique sinais vitais e escolha uma ação. Complete cinco rodadas para consultar o resumo. Atualizar a página reinicia a sessão; não há armazenamento de dados pessoais.

Clique em **Ativar vozes** para ouvir o paciente em português. As próximas respostas são reproduzidas automaticamente enquanto as vozes estiverem ativadas. **Repetir fala** reinicia a resposta atual; **Silenciar vozes** interrompe e desativa o áudio. Decidir a triagem ou sair da aba interrompe a fala. Voltar à aba não retoma o áudio sozinho.

**Pausar movimento** controla a parte visual, separadamente do áudio. A preferência de movimento reduzido do sistema desativa as animações.

No PC, clique em **Tela cheia** no cabeçalho. Use **Esc** ou **Sair da tela cheia** para voltar. O cenário fica à esquerda, a conversa abaixo e a ficha à direita; a ficha tem rolagem própria em telas menores.

## Escopo desta versão

- Cinco personagens fictícios, um por rodada, com conversas por opções.
- Cena em primeira pessoa com pixel art e retratos detalhados. Cada paciente tem 150 quadros de movimento, reproduzidos a 25 FPS, em ciclo de seis segundos.
- Piscadas e boca animadas por regiões do rosto, preservando as artes originais.
- Planta da direita com um ciclo de seis segundos a 25 FPS, extraído de vídeo com movimento discreto das folhas. A planta esquerda e a cortina ficam estáticas. Não há deformação de imagem no personagem ou no ambiente.
- Relógio da parede com ponteiros por sprites: segundos avançam a cada segundo e o horário continua entre pacientes. A pausa visual também congela o relógio.
- 25 falas pré-geradas em português com Gemini, uma voz por personagem.
- Boca acompanha intensidade e pausas da gravação; não é sincronização fonética de cada som.
- Três prioridades didáticas, revisão por atendimento, resumo e reinício.
- O jogo usa apenas arquivos locais. Não chama Gemini, não precisa de chave e não gera cobrança ao jogar. A geração das gravações foi uma etapa separada pela API Gemini.

Não há geração dinâmica de falas, fila simultânea nem protocolo clínico validado. As artes originais ficam em `assets/pixel-v2`, as variações de olhos/boca em `assets/faces-v1`, e as vozes em `assets/audio`. Prompts e decisões estão em `docs/art`.

Os roteiros precisam de revisão por docente antes de uso educacional real. As categorias não correspondem a Manchester nem definem tempos clínicos. Resultados avaliam correspondência com roteiros, não competência profissional. Movimento e vozes são ilustrativos e não representam medidas fisiológicas.

## Verificação

`npm test` executa os testes do controlador de voz e do relógio, das páginas e do descarte dos sprites. Os relatórios em `docs/` distinguem os testes automatizados, navegador, revisão de áudio e limitações. Celular físico e leitor de tela não foram certificados.

## Próximas possibilidades

Revisar casos com docente e escolher protocolo de referência; ampliar expressões e gestos; adicionar múltiplos pacientes e reavaliação durante a espera.

Referência de enquadramento profissional consultada: https://www.cofen.gov.br/resolucao-cofen-no-661-2021/ . Essa referência não valida os casos fictícios nem suas categorias.

Referência técnica de geração de voz: https://aistudio.google.com/docs/speech-generation . O processamento e o manifesto estão documentados em `docs/vozes.md`.




