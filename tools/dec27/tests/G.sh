curl -s -o /dev/null localhost:8080/ || (cd /home/claude/metorom && nohup python3 -m http.server 8080 >/dev/null 2>&1 &); sleep .5
python3 /tmp/rv/go.py "$@" 2>&1 | grep -v "proxy\|accounts.google\|allowed offic\|Allowed dom\|Use the Read"
