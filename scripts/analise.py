"""Análises por IA dos treinos (ficam em dados/analises.json e aparecem na página de cada treino).

Uso (feito pela tarefa agendada do Claude, veja scripts/ANALISE.md):
  python3 scripts/analise.py pendentes [--dias 3]   # fichas dos treinos recentes ainda sem análise
  python3 scripts/analise.py ficha "2026-12-09 07:43"
  python3 scripts/analise.py salva "2026-12-09 07:43" < texto.md

A ficha reúne o treino, as parciais, a FC ao longo do treino, o que veio antes no mesmo dia
e os últimos treinos da mesma modalidade. O botão "Analisar com o Claude" do app monta o
mesmo texto no navegador (js/analise.js).
"""
import argparse
import datetime as dt
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import recalcula as R  # noqa: E402

ARQ = os.path.join(R.DADOS, 'analises.json')
PASTA_DET = os.path.join(R.DADOS, 'treinos')
FC_LEVE = 168


def carrega():
    if not os.path.exists(ARQ):
        return {}
    with open(ARQ, encoding='utf-8') as f:
        return json.load(f)


def grava(d):
    with open(ARQ, 'w', encoding='utf-8') as f:
        json.dump(dict(sorted(d.items(), reverse=True)), f, ensure_ascii=False, indent=1)
        f.write('\n')


def num(v):
    try:
        return float(str(v).replace(',', '.'))
    except (TypeError, ValueError):
        return None


def mmss(s):
    s = round(s)
    return f'{s // 60}:{s % 60:02d}'


def detalhe(id_):
    p = os.path.join(PASTA_DET, id_.replace(' ', '_').replace(':', '') + '.json')
    if not os.path.exists(p):
        return None
    with open(p, encoding='utf-8') as f:
        return json.load(f)


def fim(a):
    t = dt.datetime.strptime(a['id'][:16], '%Y-%m-%d %H:%M') + dt.timedelta(minutes=num(a.get('min')) or 0)
    return t.strftime('%H:%M')


def linha_curta(a):
    partes = [a['data'], a['titulo'], a['tipo']]
    for c in ('distancia', 'ritmo'):
        if a.get(c):
            partes.append(a[c])
    if num(a.get('min')):
        partes.append(f"{round(num(a['min']))} min")
    if num(a.get('fc_media')):
        partes.append(f"FC {round(num(a['fc_media']))}")
    return ' · '.join(partes)


def ficha(id_):
    ativ = R.ler('atividades')
    a = next((x for x in ativ if x['id'] == id_), None)
    if not a:
        raise SystemExit(f'Treino {id_} não encontrado.')
    mod = a['modalidade']
    L = [f"Treino: {a['titulo']} ({mod} · {a['tipo']})", f"Quando: {a['data']} às {id_[11:16]}"]
    for rot, c in (('Distância', 'distancia'), ('Ritmo/velocidade', 'ritmo')):
        if a.get(c):
            L.append(f'{rot}: {a[c]}')
    if num(a.get('min')):
        L.append(f"Duração: {round(num(a['min']))} min")
    if num(a.get('fc_media')):
        L.append(f"FC média {round(num(a['fc_media']))} bpm" + (f", máxima {round(num(a['fc_max']))} bpm" if num(a.get('fc_max')) else ''))
    tab = {'Corrida': 'corridas', 'Bike': 'bike', 'Natação': 'natacao'}.get(mod)
    extra = next((x for x in R.ler(tab) if x['id'] == id_), None) if tab else None
    if extra:
        if mod == 'Corrida':
            for rot, c, u in (('Cadência', 'cadencia', ' ppm'), ('Passada', 'passada_m', ' m'), ('% da FC máxima', 'pct_fcmax', '%'), ('Fase', 'fase', '')):
                if extra.get(c):
                    L.append(f'{rot}: {extra[c]}{u}')
        elif mod == 'Natação':
            for rot, c in (('Local', 'local'), ('Metros', 'metros'), ('Ritmo /100 m', 'ritmo_100m'), ('SWOLF', 'swolf'), ('Braçadas/min', 'bracadas_min')):
                if extra.get(c):
                    L.append(f'{rot}: {extra[c]}')
        elif mod == 'Bike':
            for rot, c in (('Ambiente', 'ambiente'), ('Categoria', 'categoria')):
                if extra.get(c):
                    L.append(f'{rot}: {extra[c]}')
    det = detalhe(id_)
    if det:
        r = det.get('resumo') or {}
        for rot, c, u in (('Ganho de elevação', 'elev_m', ' m'), ('Potência média', 'watts', ' W'), ('Calorias', 'cal', ' kcal'), ('Esforço relativo (Strava)', 'esforco', '')):
            if r.get(c) and not (c == 'watts' and mod != 'Bike'):
                L.append(f'{rot}: {r[c]}{u}')
        ps = det.get('parciais') or []
        if ps:
            L.append('Parciais:')
            ac = 0
            for p in ps:
                ac += p['m']
                if mod == 'Corrida':
                    ritmo = mmss(1000 / p['v']) + ' /km' if p.get('v') else '—'
                    rot = f"km {ac / 1000:.2f}".replace('.', ',')
                elif mod == 'Natação':
                    ritmo = mmss(100 / p['v']) + ' /100 m' if p.get('v') else '—'
                    rot = f"até {round(ac)} m"
                else:
                    ritmo = f"{p['v'] * 3.6:.1f} km/h".replace('.', ',') if p.get('v') else '—'
                    rot = f"até {ac / 1000:.1f} km".replace('.', ',')
                L.append(f"  {rot}: {mmss(p['s'])} · {ritmo}" + (f" · FC {p['fc']}" if p.get('fc') else '') + (f" · subida {p['sobe']} m" if p.get('sobe') else ''))
        s = det.get('series') or {}
        fc, t = s.get('fc') or [], s.get('t') or []
        if len(fc) > 10 and len(t) == len(fc):
            n = len(fc)
            terc = [fc[i * n // 3:(i + 1) * n // 3] for i in range(3)]
            med = [round(sum(x) / len(x)) for x in terc if x]
            L.append(f"FC média por terço do treino: {' → '.join(map(str, med))} bpm")
            if mod == 'Corrida':
                acima = sum(t[i + 1] - t[i] for i in range(n - 1) if fc[i] > FC_LEVE)
                L.append(f'Tempo com FC acima de {FC_LEVE}: {mmss(acima)} de {mmss(t[-1])}')
    antes = [x for x in ativ if x['data'] == a['data'] and x['id'] < id_]
    if antes:
        L.append('Antes, no mesmo dia: ' + '; '.join(f"{x['id'][11:16]}–{fim(x)} {x['modalidade']} ({x['titulo']})" for x in sorted(antes, key=lambda x: x['id'])))
    ant = sorted((x for x in ativ if x['modalidade'] == mod and x['id'] < id_), key=lambda x: x['id'], reverse=True)[:5]
    if ant:
        L.append(f'Últimos treinos de {mod}:')
        L += ['  ' + linha_curta(x) for x in ant]
    return '\n'.join(L)


def contexto(id_):
    ind = {r['chave']: r['valor'] for r in R.ler('indicadores')}
    a = next(x for x in R.ler('atividades') if x['id'] == id_)
    c = ['Atleta amadora de triathlon (natação, bike, corrida) que também faz musculação; dados do Garmin e do Strava.',
         f'Treino leve: corrida abaixo de {FC_LEVE} bpm, bike abaixo de ~150 bpm.']
    if a['modalidade'] == 'Corrida' and ind.get('ret_semana'):
        c.append(f"Está voltando a correr depois de uma lesão na tíbia, num plano de retorno do ortopedista: semana {ind['ret_semana']} de {len(R.ler('retorno_plano'))} (semanas 6 e 7 são de viagem, com 2 trotes leves de 20 min por semana), "
                 f"corridas de {ind.get('ret_alvo_atual', '?')} min, ritmo acima de 7:00/km, FC abaixo de {FC_LEVE}, correr antes da musculação (não logo depois) "
                 'e dor até 2/10. Não sugira aumentar volume além do plano.')
    return '\n'.join(c)


def pendentes(dias):
    feitas = carrega()
    limite = (dt.date.today() - dt.timedelta(days=dias)).isoformat()
    return [x['id'] for x in R.ler('atividades') if x['data'] >= limite and x['id'] not in feitas]


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest='cmd', required=True)
    pp = sub.add_parser('pendentes'); pp.add_argument('--dias', type=int, default=3)
    pf = sub.add_parser('ficha'); pf.add_argument('id')
    ps = sub.add_parser('salva'); ps.add_argument('id')
    args = p.parse_args()
    if args.cmd == 'pendentes':
        ids = pendentes(args.dias)
        if not ids:
            print('Nenhum treino recente sem análise.')
        for i in ids:
            print(f'===== {i}\n## Contexto\n{contexto(i)}\n## Dados\n{ficha(i)}\n')
    elif args.cmd == 'ficha':
        print(f'## Contexto\n{contexto(args.id)}\n## Dados\n{ficha(args.id)}')
    else:
        if not any(x['id'] == args.id for x in R.ler('atividades')):
            raise SystemExit(f'Treino {args.id} não encontrado.')
        texto = sys.stdin.read().strip()
        if not texto:
            raise SystemExit('Texto vazio.')
        d = carrega()
        d[args.id] = {'texto': texto, 'em': dt.date.today().isoformat()}
        grava(d)
        print(f'Análise de {args.id} salva.')


if __name__ == '__main__':
    main()
