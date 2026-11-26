"""Recorta o fundo roxo dos vídeos dos cards e gera WebM VP9 com transparência.

Uso: python recortar_roxo.py <entrada.mp4> <saida.webm> <segundos> [limiar_baixo] [limiar_alto]
O fundo é estimado em cada quadro pela mediana da borda (ele muda de tom ao longo do vídeo).
"""
import os
import subprocess
import sys

import cv2
import numpy as np

src, dst, dur = sys.argv[1], sys.argv[2], float(sys.argv[3])
t0 = float(sys.argv[4]) if len(sys.argv) > 4 else 14.0
t1 = float(sys.argv[5]) if len(sys.argv) > 5 else 30.0
W, H = 960, 540
CRF = os.environ.get('CRF', '40')
# FILL_DISK="cx,cy,r": área que nunca é recortada (objeto roxo igual ao fundo, como o orbe do hub)
disk = None
if os.environ.get('FILL_DISK'):
    cx, cy, rr = map(float, os.environ['FILL_DISK'].split(','))
    yy, xx = np.mgrid[0:H, 0:W]
    disk = np.clip((rr - np.hypot(xx - cx, yy - cy)) / 3 + .5, 0, 1).astype(np.float32)

cap = cv2.VideoCapture(src)
fps = cap.get(cv2.CAP_PROP_FPS) or 24
total = int(dur * fps)
enc = subprocess.Popen([
    'ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', f'{W}x{H}', '-r', str(fps), '-i', '-',
    '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', CRF, '-row-mt', '1', '-deadline', 'good', '-cpu-used', '4',
    '-auto-alt-ref', '0', dst], stdin=subprocess.PIPE)

kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
for n in range(total):
    ok, frame = cap.read()
    if not ok:
        break
    frame = cv2.resize(frame, (W, H), interpolation=cv2.INTER_AREA)
    lab = cv2.cvtColor(frame, cv2.COLOR_BGR2LAB).astype(np.float32)
    border = np.concatenate([lab[:10].reshape(-1, 3), lab[-10:].reshape(-1, 3), lab[:, :10].reshape(-1, 3), lab[:, -10:].reshape(-1, 3)])
    bg = np.median(border, axis=0)
    d = lab - bg
    dist = np.sqrt((d[..., 0] * 0.6) ** 2 + d[..., 1] ** 2 + d[..., 2] ** 2)
    alpha = np.clip((dist - t0) / (t1 - t0), 0, 1)
    # limpa poeira do fundo e fecha furos pequenos dentro dos objetos
    hard = (alpha > 0.5).astype(np.uint8)
    hard = cv2.morphologyEx(hard, cv2.MORPH_OPEN, kernel)
    hard = cv2.morphologyEx(hard, cv2.MORPH_CLOSE, kernel)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(hard)
    keep = np.zeros(count, bool)
    keep[1:] = stats[1:, cv2.CC_STAT_AREA] >= 120
    region = cv2.dilate(keep[labels].astype(np.uint8), kernel, iterations=3).astype(np.float32)
    region = cv2.GaussianBlur(region, (0, 0), 3)
    alpha = np.clip(np.maximum(alpha * region, keep[labels] * 1.0), 0, 1)
    alpha = cv2.GaussianBlur(alpha, (0, 0), 0.8)
    if disk is not None:
        alpha = np.maximum(alpha, disk)
    # tira o roxo que vaza nas bordas (despill por desmultiplicação)
    bgr_bg = cv2.cvtColor(np.uint8([[bg]]), cv2.COLOR_LAB2BGR)[0, 0].astype(np.float32)
    f = frame.astype(np.float32)
    a = np.maximum(alpha, 1e-3)[..., None]
    clean = np.clip((f - (1 - a) * bgr_bg) / a, 0, 255)
    clean = np.where(alpha[..., None] > 0.98, f, clean)
    rgba = np.dstack([clean[..., 2], clean[..., 1], clean[..., 0], alpha * 255]).astype(np.uint8)
    enc.stdin.write(rgba.tobytes())
    if n in (0, total // 2, total - 2):
        cv2.imwrite(dst.replace('.webm', f'-q{n}.png'), cv2.cvtColor(rgba, cv2.COLOR_RGBA2BGRA))
enc.stdin.close()
enc.wait()
print(dst, 'ok', n + 1, 'quadros')
