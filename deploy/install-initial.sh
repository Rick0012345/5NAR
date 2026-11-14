#!/bin/sh
# Instalação inicial. Execute como root, após transferir o pacote e a configuração.
set -eu

release=${1:?Informe a release}
expected_hash=${2:?Informe SHA-256 do pacote}
config_hash=${3:?Informe SHA-256 da configuração Nginx}
case "$release" in *[!a-zA-Z0-9-]*|'') exit 2 ;; esac
for digest in "$expected_hash" "$config_hash"; do
    case "$digest" in *[!a-f0-9]*|'') exit 2 ;; esac
    [ ${#digest} -eq 64 ] || exit 2
done
incoming="/root/plantao-incoming/$release"
archive="$incoming/package.tar.gz"
config="$incoming/nginx.conf"
base=/opt/plantao
target="$base/releases/$release"
available=/etc/nginx/sites-available/plantao
enabled=/etc/nginx/sites-enabled/plantao

[ "$(id -u)" -eq 0 ]
for directory in /root/plantao-incoming "$incoming"; do
    if [ -L "$directory" ] || [ "$(stat -c '%u:%a' "$directory")" != 0:700 ]; then
        echo "Diretório de entrada deve pertencer ao root e ter modo 700: $directory" >&2
        exit 1
    fi
done
for file in "$archive" "$config"; do
    if [ ! -f "$file" ] || [ -L "$file" ]; then
        echo "Arquivo de entrada inválido: $file" >&2
        exit 1
    fi
done
for destination in "$available" "$enabled" "$base/current" "$target"; do
    if [ -e "$destination" ] || [ -L "$destination" ]; then
        echo "O caminho de destino já existe: $destination" >&2
        exit 1
    fi
done
listeners=$(ss -H -lnt)
if printf '%s\n' "$listeners" | awk '{print $4}' | grep -qE ':12443$'; then
    echo 'Porta 12443 já está em uso.' >&2
    exit 1
fi
firewall_status=$(ufw status)
if printf '%s\n' "$firewall_status" | grep -q 12443; then
    echo 'Já existe uma regra para 12443; revisar antes de instalar.' >&2
    exit 1
fi
systemctl is-active --quiet nginx
nginx -t
printf '%s  %s\n' "$expected_hash" "$archive" | sha256sum -c -
printf '%s  %s\n' "$config_hash" "$config" | sha256sum -c -

staging=''
temporary_config=''
created_current=0
created_available=0
created_enabled=0
attempted_firewall=0
rollback() {
    status=$?
    trap - EXIT HUP INT TERM
    cleanup_failed=0
    if [ -n "$staging" ]; then
        rm -rf -- "$staging" || cleanup_failed=1
    fi
    if [ -n "$temporary_config" ]; then
        rm -f -- "$temporary_config" || cleanup_failed=1
    fi
    if [ "$status" -ne 0 ]; then
        [ "$created_enabled" -eq 0 ] || rm -f -- "$enabled" || cleanup_failed=1
        [ "$created_available" -eq 0 ] || rm -f -- "$available" || cleanup_failed=1
        [ "$created_current" -eq 0 ] || rm -f -- "$base/current" || cleanup_failed=1
        if [ "$created_enabled" -eq 1 ]; then
            if nginx -t; then
                systemctl reload nginx || cleanup_failed=1
            else
                cleanup_failed=1
            fi
        fi
        if [ "$attempted_firewall" -eq 1 ]; then
            ufw --force delete allow 12443/tcp || cleanup_failed=1
        fi
        if [ "$cleanup_failed" -eq 0 ]; then
            echo 'Publicação não concluída. A reversão terminou.' >&2
        else
            echo 'Publicação não concluída. Uma ou mais etapas da reversão falharam.' >&2
        fi
    elif [ "$cleanup_failed" -ne 0 ]; then
        echo 'Publicação concluída. A remoção de arquivos temporários falhou.' >&2
    fi
    exit "$status"
}
trap rollback EXIT
trap 'exit 1' HUP INT TERM

install -d -m 755 "$base" "$base/releases"
staging=$(mktemp -d "$base/releases/.staging-$release.XXXXXXXX")
tar -xzf "$archive" -C "$staging" --no-same-owner --no-same-permissions
(cd "$staging" && sha256sum -c SHA256SUMS)
find "$staging" -type d -exec chmod 755 {} +
find "$staging" -type f -exec chmod 644 {} +
mv -T --no-clobber -- "$staging" "$target"
if [ -d "$staging" ]; then
    echo "O caminho de release já existe: $target" >&2
    exit 1
fi
staging=''

ln -sT -- "$target" "$base/current"
created_current=1
temporary_config=$(mktemp /etc/nginx/sites-available/.plantao.XXXXXXXX)
install -m 644 "$config" "$temporary_config"
ln -T -- "$temporary_config" "$available"
created_available=1
ln -sT -- "$available" "$enabled"
created_enabled=1
nginx -t
systemctl reload nginx
curl --fail --silent --show-error --noproxy '*' --connect-timeout 5 --max-time 15 \
    --resolve 207.180.239.208:12443:127.0.0.1 https://207.180.239.208:12443/ -o /dev/null
attempted_firewall=1
ufw allow 12443/tcp comment 'Plantao triagem HTTPS'
echo "PUBLICADO $release https://207.180.239.208:12443/"
