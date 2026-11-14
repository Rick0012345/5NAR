# Piscadas, fala e voz em português

Escopo autorizado: manter as artes aprovadas, adicionar piscadas e movimento de fala, dublar as falas dos cinco personagens em português com Gemini.

Abordagem: preservar retratos base; criar uma variação de olhos fechados e boca entreaberta por personagem, sobrepor apenas regiões faciais e alternar por estado. A boca acompanha a intensidade do áudio, sem alegar sincronização fonética. Piscadas discretas com intervalos distintos por personagem. Sem substituir o cenário ou roupa.

Voz: 25 arquivos pré-gerados (queixa inicial e quatro respostas para cada personagem), texto idêntico ao roteiro. Áudio local durante o jogo; chave Gemini usada somente no gerador, nunca no navegador. Ativação por gesto do usuário, silenciar e repetir. Não disparar áudio na abertura sem consentimento de reprodução. Troca de resposta, decisão, troca de paciente, resumo e aba oculta interrompem a fala anterior; retorno de carregamento antigo não pode iniciar áudio fora de contexto. Falha de áudio mantém texto disponível e permite nova tentativa explícita.

Divisão: principal faz arte/face/runtime e integração; especialista de áudio faz gerador, WAVs e manifesto. Contrato: assets/audio/manifest.json com clips indexados por paciente.pergunta, src, text, duration, fps:30 e levels normalizados. Revisor independente testa concorrência e UI ao final.

Critérios: cinco rostos preservados; olho fecha e abre; boca abre durante voz e fecha no silêncio/final/interrupção; nenhuma sobreposição de falas; áudio bloqueado não anima boca; pausa visual e movimento reduzido desativam face sem bloquear áudio; 25 falas existentes; perguntas/decisões/rodadas intactas; teclado e 390px; rede externa ausente em runtime.

Reversão: artes originais não são substituídas; variações faciais ficam em assets/faces-v1; modo sem áudio e movimento reduzido conservam a experiência textual.
