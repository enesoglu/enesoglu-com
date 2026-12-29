#!/usr/bin/env bash
# Prepares the server for automatic deploys. Run with sudo, next to enesoglu-deploy and the public key deploy.pub.
# Safe to run again, for example to install a new key or a new version of enesoglu-deploy.
set -euo pipefail
umask 022
cd "$(dirname "$(readlink -f "$0")")"
user=deploy-enesoglu
key=$(tr -d '\r' <deploy.pub)
[[ "$key" =~ ^ssh-ed25519\ [A-Za-z0-9+/=]+\ [a-z@.-]+$ ]] || { echo 'deploy.pub is not an ed25519 public key with a comment.' >&2; exit 1; }
[[ -L /srv/enesoglu/current ]] || { echo '/srv/enesoglu/current is missing; install the site first.' >&2; exit 1; }
bash -n enesoglu-deploy
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
echo "$user ALL=(root) NOPASSWD: /usr/local/sbin/enesoglu-deploy ^[0-9a-f]{40}\$" >"$tmp/sudoers"
visudo -cqf "$tmp/sudoers"
printf 'restrict,command="exec sudo -n /usr/local/sbin/enesoglu-deploy \\"$SSH_ORIGINAL_COMMAND\\"" %s\n' "$key" >"$tmp/authorized_keys"

id "$user" >/dev/null 2>&1 || useradd --create-home --shell /bin/bash "$user"
usermod --password '*' "$user"
install -d -o root -g root -m 755 "/home/$user" "/home/$user/.ssh"
install -o root -g root -m 644 "$tmp/authorized_keys" "/home/$user/.ssh/authorized_keys"
install -o root -g root -m 755 enesoglu-deploy /usr/local/sbin/enesoglu-deploy
install -o root -g root -m 440 "$tmp/sudoers" /etc/sudoers.d/enesoglu-deploy
visudo -cq
sudo -l -U "$user" | tail -n 1
echo 'Ready for automatic deploys.'
