# Meus treinos

Painel de acompanhamento dos treinos de triathlon e musculação.

## Organização

```
index.html          estrutura da página
css/estilo.css      visual (cores, cartões, layout)
js/dados.js         carrega as tabelas da pasta dados/
js/app.js           gráficos e tabelas (D3)
js/compartilhar.js  imagens para compartilhar o treino (stickers)
js/navegacao.js     barra inferior e deslize entre abas no celular
manifest.webmanifest, icones/   instalar como app (Adicionar à Tela de Início)
dados/*.csv         os dados, uma tabela por arquivo
dados/treinos/      detalhe de cada treino (parciais e séries para os gráficos)
scripts/            sincronização com o Strava, recálculo dos resumos e do retorno à corrida
.github/workflows/  atualização automática (a cada 15 min, das 5h às 23h)
```

## Ver no computador

O navegador não deixa a página ler os CSVs abrindo o `index.html` direto do disco.
Rode um servidor simples dentro da pasta e abra http://localhost:8000:

```bash
python3 -m http.server 8000
```

No GitHub Pages funciona sem nada disso.

## Atualização automática pelo Strava

O Garmin manda os treinos para o Strava, e a cada 15 minutos (das 5h às 23h, horário de Brasília)
o GitHub busca os treinos novos no Strava e atualiza a pasta `dados/` sozinho.

- Entram automaticamente: a lista de treinos, as tabelas de corrida, natação e bike e todos os
  resumos (dia, semana, mês, trimestre, evolução e os números do topo).
- Continuam à mão: `musculacao.csv` (cargas), as tabelas `retorno*.csv` (protocolo do retorno da corrida)
  e os textos e indicadores de referência (pace dos 10 km, ritmos de referência etc.).
- O histórico não muda: só os períodos com treino novo são recalculados.
- **Página do treino:** clicar em qualquer treino abre os detalhes, como no Strava: números do treino,
  mapa (treinos na rua), gráficos de ritmo/velocidade, FC, altimetria e cadência, e as parciais
  (por km na corrida, a cada 5 km na bike, a cada 100 m na natação). O detalhe de cada treino fica em
  `dados/treinos/<data_hora>.json` (sem coordenadas); a sincronização baixa até 40 por vez.
- **Mapas:** o trajeto dos treinos ao ar livre vai para `dados/rotas.csv` e aparece na página do treino.
  Como o site é público, os primeiros e os últimos 400 m de cada pedalada e corrida são cortados
  (para não mostrar de onde você sai). Natação no mar não é cortada.
  Para preencher os mapas dos treinos antigos: **Actions → Sincroniza treinos do Strava → Run workflow**
  e coloque `2024-10-01` no campo "Buscar desde".
- Do Strava não vêm algumas métricas do Garmin (swolf, Training Effect, tempo de contato com o solo).
  Nas linhas novas esses campos ficam vazios.

### Configurar (uma vez só)

**Pelo celular (mais fácil):** abra https://alineghidetti.github.io/meus-treinos/strava.html e siga os 4 passos.
A página conversa direto com o Strava e mostra os 3 valores para colar no GitHub.

**Pelo computador:**


1. Crie um app no Strava em https://www.strava.com/settings/api.
   Em "Authorization Callback Domain" coloque `localhost`. Anote o **Client ID** e o **Client Secret**.
2. No seu computador, dentro da pasta do projeto, rode o script abaixo e siga as instruções.
   Ele mostra o **refresh token**.

   ```bash
   python3 scripts/strava_autoriza.py
   ```
3. No GitHub, abra o repositório → **Settings → Secrets and variables → Actions → New repository secret**
   e crie três segredos: `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` e `STRAVA_REFRESH_TOKEN`.
4. Para testar na hora: aba **Actions → Sincroniza treinos do Strava → Run workflow**.

### Rodar à mão

```bash
STRAVA_CLIENT_ID=... STRAVA_CLIENT_SECRET=... STRAVA_REFRESH_TOKEN=... python3 scripts/sincroniza.py
```
