#!/usr/bin/env python3
"""Servidor local para desenvolvimento — sem cache.

Uso:  python serve.py            (porta 4173)
      python serve.py 8080       (outra porta)

O servidor embutido do Python (`python -m http.server`) deixa o navegador
guardar CSS/JS em cache, o que faz alterações "não aparecerem" sem um
recarregamento forçado. Este aqui manda o navegador nunca guardar nada.

Ele escuta em IPv4 e IPv6 ao mesmo tempo. No Windows o Chrome resolve
"localhost" para ::1 (IPv6) primeiro; um servidor que só escuta 0.0.0.0
(IPv4) faz a aba ficar "carregando" para sempre. Por isso o bind é em "::"
com dual-stack, cobrindo tanto http://localhost quanto http://127.0.0.1.
"""
import socket
import sys
from http.server import HTTPServer, SimpleHTTPRequestHandler


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Expires", "0")
        super().end_headers()


class DualStackServer(HTTPServer):
    address_family = socket.AF_INET6

    def server_bind(self):
        # Aceita conexões IPv4 (127.0.0.1) e IPv6 (::1) no mesmo socket.
        try:
            self.socket.setsockopt(socket.IPPROTO_IPV6, socket.IPV6_V6ONLY, 0)
        except (AttributeError, OSError):
            pass
        super().server_bind()


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 4173
    print(f"Servindo em http://localhost:{port}  (sem cache — Ctrl+C para parar)")
    try:
        srv = DualStackServer(("::", port), NoCacheHandler)
    except OSError:
        # Sem IPv6 disponível: cai para IPv4.
        srv = HTTPServer(("0.0.0.0", port), NoCacheHandler)
    srv.serve_forever()
