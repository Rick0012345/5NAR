# Publicação do Plantão na VPS

## Gerar o pacote local

Execute `node scripts/package-release.mjs` na raiz do projeto com Node.js 22 e `tar` disponíveis. O script gera `output/deployment/<release>/public`, `SHA256SUMS`, `release.json` e `output/deployment/<release>.tar.gz`. O identificador é o prefixo do SHA-256 do índice ordenado de arquivos e hashes. O manifesto da versão guarda o hash completo.

O diretório `public` contém a página, os módulos, os estilos e os recursos carregados no navegador. O arquivo de somatório e o manifesto da versão ficam ao lado de `public`.

## Instalar a versão

Para a primeira publicação, use `deploy/install-initial.sh RELEASE SHA256_PACOTE SHA256_CONFIG`. Ele espera `package.tar.gz` e `nginx.conf` em `/root/plantao-incoming/RELEASE/`. Tanto essa pasta quanto `/root/plantao-incoming` devem pertencer ao root e ter permissão `700`. O instalador verifica os hashes, valida os arquivos extraídos e o Nginx, testa o HTTPS local e abre a porta 12443. Se falhar, tenta desfazer a ativação e a regra de firewall. Ele recusa destinos existentes; as instruções abaixo servem também como referência para atualizações controladas.

1. Transfira o `.tar.gz` para a VPS e extraia em um diretório novo sob `/opt/plantao/releases/<release>`. Use `umask 022` e `tar --no-same-permissions --no-same-owner -xzf ARQUIVO -C DIRETÓRIO` para aplicar as permissões da VPS.
2. No diretório extraído, execute `sha256sum -c SHA256SUMS`. Verifique se o hash de `SHA256SUMS` corresponde a `sha256` em `release.json`.
3. Confira se o certificado em `/etc/letsencrypt/live/vinculo-ip/` atende ao IP `207.180.239.208` e se o Nginx pode usar a porta TCP 12443.
4. No contexto `http`, inclua `deploy/nginx-host.conf` pelo caminho usado na VPS para os sites habilitados. Valide com `nginx -t`.
5. Registre o destino anterior de `/opt/plantao/current`, se existir. Aponte o link para a nova versão com uma troca atômica e recarregue o Nginx se a configuração mudou.
6. Abra `https://207.180.239.208:12443/` e confira a primeira rodada, o controle de voz e o áudio. Verifique os tipos de conteúdo dos módulos, do WAV e dos WebPs. Confirme que `/SHA256SUMS`, `/release.json`, `/server.mjs` e `/scripts/` retornam `404`.

Para reverter, aponte `/opt/plantao/current` para o destino anterior e confirme a página pelo endereço HTTPS.
