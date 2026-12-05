"""Gera o STRAVA_REFRESH_TOKEN (só precisa rodar uma vez, no seu computador).

1. Crie um app em https://www.strava.com/settings/api
   (Authorization Callback Domain: localhost). Anote Client ID e Client Secret.
2. Rode:  python3 scripts/strava_autoriza.py
3. Abra o link que aparecer, clique em "Autorizar". O navegador vai para um endereço
   http://localhost/?...&code=XXXX que não carrega — tudo bem. Copie o endereço inteiro e cole aqui.
4. O script mostra o refresh token. Guarde os três valores como segredos do repositório.
"""
import json
import urllib.parse
import urllib.request

cid = input('Client ID: ').strip()
secret = input('Client Secret: ').strip()
url = 'https://www.strava.com/oauth/authorize?' + urllib.parse.urlencode({
    'client_id': cid, 'redirect_uri': 'http://localhost', 'response_type': 'code',
    'approval_prompt': 'force', 'scope': 'activity:read_all'})
print('\nAbra este link no navegador e autorize:\n\n' + url + '\n')
volta = input('Cole aqui o endereço para onde o navegador foi (ou só o code): ').strip()
code = urllib.parse.parse_qs(urllib.parse.urlparse(volta).query).get('code', [volta])[0]
dados = urllib.parse.urlencode({'client_id': cid, 'client_secret': secret, 'code': code,
                                'grant_type': 'authorization_code'}).encode()
with urllib.request.urlopen(urllib.request.Request('https://www.strava.com/oauth/token', data=dados)) as r:
    t = json.load(r)
print('\nPronto! Guarde estes segredos no GitHub (Settings → Secrets and variables → Actions):\n')
print('STRAVA_CLIENT_ID      =', cid)
print('STRAVA_CLIENT_SECRET  = (o Client Secret que você digitou)')
print('STRAVA_REFRESH_TOKEN  =', t['refresh_token'])
