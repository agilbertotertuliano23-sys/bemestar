"""Inicia o Bem-estar e seus dois aplicativos no Windows."""
import os
from pathlib import Path
import socket
import subprocess
import sys
import time
from urllib.error import URLError
from urllib.request import urlopen
import webbrowser

ROOT = Path(__file__).resolve().parent
AGENTS = ROOT.parent / "AGENTS"

def ready(url, marker):
    try:
        with urlopen(url, timeout=2) as response:
            return marker in response.read(32768).decode("utf-8", errors="replace")
    except (OSError, URLError):
        return False

def start(name, folder, port, marker, *, bmx=False):
    url = f"http://127.0.0.1:{port}/"
    if ready(url, marker):
        return
    with socket.socket() as probe:
        if probe.connect_ex(("127.0.0.1", port)) == 0:
            raise RuntimeError(f"A porta {port} está ocupada por outro serviço.")
    env = os.environ.copy()
    if bmx:
        env.update(BMX_OPEN="0", BMX_PORT=str(port), BMX_CLOUD="0", PYTHONIOENCODING="utf-8")
        args = ["server.py"]
    else:
        args = ["-m", "http.server", str(port), "--bind", "127.0.0.1"]
    proc = subprocess.Popen([sys.executable, *args], cwd=folder, env=env,
                            creationflags=subprocess.CREATE_NO_WINDOW,
                            stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(45):
        if ready(url, marker):
            return
        if proc.poll() is not None:
            break
        time.sleep(0.3)
    raise RuntimeError(f"{name} não respondeu em {url}")

if __name__ == "__main__":
    start("BMX", AGENTS / "BMX", 8740, "<title>BMX", bmx=True)
    start("Traço", AGENTS / "08-agente-biomecanica-esportiva" / "app" / "ui", 18925, "<title>Traço")
    start("Bem-estar", ROOT, 18924, "assets/aplicativos.js")
    print("Bem-estar, BMX e Traço disponíveis em http://127.0.0.1:18924/")
    if "--sem-abrir" not in sys.argv:
        webbrowser.open("http://127.0.0.1:18924/")
