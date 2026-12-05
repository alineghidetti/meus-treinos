# Meus treinos

Painel de acompanhamento dos treinos de triathlon e musculação.

## Organização

```
index.html          estrutura da página
css/estilo.css      visual (cores, cartões, layout)
js/dados.js         carrega as tabelas da pasta dados/
js/app.js           gráficos e tabelas (D3)
dados/*.csv         os dados, uma tabela por arquivo
```

## Ver no computador

O navegador não deixa a página ler os CSVs abrindo o `index.html` direto do disco.
Rode um servidor simples dentro da pasta e abra http://localhost:8000:

```bash
python3 -m http.server 8000
```

No GitHub Pages funciona sem nada disso.
