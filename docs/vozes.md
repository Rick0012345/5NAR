# Vozes do Plantão

As 25 falas foram geradas em português brasileiro com o modelo `gemini-3.8-flash-tts`. O script lê as falas de `cases.js` e envia o texto integral. A direção de interpretação segue em um campo separado da API. [Documentação do Gemini](https://aistudio.google.com/docs/speech-generation)

| Personagem | Voz Gemini | Direção |
| --- | --- | --- |
| Marina | Aoede | Tom cordial, desconforto leve |
| Roberto | Algenib | Angústia contida e pausas curtas para respirar |
| Lúcia | Kore | Cansaço leve, fala clara e direta |
| André | Puck | Conversa jovem e tranquila |
| Helena | Despina | Fala com esforço e pausas, mantendo as palavras compreensíveis |

Os arquivos estão em `assets/audio/<personagem>/<fala>.wav`, em PCM mono, 24 kHz e 16 bits. O manifesto `assets/audio/manifest.json` registra o texto original e os níveis de volume medidos 30 vezes por segundo para animar a boca durante a reprodução.

## Verificação

```powershell
node scripts/generate-voices.mjs --verify
```

A verificação local encontrou os 25 WAV, com 130,76 segundos no total, e conferiu formato, presença de sinal, ausência de amostras saturadas e correspondência entre áudio, níveis do manifesto e texto do roteiro. A transcrição automática com Whisper e Gemini 4 Hydrogen conferiu o conteúdo das 25 falas, com revisão das tomadas substituídas. Algumas pronúncias conservam reduções comuns da fala, como “pra” e “tá”. O texto do jogo mantém a forma original. A conferência das falas foi feita por transcrição automática.

A API reportou 7.250 tokens em 47 respostas de síntese bem-sucedidas, incluindo tomadas substituídas, e 19.767 tokens em dez respostas de revisão. Os números são de uso retornado pela API.

## Geração

Configure `GEMINI_API_KEY` no ambiente local ou indique um arquivo de configuração externo ao projeto com `--env-file`. O script mantém os arquivos existentes cujo texto, voz e medições correspondem ao manifesto. A opção `--replace` permite refazer uma fala específica.

```powershell
node scripts/generate-voices.mjs
node scripts/generate-voices.mjs --only marina.opening --replace
```
