"""Trajetos dos treinos ao ar livre (polyline do Strava).

O site é público: para não mostrar onde a Aline mora, o começo e o fim de cada
pedalada e corrida são cortados (CORTE_M metros de cada ponta) antes de salvar.
Natação no mar não é cortada (começa e termina na praia).
"""
import math

CORTE_M = 400
CORTAR = {'Bike', 'Corrida', 'Outros', 'Multiesporte'}


def decodifica(s):
    pts, i, lat, lng = [], 0, 0, 0
    while i < len(s):
        for eixo in (0, 1):
            res, shift = 0, 0
            while True:
                b = ord(s[i]) - 63; i += 1
                res |= (b & 0x1f) << shift; shift += 5
                if b < 0x20:
                    break
            d = ~(res >> 1) if res & 1 else res >> 1
            if eixo == 0:
                lat += d
            else:
                lng += d
        pts.append((lat / 1e5, lng / 1e5))
    return pts


def codifica(pts):
    out, plat, plng = [], 0, 0
    for lat, lng in pts:
        ilat, ilng = round(lat * 1e5), round(lng * 1e5)
        for d in (ilat - plat, ilng - plng):
            d = ~(d << 1) if d < 0 else d << 1
            while d >= 0x20:
                out.append(chr((0x20 | (d & 0x1f)) + 63)); d >>= 5
            out.append(chr(d + 63))
        plat, plng = ilat, ilng
    return ''.join(out)


def dist_m(a, b):
    r = 6371000
    la1, la2 = math.radians(a[0]), math.radians(b[0])
    dla, dlo = la2 - la1, math.radians(b[1] - a[1])
    h = math.sin(dla / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin(dlo / 2) ** 2
    return 2 * r * math.asin(math.sqrt(h))


def _corta_inicio(pts, metros):
    andado = 0
    for i in range(1, len(pts)):
        andado += dist_m(pts[i - 1], pts[i])
        if andado >= metros:
            return pts[i:]
    return []


def para_salvar(polyline, modalidade):
    """Devolve a polyline pronta para o site ('' se não sobrar trajeto)."""
    if not polyline:
        return ''
    pts = decodifica(polyline)
    if modalidade in CORTAR:
        pts = _corta_inicio(pts, CORTE_M)
        pts = _corta_inicio(pts[::-1], CORTE_M)[::-1]
    return codifica(pts) if len(pts) >= 2 else ''
