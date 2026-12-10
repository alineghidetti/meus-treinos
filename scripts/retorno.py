"""Atualiza as tabelas do retorno à corrida a partir das atividades.

Entrada: retorno_plano.csv (o plano, escrito à mão: semanas, minutos previstos, fonte),
atividades.csv, corridas.csv, natacao.csv.
Saída: retorno.csv (uma linha por corrida desde o início do plano), as colunas de progresso de
retorno_plano.csv (sessões e minutos feitos, FC, status), retorno_semanas.csv e os indicadores ret_*.

O que foi anotado à mão em retorno.csv (força antes, local) é mantido.
Uso: python3 scripts/retorno.py
"""
import datetime as dt
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import recalcula as R  # noqa: E402


def hoje_br():
    return (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=3)).date()


def _f(x):
    try:
        return float(str(x).replace(',', '.'))
    except (TypeError, ValueError):
        return None


def _num(x, casas=1):
    return '' if x is None else R.r(x, casas)


def alvos_de(p):
    return [int(x) for x in p['plano'].replace('·', ' ').split() if x.isdigit()]


def proximo_alvo(plano, n):
    """Semana sem corrida (ex.: viagem): o alvo é a 1ª corrida da próxima semana com plano."""
    p = next((p for p in plano if int(p['semana_n']) > n and alvos_de(p)), None)
    return alvos_de(p)[0] if p else ''


def atualiza(hoje=None):
    hoje = hoje or hoje_br()
    plano = R.ler('retorno_plano')
    if not plano:
        return
    inicio = dt.date.fromisoformat(min(p['inicio'] for p in plano))
    semanas = [(int(p['semana_n']), dt.date.fromisoformat(p['inicio'])) for p in plano]
    sem_de = lambda d: next((n for n, ini in semanas if ini <= d < ini + dt.timedelta(days=7)), None)

    ativ = R.ler('atividades')
    corr = {c['id']: c for c in R.ler('corridas')}
    antigas = {r['id']: r for r in R.ler('retorno')}
    forca_dia = {}
    for a in ativ:
        if a['modalidade'] == 'Força':
            forca_dia.setdefault(a['data'], []).append(a['id'])

    # ---------- retorno.csv: as corridas desde o início do plano
    linhas, por_semana = [], {}
    for a in sorted((a for a in ativ if a['modalidade'] == 'Corrida' and a['data'] >= inicio.isoformat()), key=lambda a: a['id']):
        d = dt.date.fromisoformat(a['data'])
        n = sem_de(d)
        if n is None:
            continue
        k = por_semana.setdefault(n, 0)
        por_semana[n] = k + 1
        alvos = [int(x) for x in next(p['plano'] for p in plano if int(p['semana_n']) == n).replace('·', ' ').split() if x.isdigit()]
        c = corr.get(a['id'], {})
        km = _f(c.get('km')) or _f((a.get('distancia') or '').replace(' km', ''))
        mins = _f(c.get('min')) or _f(a.get('min'))
        pace = _f(c.get('pace_min_km')) or (mins / km if km and mins else None)
        velha = antigas.get(a['id'], {})
        if velha.get('forca_antes'):
            forca = velha['forca_antes']
        else:
            fs = forca_dia.get(a['data'], [])
            forca = 'logo antes' if any(f < a['id'] for f in fs) else ('depois' if fs else 'sem força')
        local = velha.get('local') or ('Esteira' if 'esteira' in (a.get('tipo') or '').lower() or c.get('tipo') == 'Esteira' else 'Rua')
        if velha:  # números já anotados (vindos do Garmin) ficam como estão
            mins, km, pace = _f(velha.get('min')) or mins, _f(velha.get('km')) or km, _f(velha.get('pace')) or pace
        linhas.append({'id': a['id'], 'data': a['data'], 'semana_n': n,
                       'alvo_min': alvos[min(k, len(alvos) - 1)] if alvos else '',
                       'min': _num(mins), 'km': _num(km, 2), 'pace': _num(pace, 2),
                       'fc_media': _num(_f(a.get('fc_media'))), 'fc_max': _num(_f(a.get('fc_max'))),
                       'forca_antes': forca, 'local': local})
    R.escrever('retorno', ['id', 'data', 'semana_n', 'alvo_min', 'min', 'km', 'pace', 'fc_media', 'fc_max', 'forca_antes', 'local'], linhas)

    # ---------- retorno_plano.csv: progresso de cada semana
    for p in plano:
        n, ini = int(p['semana_n']), dt.date.fromisoformat(p['inicio'])
        feitas = [l for l in linhas if l['semana_n'] == n]
        fcs = [_f(l['fc_media']) for l in feitas if _f(l['fc_media'])]
        p['sessoes_feitas'] = len(feitas)
        p['min_feitos'] = round(sum(_f(l['min']) or 0 for l in feitas))
        p['fc_media'] = round(sum(fcs) / len(fcs)) if fcs else ''
        p['status'] = 'feita' if hoje >= ini + dt.timedelta(days=7) else ('atual' if hoje >= ini else 'futura')
    R.escrever('retorno_plano', list(plano[0].keys()), plano)

    # ---------- retorno_semanas.csv: a semana inteira (segunda a domingo) desde a primeira linha
    antigas_sem = R.ler('retorno_semanas')
    seg0 = dt.date.fromisoformat(antigas_sem[0]['semana']) if antigas_sem else inicio - dt.timedelta(days=inicio.weekday())
    nat = {n['id']: n for n in R.ler('natacao')}
    min_ret = {l['id']: _f(l['min']) for l in linhas}
    out, seg = [], seg0
    while seg <= hoje:
        fim = seg + dt.timedelta(days=6)
        corte = min(fim, hoje)
        da = [a for a in ativ if seg.isoformat() <= a['data'] <= corte.isoformat()]
        run = [a for a in da if a['modalidade'] == 'Corrida']
        swim = [a for a in da if a['modalidade'] == 'Natação']
        metros = sum(_f(nat.get(a['id'], {}).get('metros')) or _f((a.get('distancia') or '').replace(' m', '').replace('.', '')) or 0 for a in swim)
        dias_com = {a['data'] for a in da}
        periodo = f'{seg:%d/%m} a {fim:%d/%m}' + (f' (até {corte:%d/%m})' if corte < fim else '')
        out.append({'semana': seg.isoformat(), 'periodo': periodo, 'corridas': len(run),
                    'min_corrida': round(sum(min_ret.get(a['id']) or _f(corr.get(a['id'], {}).get('min')) or _f(a['min']) or 0 for a in run)),
                    'natacao': len(swim), 'm_natacao': round(metros),
                    'min_bike': round(sum(_f(a['min']) or 0 for a in da if a['modalidade'] == 'Bike')),
                    'forca': sum(1 for a in da if a['modalidade'] == 'Força'),
                    'descanso': (corte - seg).days + 1 - len(dias_com)})
        seg += dt.timedelta(days=7)
    R.escrever('retorno_semanas', ['semana', 'periodo', 'corridas', 'min_corrida', 'natacao', 'm_natacao', 'min_bike', 'forca', 'descanso'], out)

    # ---------- indicadores do retorno
    ind = R.ler('indicadores')
    fcs = [_f(l['fc_media']) for l in linhas if _f(l['fc_media'])]
    novos = {'ret_corridas': len(linhas), 'ret_min': round(sum(_f(l['min']) or 0 for l in linhas)),
             'ret_fc': round(sum(fcs) / len(fcs)) if fcs else '',
             'ret_km': R.r(sum(_f(l['km']) or 0 for l in linhas), 1)}
    pa = next((p for p in plano if p['status'] == 'atual'), None)
    if pa:
        n = int(pa['semana_n'])
        alvos = [int(x) for x in pa['plano'].replace('·', ' ').split() if x.isdigit()]
        feitas = sum(1 for l in linhas if l['semana_n'] == n)
        prev = sum(int(p['min_prev']) for p in plano if int(p['semana_n']) <= n)
        novos.update({
            'ret_semana': n, 'ret_semana_feitas': feitas, 'ret_semana_prev': pa['sessoes_prev'],
            'ret_alvo_atual': alvos[min(feitas, len(alvos) - 1)] if alvos else proximo_alvo(plano, n),
            'ret_feito': novos['ret_min'], 'ret_prev': prev,
            'ret_pct': round(100 * novos['ret_min'] / prev) if prev else '',
            'ret_semana_fim': (dt.date.fromisoformat(pa['inicio']) + dt.timedelta(days=6)).strftime('%d/%m')})
    novos['ret_forca_antes'] = sum(1 for l in linhas if l['forca_antes'] == 'logo antes')
    novos['ret_fc_acima'] = sum(1 for l in linhas if (_f(l['fc_media']) or 0) > 168)
    for i in ind:
        if i['chave'] in novos:
            i['valor'] = novos[i['chave']]
    R.escrever('indicadores', list(ind[0].keys()), ind)


if __name__ == '__main__':
    atualiza()
