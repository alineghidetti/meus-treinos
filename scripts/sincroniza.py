"""Busca os treinos novos no Strava e atualiza a pasta dados/.

O Garmin envia os treinos para o Strava, então o Strava é a fonte única aqui.

Variáveis de ambiente (no GitHub ficam em Settings → Secrets and variables → Actions):
  STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_REFRESH_TOKEN

Uso:
  python3 scripts/sincroniza.py                  # busca no Strava
  python3 scripts/sincroniza.py --arquivo x.json # usa uma lista de atividades salva (para testes)

O que faz:
  1. pede ao Strava as atividades desde alguns dias antes do último treino registrado;
  2. ignora as que já estão em dados/atividades.csv (mesmo início, com 1 minuto de tolerância)
     e as listadas em dados/ignorar.txt (treinos gravados em dobro);
  3. acrescenta as novas em atividades.csv e, conforme o esporte, em corridas.csv, natacao.csv e bike.csv;
     o trajeto dos treinos ao ar livre vai para rotas.csv (sem o começo e o fim, veja scripts/rotas.py);
  4. recalcula os resumos (scripts/recalcula.py) a partir do período da atividade nova mais antiga.
  5. atualiza o retorno à corrida (scripts/retorno.py): corridas, progresso do plano e semanas.
A ficha de musculação e o plano do retorno (semanas e minutos previstos) são escritos à mão.
"""
import argparse
import datetime as dt
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import recalcula as R  # noqa: E402
import rotas  # noqa: E402
import detalhes  # noqa: E402
import retorno  # noqa: E402

API = 'https://www.strava.com/api/v3'
FC_MAX = 210          # FC máxima usada nas porcentagens da tabela de corridas
DIAS_ANTES = 3        # margem ao buscar, para pegar treinos enviados com atraso

CORRIDA = {'Run', 'TrailRun', 'VirtualRun'}
BIKE = {'Ride', 'VirtualRide', 'GravelRide', 'MountainBikeRide', 'EBikeRide', 'EMountainBikeRide', 'Velomobile'}
FORCA = {'WeightTraining', 'Crossfit'}
OUTROS = {'Workout': 'Cardiovascular', 'HighIntensityIntervalTraining': 'Cardiovascular',
          'StairStepper': 'Subir escada', 'Elliptical': 'Elíptico', 'Walk': 'Caminhada', 'Hike': 'Trilha',
          'Tennis': 'Tênis', 'Yoga': 'Ioga', 'Pilates': 'Pilates', 'Rowing': 'Remo', 'VirtualRow': 'Remo'}


# ---------- Strava

def token():
    faltam = [v for v in ('STRAVA_CLIENT_ID', 'STRAVA_CLIENT_SECRET', 'STRAVA_REFRESH_TOKEN') if not os.environ.get(v)]
    if faltam:
        sys.exit('Faltam as variáveis ' + ', '.join(faltam) + ' (veja o README).')
    dados = urllib.parse.urlencode({
        'client_id': os.environ['STRAVA_CLIENT_ID'], 'client_secret': os.environ['STRAVA_CLIENT_SECRET'],
        'grant_type': 'refresh_token', 'refresh_token': os.environ['STRAVA_REFRESH_TOKEN']}).encode()
    with urllib.request.urlopen(urllib.request.Request('https://www.strava.com/oauth/token', data=dados), timeout=30) as r:
        t = json.load(r)
    if t.get('refresh_token') and t['refresh_token'] != os.environ['STRAVA_REFRESH_TOKEN']:
        # o Strava às vezes troca o refresh token; avisa para atualizar o segredo
        print('::warning::O Strava enviou um refresh token novo. Atualize o segredo STRAVA_REFRESH_TOKEN '
              '(rode scripts/strava_autoriza.py de novo) se a próxima sincronização falhar.')
    return t['access_token']


_TOKEN = None


def _get(caminho, tk):
    req = urllib.request.Request(f'{API}/{caminho}', headers={'Authorization': 'Bearer ' + tk})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


def busca_strava(desde):
    global _TOKEN
    tk = _TOKEN = _TOKEN or token()
    depois = int(dt.datetime.combine(desde, dt.time()).replace(tzinfo=dt.timezone.utc).timestamp()) - 86400
    todas, pagina = [], 1
    while True:
        q = urllib.parse.urlencode({'after': depois, 'per_page': 100, 'page': pagina})
        req = urllib.request.Request(f'{API}/athlete/activities?{q}', headers={'Authorization': 'Bearer ' + tk})
        with urllib.request.urlopen(req, timeout=30) as r:
            lote = json.load(r)
        todas += lote
        if len(lote) < 100:
            return todas
        pagina += 1


# ---------- conversão para as linhas das tabelas

def br(v, n):
    return f'{v:.{n}f}'.replace('.', ',')


def mmss(seg):
    seg = round(seg)
    return f'{seg // 60}:{seg % 60:02d}'


def fc(v):
    return R.r(v, 0) if v else ''


def converte(a, fase_atual):
    """Atividade do Strava -> {'atividades': linha, 'corridas'|'natacao'|'bike': linha}."""
    esporte = a.get('sport_type') or a.get('type')
    ini = a['start_date_local'][:16].replace('T', ' ')
    data = ini[:10]
    nome = (a.get('name') or '').strip()
    dist = float(a.get('distance') or 0)
    mov = float(a.get('moving_time') or 0)
    tot = float(a.get('elapsed_time') or 0) or mov
    km = dist / 1000
    indoor = bool(a.get('trainer')) or esporte.startswith('Virtual')
    fcm, fcx = a.get('average_heartrate'), a.get('max_heartrate')
    out = {}
    linha = {'id': ini, 'data': data, 'titulo': nome, 'distancia': '', 'min': R.r(round(tot / 60), 1),
             'ritmo': '', 'fc_media': fc(fcm), 'fc_max': fc(fcx), 'te': ''}

    if esporte in CORRIDA:
        linha.update(modalidade='Corrida', tipo='Corrida em esteira' if indoor else 'Corrida')
        if km > 0:
            linha['distancia'] = br(km, 2) + ' km'
            linha['ritmo'] = mmss((mov or tot) / km) + ' /km'
        if km >= 1:
            mins = tot / 60
            pace = mins / km
            cad = (a.get('average_cadence') or 0) * 2  # a API manda a cadência de uma perna só
            vel = dist / mov if mov else None
            leve = any(p in nome.lower() for p in ('leve', 'regenerativ', 'z2', 'rodagem'))
            out['corridas'] = {
                'data': data, 'id': ini, 'tipo': 'Esteira' if indoor else 'Rua', 'titulo': nome,
                'km': R.r(km, 2), 'min': R.r(mins, 1), 'pace_min_km': R.r(pace, 2),
                'fc_media': fc(fcm), 'fc_max': fc(fcx), 'pct_fcmax': R.r(100 * fcm / FC_MAX, 0) if fcm else '',
                'te_aerobico': '', 'cadencia': R.r(cad, 0) if cad else '',
                'passada_m': R.r(vel / (cad / 60), 2) if cad and vel else '', 'contato_solo_ms': '',
                'eficiencia': R.r((1000 / pace) / fcm, 3) if fcm else '',
                'leve': 'sim' if leve else 'não',
                'dado_valido': 'sim' if fcm and 3 <= pace <= 9 else 'não',
                'fase': fase_atual}

    elif esporte in BIKE:
        linha.update(modalidade='Bike', tipo='Ciclismo em local fechado' if indoor else 'Ciclismo')
        vel = km / (mov / 3600) if km and mov else None
        if km > 0:
            linha['distancia'] = br(km, 2) + ' km'
        if vel:
            linha['ritmo'] = br(vel, 1) + ' km/h'
        if tot >= 60:
            out['bike'] = {
                'id': ini, 'data': data, 'ambiente': 'Indoor' if indoor else 'Rua',
                'categoria': 'Deslocamento' if a.get('commute') else 'Treino', 'titulo': nome,
                'km': R.r(km, 1), 'min': R.r(tot / 60, 1), 'vel_kmh': R.r(vel, 1) if vel else '',
                'fc_media': fc(fcm), 'te_aerobico': ''}

    elif esporte == 'Swim':
        piscina = indoor or not a.get('start_latlng')
        linha.update(modalidade='Natação', tipo='Natação em piscina' if piscina else 'Natação em alto mar')
        m = round(dist)
        ritmo = (mov or tot) / (dist / 100) if dist else None
        if m:
            linha['distancia'] = f'{m} m'
        if ritmo:
            linha['ritmo'] = mmss(ritmo) + ' /100 m'
        if m:
            out['natacao'] = {
                'id': ini, 'data': data, 'local': 'Piscina' if piscina else 'Mar', 'metros': m,
                'min_total': R.r(tot / 60, 1), 'min_nadando': R.r((mov or tot) / 60, 1),
                'ritmo_100m': mmss(ritmo), 'ritmo_s': R.r(ritmo, 0), 'swolf': '',
                'bracadas_min': R.r(a['average_cadence'], 0) if a.get('average_cadence') else '',
                'fc_media': fc(fcm)}

    elif esporte in FORCA:
        linha.update(modalidade='Força', tipo='Treino de força')
    else:
        linha.update(modalidade='Outros', tipo=OUTROS.get(esporte, esporte))

    out['atividades'] = linha
    poly = (a.get('map') or {}).get('summary_polyline') or a.get('reduced_polyline') or ''
    if poly and not indoor:
        rota = rotas.para_salvar(poly, linha['modalidade'])
        if rota:
            out['rotas'] = {'id': ini, 'polyline': rota}
    return out


# ---------- junta com o que já existe

def minuto(i):
    return dt.datetime.strptime(i[:16], '%Y-%m-%d %H:%M')


IGNORAR = Path(__file__).resolve().parent.parent / 'dados' / 'ignorar.txt'


def ignorados():
    """IDs do Strava que não devem entrar no app (ex.: treino gravado em dobro). Um por linha; # comenta."""
    if not IGNORAR.exists():
        return set()
    return {l.split('#')[0].strip() for l in IGNORAR.read_text(encoding='utf-8').splitlines()} - {''}


def sincroniza(atividades_strava):
    fora = ignorados()
    atividades_strava = [a for a in atividades_strava if str(a.get('id')) not in fora]
    tabelas = {t: R.ler(t) for t in ('atividades', 'corridas', 'natacao', 'bike', 'rotas')}
    existentes = {minuto(a['id']): a['id'] for a in tabelas['atividades']}
    com_rota = {minuto(r['id']) for r in tabelas['rotas']}
    rotas_novas = 0
    fase_atual = tabelas['corridas'][-1]['fase'] if tabelas['corridas'] else ''
    novas = []
    global PARES
    PARES = []  # (atividade do Strava, id na tabela, modalidade) para buscar os detalhes
    for a in sorted(atividades_strava, key=lambda x: x['start_date_local']):
        linhas = converte(a, fase_atual)
        t0 = minuto(linhas['atividades']['id'])
        igual = next((e for e in existentes if abs((t0 - e).total_seconds()) <= 60), None)
        PARES.append((a, existentes[igual] if igual is not None else linhas['atividades']['id'],
                      linhas['atividades']['modalidade']))
        if igual is not None:
            # treino já registrado: só acrescenta o trajeto, se ainda não tiver
            if 'rotas' in linhas and igual not in com_rota:
                tabelas['rotas'].append({'id': existentes[igual], 'polyline': linhas['rotas']['polyline']})
                com_rota.add(igual); rotas_novas += 1
            continue
        existentes[t0] = linhas['atividades']['id']
        if 'rotas' in linhas:
            com_rota.add(t0); rotas_novas += 1
        novas.append(linhas)
        for t, l in linhas.items():
            tabelas[t].append(l)
    if rotas_novas:
        tabelas['rotas'].sort(key=lambda l: l['id'], reverse=True)
        R.escrever('rotas', ['id', 'polyline'], tabelas['rotas'])
        print(f'{rotas_novas} trajeto(s) salvo(s).')
    if not novas:
        print('Nenhum treino novo.')
        retorno.atualiza()  # a semana atual do plano muda mesmo sem treino novo
        return []
    # atividades: mais recentes primeiro; as outras em ordem cronológica (como já estavam)
    tabelas['atividades'].sort(key=lambda l: l['id'], reverse=True)
    for t in ('corridas', 'natacao', 'bike'):
        tabelas[t].sort(key=lambda l: (l['data'], l['id']))
    for t, linhas in tabelas.items():
        if t != 'rotas':
            R.escrever(t, R.colunas(t), linhas)
    desde = min(n['atividades']['data'] for n in novas)
    R.recalcula(desde=desde)
    retorno.atualiza()
    for n in novas:
        a = n['atividades']
        print(f"+ {a['id']}  {a['modalidade']:<12} {a['titulo']}  {a['distancia']}")
    print(f'{len(novas)} treino(s) novo(s).')
    return novas


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('--arquivo', help='JSON com uma lista de atividades no formato da API do Strava')
    p.add_argument('--desde', help='busca desde esta data (AAAA-MM-DD), por exemplo para preencher trajetos antigos')
    args = p.parse_args()
    if args.arquivo:
        with open(args.arquivo, encoding='utf-8') as f:
            lista = json.load(f)
    else:
        ultimo = max(a['data'] for a in R.ler('atividades'))
        desde = dt.date.fromisoformat(args.desde) if args.desde else dt.date.fromisoformat(ultimo) - dt.timedelta(days=DIAS_ANTES)
        lista = busca_strava(desde)
        print(f'{len(lista)} atividade(s) no Strava desde {desde.isoformat()}.')
    sincroniza(lista)
    if not args.arquivo:
        busca_detalhes(PARES)


PARES = []
MAX_DETALHES = 40  # por execução, para não estourar o limite de chamadas do Strava


def busca_detalhes(pares):
    """Parciais e séries (FC, velocidade, altimetria, cadência) para a página de cada treino."""
    tk = _TOKEN or token()
    faltam = [p for p in pares if p[2] != 'Força' and not detalhes.existe(p[1])]
    feitos = 0
    for a, id_treino, modalidade in sorted(faltam, key=lambda p: p[1], reverse=True)[:MAX_DETALHES]:
        try:
            d = _get(f"activities/{a['id']}", tk)
            q = urllib.parse.urlencode({'keys': 'time,distance,heartrate,velocity_smooth,altitude,cadence',
                                        'key_by_type': 'true'})
            st = _get(f"activities/{a['id']}/streams?{q}", tk)
        except urllib.error.HTTPError as e:
            print(f'::warning::Detalhe de {id_treino} não veio ({e.code}).')
            if e.code == 429:
                break
            continue
        resumo = {'moving_time': d.get('moving_time'), 'elapsed_time': d.get('elapsed_time'),
                  'elevation_gain': d.get('total_elevation_gain'), 'calories': d.get('calories'),
                  'relative_effort': d.get('suffer_score'), 'average_watts': d.get('average_watts'),
                  'max_speed': d.get('max_speed')}
        esporte = d.get('sport_type') or d.get('type') or ''
        detalhes.salva(id_treino, detalhes.monta(modalidade, detalhes.de_api(st, esporte), resumo))
        feitos += 1
    if feitos:
        print(f'{feitos} detalhe(s) de treino salvo(s).')
    if len(faltam) > feitos:
        print(f'Ainda faltam {len(faltam) - feitos} detalhe(s); vêm nas próximas sincronizações.')


if __name__ == '__main__':
    main()
