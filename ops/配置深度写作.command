#!/bin/zsh
set -eu
unsetopt XTRACE
hosts_file="${0:A:h}/hosts.local"
hosts=("${(@f)$(cat "$hosts_file")}")
[[ ${#hosts} == 2 ]] || exit 1
for host_ip in "${hosts[@]}"; do
  [[ "$host_ip" =~ '^[a-zA-Z0-9][a-zA-Z0-9.-]*$' ]] || exit 1
done
print '三站 DeepSeek Flash 写作 · 北京时间 20:00–07:00 · 每月合计预算 10 元'
print '请输入专用 DeepSeek API Key（隐藏输入），或输入 OFF 停止写作。'
read -rs editorial_key
print
editorial_pattern='^sk-[a-zA-Z0-9_-]{16,200}$'
if [[ "$editorial_key" != OFF && ! "$editorial_key" =~ $editorial_pattern ]]; then
  print '密钥格式不正确，未更改设置。'
  exit 1
fi
for host_ip in "${hosts[@]}"; do
  print -rn -- "$editorial_key" | /usr/bin/ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=12 root@"$host_ip" 'docker exec -i eva-landing-updater-1 node scripts/editor-key.mjs'
  print "$host_ip 已保存设置"
done
unset editorial_key
print '完成。下次谷时同步自动读取设置。'
