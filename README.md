# Plantão

Jogo educativo de acolhimento e triagem em português. Você atende cinco pacientes fictícios em uma sala de triagem em primeira pessoa, com pixel art e vozes em português do Brasil.

**[Jogar online](https://207.180.239.208:12443/)**

## Rodar no computador

Instale o Node.js 22.16 ou mais recente e execute estes comandos. O jogo usa os arquivos do repositório e funciona sem instalar dependências npm.

```sh
git clone https://github.com/Rick0012345/5NAR.git
cd 5NAR
npm start
```

Abra [http://127.0.0.1:4173](http://127.0.0.1:4173) e clique em **Iniciar plantão**. A tela inicial mostra o progresso do carregamento de imagens, animações e vozes.

## Como jogar

1. **Converse e observe.** Clique no paciente para escolher perguntas. Algumas respostas abrem perguntas novas. Você também pode observar o paciente pelo menu de instrumentos.
2. **Confira os sinais vitais.** Use o estetoscópio e o aparelho de pressão na mesa. O menu de instrumentos oferece as outras medições.
3. **Abra a prancheta.** Consulte **Relato**, **Sinais** e **Respostas**. Em **Conduta**, escolha entre três prioridades didáticas e veja os comentários do roteiro. As setas da prancheta levam às fichas já visitadas.
4. **Revise o plantão.** Após o quinto atendimento, o resumo mostra quantas decisões ficaram alinhadas aos roteiros. Cada linha abre a ficha daquele paciente na seção **Conduta**. Use **Começar novo plantão** para voltar ao primeiro atendimento.

As conversas, os instrumentos e a prancheta ficam dentro da cena. No PC, use **Tela cheia** e **Sair da tela cheia** no cabeçalho. **Esc** fecha a prancheta durante a revisão.

Use **Ativar vozes** para ouvir os pacientes. **Repetir fala** reinicia a fala atual e **Silenciar vozes** desativa o áudio. A fala para quando você registra a decisão ou sai da aba. **Pausar movimento** controla as animações separadamente, e o jogo respeita a preferência do sistema por movimento reduzido.

O progresso dura enquanto a página está aberta. Atualizar a página inicia uma nova sessão. O jogo não armazena dados pessoais.

## Arte e som

- Os personagens têm 150 quadros, reproduzidos a 25 FPS em ciclos de seis segundos. A planta da direita e o relógio também usam sprites.
- O jogo inclui 25 falas pré-geradas em português do Brasil. A boca acompanha a intensidade e as pausas da gravação. Ao jogar, todo o áudio vem dos arquivos locais, sem chamadas à API do Gemini.
- As artes originais estão em `assets/pixel-v2`, as variações de olhos e boca em `assets/faces-v1` e as vozes em `assets/audio`. Veja também [os registros de arte](docs/art) e [o processo de geração das vozes](docs/vozes.md).

## Testes e publicação

Execute `npm test` para rodar os testes automatizados de voz, relógio e sprites. As instruções para empacotar o jogo e publicar na VPS estão no [guia de publicação](deploy/README.md).

## Uso educativo

Os casos são fictícios e precisam de revisão docente antes do uso em formação. A pontuação indica o alinhamento das escolhas com os roteiros. As três prioridades são categorias didáticas e não correspondem ao protocolo de Manchester. Use o jogo como simulação educativa e consulte o protocolo da sua instituição para decisões assistenciais.

[Referência sobre a classificação de risco na enfermagem](https://www.cofen.gov.br/resolucao-cofen-no-661-2021/) · [Documentação de geração de voz do Gemini](https://aistudio.google.com/docs/speech-generation)
