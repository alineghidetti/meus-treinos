"""Detalhe de cada treino para a página do treino: parciais e séries para os gráficos.

Gera dados/treinos/<AAAA-MM-DD_HHMM>.json a partir das séries (streams) do Strava:
  resumo   tempo em movimento, elevação, calorias, esforço relativo, velocidade máxima
  series   d (km), t (s), fc, v (m/s), alt (m), cad — reduzidas a no máximo MAX_PONTOS
  parciais por km (corrida), a cada 5 km (bike) ou a cada 100 m (natação)
Não guarda coordenadas: o trajeto fica em dados/rotas.csv, já sem o começo e o fim.
"""
import json
import os

PASTA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dados', 'treinos')
MAX_PONTOS = 200
PARCIAL_M = {'Corrida': 1000, 'Bike': 5000, 'Natação': 100}
PARADO_MS = {'Corrida': 1.0, 'Bike': 1.5, 'Natação': 0.2}  # abaixo disso conta como parado


def arquivo(id_treino):
    return id_treino.replace(' ', '_').replace(':', '') + '.json'


def existe(id_treino):
    return os.path.exists(os.path.join(PASTA, arquivo(id_treino)))


def de_api(streams, esporte):
    """Streams da API do Strava (key_by_type=true) -> dicionário simples.
    A API manda a cadência de corrida de uma perna só: aqui ela é dobrada."""
    get = lambda k: (streams.get(k) or {}).get('data') if isinstance(streams.get(k), dict) else streams.get(k)
    s = {'time': get('time'), 'distance': get('distance'), 'heart_rate': get('heartrate'),
         'velocity_smooth': get('velocity_smooth'), 'altitude': get('altitude'), 'cadence': get('cadence')}
    if s['cadence'] and esporte in ('Run', 'TrailRun', 'VirtualRun'):
        s['cadence'] = [c * 2 for c in s['cadence']]
    return {k: v for k, v in s.items() if v}


def _reduz(idx_total, n):
    if idx_total <= n:
        return list(range(idx_total))
    passo = (idx_total - 1) / (n - 1)
    return sorted({round(i * passo) for i in range(n)})


def _interp(xs, ys, x):
    if x <= xs[0]:
        return ys[0]
    for i in range(1, len(xs)):
        if xs[i] >= x:
            x0, x1 = xs[i - 1], xs[i]
            return ys[i - 1] if x1 == x0 else ys[i - 1] + (ys[i] - ys[i - 1]) * (x - x0) / (x1 - x0)
    return ys[-1]


def monta(modalidade, streams, resumo):
    t = streams.get('time') or []
    d = streams.get('distance') or []
    fc = streams.get('heart_rate') or []
    v = streams.get('velocity_smooth') or []
    alt = streams.get('altitude') or []
    cad = streams.get('cadence') or []
    n = len(t)
    out = {'resumo': {}, 'series': {}, 'parciais': []}

    r = resumo or {}
    for chave, origem, f in [('mov_s', 'moving_time', round), ('tot_s', 'elapsed_time', round),
                             ('elev_m', 'elevation_gain', round), ('cal', 'calories', round),
                             ('esforco', 'relative_effort', round), ('watts', 'average_watts', round),
                             ('vel_max_kmh', 'max_speed', lambda x: round(x * 3.6, 1))]:
        if r.get(origem):
            out['resumo'][chave] = f(r[origem])

    if not n:
        return out

    # tempo em movimento acumulado em cada ponto
    lim = PARADO_MS.get(modalidade, 0.5)
    mov = [0.0]
    for i in range(1, n):
        dt = t[i] - t[i - 1]
        dd = (d[i] - d[i - 1]) if d else 0
        andando = (dd / dt > lim) if (d and dt > 0) else True
        mov.append(mov[-1] + (dt if andando else 0))
    total_mov = r.get('moving_time')
    if total_mov and mov[-1] > 0:  # acerta com o tempo em movimento oficial do Strava
        k = total_mov / mov[-1]
        mov = [m * k for m in mov]

    # séries reduzidas para os gráficos
    idx = _reduz(n, MAX_PONTOS)
    pega = lambda arr, f: [f(arr[i]) for i in idx] if len(arr) == n else None
    series = {
        'd': pega(d, lambda x: round(x / 1000, 3)),
        't': pega(t, round),
        'mov': [round(mov[i]) for i in idx],
        'fc': pega(fc, round),
        'v': pega(v, lambda x: round(x, 2)),
        'alt': pega(alt, lambda x: round(x, 1)),
        'cad': pega(cad, round),
    }
    out['series'] = {k: s for k, s in series.items() if s}

    # parciais por distância
    passo = PARCIAL_M.get(modalidade)
    if passo and d and d[-1] >= passo * 0.5:
        limites, x = [0.0], passo
        while x < d[-1] - 1:
            limites.append(x); x += passo
        limites.append(d[-1])
        for j in range(1, len(limites)):
            a, b = limites[j - 1], limites[j]
            if b - a < passo * 0.05 and j > 1:  # sobra mínima (ruído do GPS): junta com a anterior
                a = limites[j - 2]
                out['parciais'].pop()
            seg_s = _interp(d, mov, b) - _interp(d, mov, a)
            pts = [i for i in range(n) if a <= d[i] <= b]
            fcs = [fc[i] for i in pts if fc and fc[i]]
            subida = sum(max(0, alt[i] - alt[i - 1]) for i in pts[1:]) if alt else None
            out['parciais'].append({
                'n': len(out['parciais']) + 1,
                'm': round(b - a),
                's': round(seg_s),
                'v': round((b - a) / seg_s, 3) if seg_s > 0 else None,
                'fc': round(sum(fcs) / len(fcs)) if fcs else None,
                'sobe': round(subida) if subida is not None else None,
            })
    return out


def salva(id_treino, dados):
    os.makedirs(PASTA, exist_ok=True)
    with open(os.path.join(PASTA, arquivo(id_treino)), 'w', encoding='utf-8') as f:
        json.dump(dados, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    atualiza_indice()


def atualiza_indice():
    """indice.json: lista dos treinos com detalhe, para a página não pedir arquivos que não existem."""
    nomes = sorted((n[:-5] for n in os.listdir(PASTA) if n.endswith('.json') and n != 'indice.json'), reverse=True)
    with open(os.path.join(PASTA, 'indice.json'), 'w', encoding='utf-8') as f:
        json.dump(nomes, f, separators=(',', ':'))
        f.write('\n')


if __name__ == '__main__':
    # uso: python3 scripts/detalhes.py entrada.json  (com id, modalidade, resumo e streams)
    import sys
    for caminho in sys.argv[1:]:
        with open(caminho, encoding='utf-8') as f:
            e = json.load(f)
        salva(e['id'], monta(e['modalidade'], e['streams'], e.get('resumo')))
        print('ok', e['id'])
