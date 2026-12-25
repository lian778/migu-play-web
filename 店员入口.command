#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo "请先安装 Node.js 22 或 24。"
  read -k 1
  exit 1
fi
node launch.mjs --staff "$@"
if [[ $? != 0 ]]; then
  echo "未能启动，按任意键返回。"
  read -k 1
  exit 1
fi
