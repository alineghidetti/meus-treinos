# Análise dos treinos novos (tarefa agendada do Claude)

Esta tarefa escreve a análise de cada treino novo. A análise aparece no cartão "Análise da IA" da página do treino.

0. Primeiro, peça ao GitHub para buscar os treinos novos no Strava (o agendamento do próprio GitHub atrasa horas):
   ```
   gh api -X POST repos/alineghidetti/meus-treinos/actions/workflows/sincroniza-strava.yml/dispatches -f ref=main
   ```
   Espere essa execução terminar (até ~5 min), consultando
   `gh api "repos/alineghidetti/meus-treinos/actions/runs?per_page=1&event=workflow_dispatch" --jq '.workflow_runs[0].status'`
   a cada 20 s até dar `completed`.
1. `git pull origin main`. O robô do Strava pode ter trazido treinos novos.
2. `python3 scripts/analise.py pendentes --dias 3` imprime a ficha (contexto + dados) de cada treino recente que ainda não tem análise.
   - Se não houver nenhum, pare aqui sem commit.
3. Para cada ficha, escreva a análise em português, falando com a Aline ("você"), no tom de uma treinadora de triathlon:
   - **Tamanho:** curta, com 2 a 4 itens. Comece com uma frase em **negrito** que resume o treino. Depois vêm itens com "- ", com **Bom:**, **Ajustar:**/**Atenção:** e **Próxima:** quando fizer sentido.
   - **Números:** use só os da ficha. Compare com os últimos treinos da mesma modalidade quando for útil.
   - **Corridas do retorno:** confira FC acima de 168, ritmo abaixo de 7:00/km e se a corrida veio logo depois da musculação ("Antes, no mesmo dia").
   - **Nunca:** sugira aumentar a corrida além do plano do ortopedista, e não dê diagnóstico médico.
4. Salve cada uma com:
   ```
   python3 scripts/analise.py salva "AAAA-MM-DD HH:MM" <<'EOF'
   texto
   EOF
   ```
5. `git add dados/analises.json && git commit -m "Análise dos treinos novos" && git push origin main`.
   - Se o push for recusado, faça `git pull --rebase origin main` e tente de novo.
   - Não altere outros arquivos.
