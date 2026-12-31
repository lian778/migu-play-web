#!/bin/zsh
# 由当前登录会话管理服务，关闭终端不影响页面。
set -u
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
project="${0:A:h}"
logs="$HOME/Library/Logs/migu-play-web"
label=local.migu-play-web.v21
url=http://127.0.0.1:4200/

function migu_unavailable {
  print -u2 -- "$1"
  if [[ -t 0 ]]; then read -k 1 '?按任意键关闭。'; fi
  exit 1
}
function migu_ready {
  curl --noproxy '*' -fs --max-time 2 "$url" | grep -Fq '<title>migu V21 ·'
}

if ! migu_ready; then
  if /usr/sbin/lsof -nP -iTCP:4200 -sTCP:LISTEN >/dev/null 2>&1; then
    migu_ready || migu_unavailable '4200 端口已被占用，未能识别咪咕开玩。请检查占用端口的程序。'
  elif ! launchctl list "$label" >/dev/null 2>&1; then
    [[ -f "$project/server.mjs" ]] || migu_unavailable '请将启动器和 server.mjs 放在同一文件夹。'
    [[ -f "$project/dist/index.html" ]] || migu_unavailable '未找到网页。请完整解压体验包，或在源码目录执行 npm ci 和 npm run build。'
    command -v node >/dev/null || migu_unavailable '未找到 Node.js，请安装 Node.js 22.12+ 或 24。'
    mkdir -p "$logs" || migu_unavailable '无法创建日志目录。'
    launchctl submit -l "$label" -o "$logs/v21.log" -e "$logs/v21.error.log" -- "$(command -v node)" "$project/server.mjs" || migu_unavailable '本机服务未能启动，请使用项目原有的启动migu.command。'
  fi
  for i in {1..60}; do
    migu_ready && break
    sleep 0.2
  done
  migu_ready || migu_unavailable "启动超时，请检查 $logs/v21.error.log"
fi
print -- "咪咕开玩已就绪，可关闭此窗口。 ${url}#home"
if [[ "${1:-}" != --no-browser ]]; then
  open "${url}#home"
fi
