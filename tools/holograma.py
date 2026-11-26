"""Converte os GLB do coração e do frasco numa rede low-poly leve para o hero.

Uso:  python -I tools/holograma.py <coracao.glb> <frasco.glb>
Saída: assets/modelos/holograma.json

Cada peça vira {c: centro, p: vértices, t: triângulos, e: arestas}. A malha é
reduzida por agrupamento em grade (vertex clustering), o que dá o visual de rede
poligonal da referência. O frasco sai em partes: corpo, tampa e cada comprimido.
"""
import json
import sys
from pathlib import Path

import numpy as np
from pygltflib import GLTF2

COMP = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
NCOMP = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


def accessor(g, blob, idx):
    a = g.accessors[idx]
    bv = g.bufferViews[a.bufferView]
    dt = np.dtype(COMP[a.componentType])
    n = NCOMP[a.type]
    start = (bv.byteOffset or 0) + (a.byteOffset or 0)
    stride = bv.byteStride or dt.itemsize * n
    if stride == dt.itemsize * n:
        arr = np.frombuffer(blob, dt, a.count * n, start).reshape(a.count, n)
    else:
        arr = np.stack([np.frombuffer(blob, dt, n, start + i * stride) for i in range(a.count)])
    return arr.astype(np.float64 if dt == np.float32 else np.int64)


def node_matrix(nd):
    if nd.matrix:
        return np.array(nd.matrix, dtype=float).reshape(4, 4).T
    t = np.eye(4)
    if nd.translation:
        t[:3, 3] = nd.translation
    r = np.eye(4)
    if nd.rotation:
        x, y, z, w = nd.rotation
        r[:3, :3] = [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
                     [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
                     [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]
    s = np.eye(4)
    if nd.scale:
        s[0, 0], s[1, 1], s[2, 2] = nd.scale
    return t @ r @ s


def load(path):
    """Devolve {nome da malha: (vértices no mundo, triângulos)}."""
    g = GLTF2().load(str(path))
    blob = g.binary_blob()
    out = {}

    def walk(i, parent):
        nd = g.nodes[i]
        m = parent @ node_matrix(nd)
        if nd.mesh is not None:
            mesh = g.meshes[nd.mesh]
            for k, prim in enumerate(mesh.primitives):
                p = accessor(g, blob, prim.attributes.POSITION)
                p = (np.c_[p, np.ones(len(p))] @ m.T)[:, :3]
                t = accessor(g, blob, prim.indices).reshape(-1, 3) if prim.indices is not None else np.arange(len(p)).reshape(-1, 3)
                name = mesh.name or f'mesh{nd.mesh}'
                out[name + (f'#{k}' if len(mesh.primitives) > 1 else '')] = (p, t)
        for c in nd.children or []:
            walk(c, m)

    for root in g.scenes[g.scene or 0].nodes:
        walk(root, np.eye(4))
    return out


def merge(parts):
    ps, ts, off = [], [], 0
    for p, t in parts:
        ps.append(p)
        ts.append(t + off)
        off += len(p)
    return np.vstack(ps), np.vstack(ts)


def components(p, t):
    """Separa a malha em pedaços conectados (vértices soldados por posição)."""
    _, weld = np.unique(np.round(p / 1e-6).astype(np.int64), axis=0, return_inverse=True)
    weld = weld.ravel()
    parent = np.arange(weld.max() + 1)

    def find(a):
        while parent[a] != a:
            parent[a] = parent[parent[a]]
            a = parent[a]
        return a
    for a, b, c in weld[t]:
        ra = find(a)
        parent[find(b)] = ra
        parent[find(c)] = ra
    roots = np.array([find(weld[tri[0]]) for tri in t])
    return [t[roots == r] for r in np.unique(roots)]


def subdivide(p, t, max_len):
    """Divide cada triângulo em quatro até nenhuma aresta passar de max_len."""
    for _ in range(6):
        e = np.sort(np.vstack([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1)
        if np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1).max() <= max_len:
            break
        uniq, inv = np.unique(e, axis=0, return_inverse=True)
        inv = inv.ravel()
        mid = len(p) + inv.reshape(3, -1).T
        p = np.vstack([p, (p[uniq[:, 0]] + p[uniq[:, 1]]) / 2])
        a, b, c = t.T
        ab, bc, ca = mid.T
        t = np.vstack([np.c_[a, ab, ca], np.c_[ab, b, bc], np.c_[ca, bc, c], np.c_[ab, bc, ca]])
    return p, t


def cluster(p, t, cells):
    """Reduz a malha juntando os vértices que caem na mesma célula da grade."""
    used = np.unique(t)
    lo, hi = p[used].min(0), p[used].max(0)
    size = (hi - lo).max() / cells
    p, t = subdivide(p, t, size * .7)
    used = np.unique(t)
    key = np.floor((p - lo) / size).astype(np.int64)
    uniq, inv = np.unique(key[used], axis=0, return_inverse=True)
    full = -np.ones(len(p), np.int64)
    full[used] = inv.ravel()
    sums = np.zeros((len(uniq), 3))
    np.add.at(sums, full[used], p[used])
    pts = sums / np.bincount(full[used])[:, None]
    tri = full[t]
    tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
    tri = np.unique(np.sort(tri, 1), axis=0)
    keep = np.unique(tri)
    remap = -np.ones(len(pts), np.int64)
    remap[keep] = np.arange(len(keep))
    pts, tri = pts[keep], remap[tri]
    edges = np.unique(np.sort(np.vstack([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), 1), axis=0)
    return pts, tri, edges


def pack(pts, tri, edges, center=None):
    c = pts.mean(0) if center is None else center
    return {'c': [round(float(v), 3) for v in c],
            'p': [round(float(v), 3) for v in (pts - c).ravel()],
            't': tri.ravel().tolist(), 'e': edges.ravel().tolist()}


def main(heart_glb, bottle_glb, out_path):
    # Coração: uma peça, altura normalizada para 2.
    p, t = merge(load(heart_glb).values())
    lo, hi = p.min(0), p.max(0)
    p = (p - (lo + hi) / 2) * (2 / (hi - lo)[1])
    hp, ht, he = cluster(p, t, 30)

    # Frasco: o corpo de pé tem altura 2; tampa e comprimidos na mesma escala.
    bottle = load(bottle_glb)
    pick = lambda *names: merge([v for k, v in bottle.items() if k.split('#')[0] in names])
    vial = pick('Amber pill vial', 'Pharmacy label')
    lo, hi = vial[0].min(0), vial[0].max(0)
    base, scale = (lo + hi) / 2, 2 / (hi - lo)[1]
    norm = lambda pt: ((pt[0] - base) * scale, pt[1])
    vial = norm(vial)
    cap = norm(pick('Cap grip ribs', 'Cap inner seal ring', 'Child-resistant cap'))
    pills = []
    # comprimidos: cada pedaço conectado é um comprimido
    tp, tt = norm(pick('Tablets'))
    for tri in components(tp, tt)[:6]:          # seis bastam para o hero
        pills.append(pack(*cluster(tp, tri, 6)))
    # cápsulas: cada metade "corpo" se junta à metade "tampa" mais próxima
    bp, bt = norm(pick('Capsule body halves'))
    kp, kt = norm(pick('Capsule cap halves'))
    bodies, caps = components(bp, bt), components(kp, kt)
    centre = lambda pts, tri: pts[np.unique(tri)].mean(0)
    free = list(range(len(caps)))
    for tri in bodies:
        cb = centre(bp, tri)
        j = min(free, key=lambda k: np.linalg.norm(centre(kp, caps[k]) - cb))
        free.remove(j)
        both_p, both_t = merge([(bp, tri), (kp, caps[j])])
        pills.append(pack(*cluster(both_p, both_t, 9)))

    vp, vt, ve = cluster(*vial, 15)
    cap_pts = cluster(*cap, 9)
    data = {'heart': pack(hp, ht, he, np.zeros(3)),
            'bottle': {'vial': pack(vp, vt, ve, np.zeros(3)), 'cap': pack(*cap_pts), 'pills': pills}}
    Path(out_path).parent.mkdir(parents=True, exist_ok=True)
    Path(out_path).write_text(json.dumps(data, separators=(',', ':')), encoding='utf-8')
    print('coração', len(hp), 'vértices', len(ht), 'triângulos', len(he), 'arestas')
    print('frasco', len(vp), 'vértices; tampa', len(cap_pts[0]), '; comprimidos', len(pills),
          [len(x['p']) // 3 for x in pills])
    print('arquivo', out_path, Path(out_path).stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    root = Path(__file__).resolve().parent.parent
    main(sys.argv[1], sys.argv[2], root / 'assets' / 'modelos' / 'holograma.json')
