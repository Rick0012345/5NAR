# Revisão local do pacote de publicação

O pacote `f49e54ba4040e4a3da44` contém 75 arquivos públicos e 101.646.947 bytes descompactados. O arquivo compactado tem 99.416.829 bytes e SHA-256 `3847e134dc3b28202624e1e573a3876008d0fa86197001a994a0f7291a6b5115`. Comparei cada arquivo com a origem local e com `SHA256SUMS`. Conferi que o arquivo compactado contém os mesmos arquivos, além dos dois metadados, sem links ou caminhos fora do pacote.

Os manifestos apontam para 25 falas, 15 folhas de personagens e uma folha da planta. Todos os caminhos estão no pacote. Os demais arquivos são a interface, os módulos que ela importa e as imagens usadas no cenário. Nenhum script de instalação, teste, documento de trabalho, arquivo de ambiente ou metadado de release está na pasta servida. A configuração do Nginx usa a pasta `public`, desativa a listagem e bloqueia caminhos de arquivos privados. Os 23 testes passaram, e o instalador passou na verificação de sintaxe do shell.

## Achados no instalador revisado

1. Os testes de existência encadeados com `&&` podem deixar a execução continuar com `set -e` quando o primeiro teste falha. Reproduzi esse comportamento em um shell POSIX. Um arquivo Nginx existente pode ser sobrescrito e depois removido na reversão. A verificação precisa usar uma condição explícita que encerre a instalação antes de qualquer gravação.
2. A extração e a verificação interna ocorrem antes da rotina de reversão. Uma extração parcial, por exemplo por falta de espaço, pode deixar a pasta de release ocupada e bloquear uma nova tentativa. É possível extrair numa pasta temporária no mesmo volume e promover a pasta só após a verificação.
3. Se o recarregamento do Nginx falhar dentro da reversão, `set -e` pode interromper a rotina antes de remover a regra do firewall. Reproduzi a interrupção no shell. As etapas de reversão precisam tentar concluir separadamente e informar quando alguma falhar.
4. A verificação de HTTPS usa nomes e rede locais. Um limite de tempo e `--noproxy '*'` garantem que a verificação não fique pendente nem use um proxy configurado. Guardar os arquivos recebidos em diretório restrito antes de validá-los e usá-los também evita substituição por outro processo local durante a instalação.

A revisão foi restrita aos arquivos locais. O Nginx, o certificado, a porta, o firewall e a publicação externa continuam pendentes de verificação na VPS.
