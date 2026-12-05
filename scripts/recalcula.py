"""Recalcula as tabelas de resumo do painel a partir das tabelas por atividade.

Entrada (pasta dados/): atividades.csv, corridas.csv, natacao.csv, bike.csv
Saída: dias.csv, semanas.csv, meses.csv, trimestres_mod.csv, evolucao.csv
e os indicadores "mecânicos" de indicadores.csv (contagens, horas, km, últimos 30 dias).

Os indicadores escritos à mão (pace dos 10 km, ritmos de referência, retorno da
corrida etc.) não são tocados.

Uso: python3 scripts/recalcula.py
"""
import csv
import datetime as dt
import os
import re
import statistics as st
from decimal import Decimal, ROUND_HALF_UP
from collections import defaultdict

DADOS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'dados')

MODS = {'Natação': 'natacao', 'Bike': 'bike', 'Corrida': 'corrida', 'Força': 'forca',
        'Multiesporte': 'multi', 'Outros': 'outros'}
# ordem das colunas de horas em cada tabela (igual às tabelas originais)
H_SEM = ['h_bike', 'h_corrida', 'h_forca', 'h_multi', 'h_natacao', 'h_outros']
H_DIA = ['h_natacao', 'h_bike', 'h_corrida', 'h_forca', 'h_multi', 'h_outros']


# ---------- leitura e escrita

def ler(nome):
    with open(os.path.join(DADOS, nome + '.csv'), newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))


def colunas(nome):
    with open(os.path.join(DADOS, nome + '.csv'), newline='', encoding='utf-8') as f:
        return next(csv.reader(f))


def escrever(nome, campos, linhas):
    with open(os.path.join(DADOS, nome + '.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=campos, lineterminator='\n')
        w.writeheader()
        for l in linhas:
            w.writerow({k: l.get(k, '') for k in campos})


# ---------- números

def num(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def r(v, n):
    """Arredonda e escreve como nas tabelas originais (sempre com ponto decimal)."""
    if v is None:
        return ''
    q = Decimal(repr(float(v))).quantize(Decimal(1).scaleb(-n), rounding=ROUND_HALF_UP)
    return repr(float(q))


def km_texto(s):
    """'40,47 km' -> 40.47 ; '1050 m' -> 1.05 ; '' -> 0."""
    if not s:
        return 0.0
    m = re.match(r'([\d.,]+)\s*(km|m)\b', s.strip())
    if not m:
        return 0.0
    v = float(m.group(1).replace('.', '').replace(',', '.')) if ',' in m.group(1) else float(m.group(1))
    return v / 1000 if m.group(2) == 'm' else v


def mediana(vals):
    vals = [v for v in vals if v is not None]
    return st.median(vals) if vals else None


def fim_semana(data):
    """Semanas de segunda a domingo, identificadas pela data do domingo."""
    d = dt.date.fromisoformat(data)
    return (d + dt.timedelta(days=6 - d.weekday())).isoformat()


def trimestre(data):
    return f'{data[:4]} T{(int(data[5:7]) - 1) // 3 + 1}'


def mmss(seg):
    seg = round(seg)
    return f'{seg // 60}:{seg % 60:02d}'


# ---------- tabelas

def calc_dias(A):
    g = defaultdict(lambda: defaultdict(float))
    for a in A:
        x, m, mins = g[a['data']], a['modalidade'], num(a['min']) or 0
        x['h_' + MODS[m]] += mins / 60
        x['n'] += 1
        if m == 'Natação':
            x['km_nat'] += km_texto(a['distancia']); x['n_nat'] += 1
        elif m == 'Bike':
            x['km_bike'] += km_texto(a['distancia']); x['n_bike'] += 1
        elif m == 'Corrida':
            x['km_run'] += km_texto(a['distancia']); x['n_run'] += 1
        elif m == 'Força':
            x['n_forca'] += 1
    linhas = []
    for d in sorted(g):
        x = g[d]
        l = {'data': d}
        for k in H_DIA:
            l[k] = r(x[k], 2)
        l.update(n=int(x['n']), km_nat=r(x['km_nat'], 2), km_bike=r(x['km_bike'], 1), km_run=r(x['km_run'], 2),
                 n_forca=int(x['n_forca']), n_nat=int(x['n_nat']), n_bike=int(x['n_bike']), n_run=int(x['n_run']))
        linhas.append(l)
    return linhas


def calc_semanas(A, C, N, B):
    g = defaultdict(lambda: defaultdict(float))
    for a in A:
        x = g[fim_semana(a['data'])]
        x['h_' + MODS[a['modalidade']]] += (num(a['min']) or 0) / 60
        if a['modalidade'] == 'Força':
            x['n_forca'] += 1
        elif a['modalidade'] == 'Corrida':
            x['km_corrida'] += km_texto(a['distancia'])
    for n in N:
        g[fim_semana(n['data'])]['m_natacao'] += num(n['metros']) or 0
    for b in B:
        g[fim_semana(b['data'])]['km_bike'] += num(b['km']) or 0
    if not g:
        return []
    # inclui semanas vazias entre a primeira e a última
    s, fim = dt.date.fromisoformat(min(g)), dt.date.fromisoformat(max(g))
    semanas = []
    while s <= fim:
        semanas.append(s.isoformat()); s += dt.timedelta(days=7)
    linhas, kms = [], []
    for sem in semanas:
        x = g[sem]
        l = {'semana': sem}
        for k in H_SEM:
            l[k] = r(x[k], 2)
        km = round(x['km_corrida'], 1)
        ant = kms[-4:]
        m4 = sum(ant) / len(ant) if ant else None
        l.update(km_corrida=r(km, 1), media_4sem=r(m4, 1) if m4 else '',
                 razao_carga=r(km / m4, 2) if m4 else '', n_forca=int(x['n_forca']),
                 m_natacao=r(x['m_natacao'], 0), km_bike=r(x['km_bike'], 1),
                 h_total=r(sum(x[k] for k in H_SEM), 2))
        kms.append(km)
        linhas.append(l)
    return linhas


def calc_meses(A, C, N, B):
    g = defaultdict(lambda: defaultdict(float))
    for a in A:
        x = g[a['data'][:7]]
        x['h_' + MODS[a['modalidade']]] += (num(a['min']) or 0) / 60
        if a['modalidade'] == 'Força':
            x['n_forca'] += 1
        elif a['modalidade'] == 'Corrida':
            x['km_corrida'] += km_texto(a['distancia'])
    for c in C:
        g[c['data'][:7]]['n_corridas'] += 1
    for n in N:
        x = g[n['data'][:7]]; x['m_natacao'] += num(n['metros']) or 0; x['n_natacao'] += 1
    for b in B:
        g[b['data'][:7]]['km_bike'] += num(b['km']) or 0
    linhas = []
    for mes in sorted(g):
        x = g[mes]
        l = {'mes': mes}
        for k in H_SEM:
            l[k] = r(x[k], 1)
        l.update(km_corrida=r(x['km_corrida'], 1), n_corridas=r(x['n_corridas'], 0),
                 m_natacao=r(x['m_natacao'], 0), n_natacao=r(x['n_natacao'], 0),
                 km_bike=r(x['km_bike'], 1), n_forca=int(x['n_forca']))
        linhas.append(l)
    return linhas


def calc_trimestres(A):
    g = defaultdict(lambda: defaultdict(float))
    for a in A:
        g[trimestre(a['data'])]['h_' + MODS[a['modalidade']]] += (num(a['min']) or 0) / 60
    linhas = []
    for t in sorted(g):
        x = g[t]
        tot = sum(x[k] for k in H_SEM)
        l = {'tri': t}
        for k in H_SEM:
            l[k] = r(x[k], 1)
        l['h_total'] = r(tot, 1)
        for k in ['natacao', 'bike', 'corrida', 'forca', 'multi', 'outros']:
            l['pct_' + k] = r(x['h_' + k] / tot if tot else 0, 3)
        linhas.append(l)
    return linhas


def calc_evolucao(A, C, N, B):
    meses = sorted({a['data'][:7] for a in A})
    linhas = []
    for mes in meses:
        nm = [n for n in N if n['data'][:7] == mes]
        pisc = [n for n in nm if n['local'] == 'Piscina']
        bm = [b for b in B if b['data'][:7] == mes]
        bt = [b for b in bm if b['categoria'] == 'Treino']
        cm = [c for c in C if c['data'][:7] == mes]
        cv = [c for c in cm if c['dado_valido'] == 'sim' and c['tipo'] == 'Rua']
        rm = [a for a in A if a['data'][:7] == mes and a['modalidade'] == 'Corrida']
        fm = [a for a in A if a['data'][:7] == mes and a['modalidade'] == 'Força']
        l = {'mes': mes}
        l['nat_ritmo_s'] = r(mediana([num(n['ritmo_s']) for n in pisc]), 0) if pisc else ''
        l['nat_swolf'] = r(mediana([num(n['swolf']) for n in pisc]), 0) if pisc else ''
        l['nat_sessoes'] = r(len(nm), 0) if nm else ''
        l['nat_km'] = r(sum(num(n['metros']) or 0 for n in nm) / 1000, 1) if nm else ''
        l['bike_vel'] = r(mediana([num(b['vel_kmh']) for b in bt if b['ambiente'] == 'Rua']), 1)
        l['bike_h'] = r(sum(num(b['min']) or 0 for b in bm) / 60, 1) if bm else ''
        l['bike_fc'] = r(mediana([num(b['fc_media']) for b in bt]), 0)
        l['run_pace'] = r(mediana([num(c['pace_min_km']) for c in cv]), 2)
        l['run_ef'] = r(mediana([num(c['eficiencia']) for c in cv]), 3)
        l['run_km'] = r(sum(km_texto(a['distancia']) for a in rm), 1) if rm else ''
        l['forca_sessoes'] = len(fm)
        l['forca_min_med'] = r(mediana([num(a['min']) for a in fm]), 0)
        linhas.append(l)
    return linhas


def calc_indicadores(A, C, N, B, S, hoje=None):
    """Só os indicadores que saem direto das atividades."""
    tot = defaultdict(float)
    for a in A:
        tot[MODS[a['modalidade']]] += (num(a['min']) or 0) / 60
    horas = sum(tot.values())
    ult = max(a['data'] for a in A)
    hoje = dt.date.fromisoformat(hoje or ult)
    ini30 = (hoje - dt.timedelta(days=29)).isoformat()
    A30 = [a for a in A if a['data'] >= ini30]
    N30 = [n for n in N if n['data'] >= ini30]
    B30 = [b for b in B if b['data'] >= ini30]
    sem_forca = [int(s['n_forca']) for s in S]
    fcs = [num(a['fc_max']) for a in A if num(a['fc_max'])]
    v = {
        'atividades': len(A),
        'horas': round(horas),
        'h_forca': round(tot['forca']), 'h_corrida': round(tot['corrida']),
        'h_bike': round(tot['bike']), 'h_natacao': round(tot['natacao']),
        'pct_forca': round(100 * tot['forca'] / horas), 'pct_natacao': round(100 * tot['natacao'] / horas),
        'km_corrida': round(sum(km_texto(a['distancia']) for a in A if a['modalidade'] == 'Corrida')),
        'km_bike': round(sum(num(b['km']) or 0 for b in B)),
        'km_natacao': round(sum(num(n['metros']) or 0 for n in N) / 1000, 1),
        'n_natacao': len(N), 'n_bike': len(B), 'n_corridas': len(C),
        'n_forca': sum(1 for a in A if a['modalidade'] == 'Força'),
        'n_multi': sum(1 for a in A if a['modalidade'] == 'Multiesporte'),
        'forca_sem': round(sum(sem_forca) / len(sem_forca), 1) if sem_forca else 0,
        'pct_sem_forca2': round(100 * sum(1 for x in sem_forca if x >= 2) / len(sem_forca)) if sem_forca else 0,
        'fcmax_obs': round(max(fcs)) if fcs else '',
        'ultima_data': f'{ult[8:10]}/{ult[5:7]}/{ult[:4]}',
        'bike_h_30d': round(sum(num(b['min']) or 0 for b in B30) / 60, 1),
        'bike_n_30d': len(B30),
        'forca_30d': sum(1 for a in A30 if a['modalidade'] == 'Força'),
        'nat_30d': len(N30),
        'nat_km_30d': round(sum(num(n['metros']) or 0 for n in N30) / 1000, 1),
        'h_30d': round(sum(num(a['min']) or 0 for a in A30) / 60, 1),
        'n_30d': len(A30),
        'h_sem_media': round(horas / len(S), 1) if S else 0,
    }
    return {k: str(x) for k, x in v.items()}


def junta(nome, novas, desde, periodo):
    """Mantém as linhas antigas dos períodos anteriores a `desde` e usa as recalculadas dali em diante.

    Assim o histórico que já estava no painel não muda por diferença de arredondamento.
    """
    campos = colunas(nome)
    chave = campos[0]
    if desde is None:
        linhas = novas
    else:
        corte = periodo(desde)
        antigas = [l for l in ler(nome) if l[chave] < corte]
        linhas = antigas + [l for l in novas if l[chave] >= corte]
    escrever(nome, campos, linhas)
    return linhas


def recalcula(desde=None, hoje=None):
    """Recalcula os resumos. `desde` (AAAA-MM-DD): data da atividade nova mais antiga;
    os períodos anteriores a ela ficam como estão. Sem `desde`, recalcula tudo."""
    A = ler('atividades'); C = ler('corridas'); N = ler('natacao'); B = ler('bike')
    junta('dias', calc_dias(A), desde, lambda d: d)
    S = junta('semanas', calc_semanas(A, C, N, B), desde, fim_semana)
    junta('meses', calc_meses(A, C, N, B), desde, lambda d: d[:7])
    junta('trimestres_mod', calc_trimestres(A), desde, trimestre)
    junta('evolucao', calc_evolucao(A, C, N, B), desde, lambda d: d[:7])
    ind = calc_indicadores(A, C, N, B, S, hoje)
    linhas = ler('indicadores')
    for l in linhas:
        if l['chave'] in ind:
            l['valor'] = ind[l['chave']]
    escrever('indicadores', colunas('indicadores'), linhas)


if __name__ == '__main__':
    import sys
    recalcula(desde=sys.argv[1] if len(sys.argv) > 1 else None)
