# Run completa dos capítulos disponíveis

## Veredito

O Projeto R está jogável como vertical slice. A jornada permite começar sem progresso, ajudar a vila, melhorar o personagem, enfrentar a cripta, chegar à capital e concluir a remessa de volta a Grünwald. Ainda considero o resultado um protótipo: o chefe com Konrad, a variedade dos pedidos e a distribuição de equipamento precisam amadurecer antes de chamar esta campanha de versão final.

## Run realizada

Foi executada uma jornada nova dentro da Godot 4.7.2 com imagem e áudio, guiada por entradas de movimento, mira, ataque, defesa, habilidade, interação e ações dos menus. O controle automatizado seguiu as estradas e corredores; não é um playtest humano. O tempo físico foi fixado em 60 Hz. As regras normais produziram dano, experiência, dinheiro, loot e progresso.

Foram concluídos os quatro favores de Elsbeth, Eliza, Gerda e Henning; os três relatos; o recrutamento de Konrad; os dois bandidos; as oito salas da cripta, capitão, baú, descanso e Guardião; a chancela da Guilda e o convite; registro, mercados e audiência na capital; conversas com Henry, Julian, Kian e Nicasia; despacho, retorno e entrega final à vila. Foram usados os menus de inventário, compra, atributos e salvar/carregar pelo ESC.

O resultado persistido tem `chapter_two_complete = true`, personagem no nível 4 e **zero mortes**. A campanha disponível termina nessa entrega; a história completa do mundo continua aberta. [Registro integral](full-campaign-run/run.json), [log limpo da jornada](full-campaign-run/run.log), [vídeo dos combates](full-campaign-run/Combates-da-run.mp4).

![Conclusão do capítulo 2](full-campaign-run/03-campaign-complete.png)

## Comparação das armas obtidas

Depois da conclusão, uma cópia do save financiou pelas lojas as lâminas gêmeas e o elmo. A [preparação](full-campaign-run/prepared-run.json) registra essas compras. As quatro comparações partiram de cópias desse mesmo checkpoint, com o mesmo nível, atributos, armaduras e primeiro inimigo da cripta de seed 1047. Konrad voltou à praça pelo diálogo. Cada arma teve uma amostra de combate, sem morte nem dano recebido nesses quatro encontros.

| Arma | Raridade | Tempo físico até derrotar o inimigo | Registro |
|---|---|---:|---|
| Espada grande relicária | Épico | 0,40 s | [Resultado](full-campaign-run/relic_greatsword.json) |
| Lâminas gêmeas gastas | Incomum | 0,95 s | [Resultado](full-campaign-run/rusted_dual_blades.json) |
| Lâmina do Marco | Raro | 1,00 s | [Resultado](full-campaign-run/marco_blade.json) |
| Arco curto | Comum | 1,23 s | [Resultado](full-campaign-run/shortbow.json) |

São as armas realmente obtidas ou compradas, com raridades diferentes. A espada grande mata esse inimigo em um golpe; esse resultado não estabelece superioridade contra todos os chefes, nem representa uma média estatística. O controlador conhece o estado dos ataques e reage com precisão superior à de um jogador iniciante.

## Combinação prática recomendada nesta jornada

**Espada grande relicária + arco curto no Q + Konrad**, com **elmo de ferro, túnica acolchoada, luvas de linho, grevas da guarda e botas de couro**. A Lâmina do Marco permanece como alternativa mais rápida para contra-ataques. A build preparada tem nível 4, três pontos em Força e três em Vigor, 147 de vida máxima, cinco tônicos e 23 coroas. Anel e colar permanecem vazios: não foram obtidos nessa seed e percurso. A recomendação não presume itens adicionados por ferramentas de desenvolvimento.

![Inventário da build preparada](full-campaign-run/inventory-build.png)

O **Laboratório** local recebeu essa jornada concluída. Jornada de Marcos, Jornada II e Jornada III foram preservadas. Uma [cópia do save concluído](full-campaign-run/Campanha-concluida.json) acompanha o relatório. O save da campanha e as cópias dos ensaios foram mantidos separados durante os testes.

## Melhor dano calculado e seus limites

A [análise do catálogo e dos itens obtidos](full-campaign-run/gear-analysis.json) enumera as combinações por slot, com o mesmo bônus de progressão de +12 de dano. Considera dano por golpe, crítico limitado a 75% e duração completa do ataque. Essa conta fornece dano de rajada teórico e exclui recuperação de stamina, alcance, erros, defesa inimiga, parry, companhia e disponibilidade dos itens.

- Entre os itens obtidos, as **Lâminas gêmeas gastas** com as cinco peças acima chegam a **138 de dano por segundo teórico de rajada**. Na amostra do inimigo comum, a relicária venceu pelo golpe único. Isso mostra por que DPS e tempo de abate precisam ser lidos juntos.
- No catálogo completo, a maior rajada calculada foi **Adagas da noite, Diadema de ferro, Veste rúnica azul, Manoplas rúnicas, Calças ligeiras, Botas passo-do-vento, Amuleto do Coração de Vadronia e Anel de sinete**, com aproximadamente **284,67 DPS teóricos** nesse mesmo nível/atributos. Essa combinação não foi obtida nem testada em combate na campanha; sua superioridade em jogo permanece não comprovada.

## O que funciona e o que falta melhorar

**Funcionou:** encadeamento dos dois capítulos; coleta e entrega dos quatro favores; progressão e gasto de atributos; compras e equipamentos; defesa, parry, espada, arco e pulso; colaboração de Konrad; passagem física pelas portas; recompensas; viagem; audiência e escolha de política; múltiplos saves e recuperação pelo ESC. A jornada final e os quatro ensaios encerraram sem erros ou avisos nos logs.

**Prioridades de design observadas:**

1. **Chefe com Konrad.** Na jornada gravada, o Guardião caiu em cerca de 3,47 s com a Lâmina de Grünwald e Konrad. A precisão do controlador favorece esse resultado, mas ele sugere pressão insuficiente contra parry e dano concentrado da dupla. Convém testar com pessoas antes de mudar números.
2. **Variedade das missões.** Os quatro favores funcionam, mas predominam coleta, entrega e conversa. O capítulo 2 é principalmente social e logístico. Faltam situações que peçam decisões e execução diferentes usando as mecânicas existentes.
3. **Acesso aos equipamentos.** O catálogo tem mais variedade do que esta curta progressão entrega. Acessórios e várias famílias de armadura não apareceram no percurso. Faltam fontes de recompensa mais claras e opções regulares para preencher os slots.
4. **Leitura do inventário.** O painel mostra estatísticas individuais, mas ajudaria ter um resumo da build e uma comparação direta de custo, cadência e alcance. Nomes longos dependem da seleção para leitura completa.

Não alterei o balanceamento do jogo a partir de uma única run automatizada. Os arquivos novos tornam a jornada e a comparação reproduzíveis. Os ajustes feitos nesta etapa foram no controlador dos testes: escolha de caminhos, abordagem de NPCs em movimento, seleção visual dos botões, registro de transições e liberação dos recursos ao encerrar.

## Reprodução

Crie uma pasta de saída existente e execute a partir da raiz do projeto:

```powershell
& 'C:/Users/Marcos/Downloads/Godot_v4.7.2-stable_win64_console.exe' --path . --fixed-fps 60 --script res://scripts/tests/full_campaign_run.gd -- C:/Users/Marcos/Documents/Codex/2026-11-30/chat-eu/outputs/Run-final --record
```

O script cria uma jornada isolada com nome único, iniciada pelo menu. `--record` salva quadros dos combates. O log informa a localização do save. Para a comparação, `scripts/tests/gear_trial.gd` recebe pasta de saída, arquivo de save e o modo `prepare`, `inspect` ou o ID de uma arma possuída. Ele clona o checkpoint antes de operar.

```powershell
python tools/analyze_run_gear.py docs/reports/full-campaign-run/prepared-run.json gear-analysis.json docs/reports/full-campaign-run/Campanha-concluida.json
```

O analisador usa os itens do registro passado como primeiro argumento. Para incluir as compras posteriores, passe o `run.json` produzido pelo modo `prepare`.

Referência técnica consultada: [Godot — Using InputEvent](https://docs.godotengine.org/en/stable/tutorials/inputs/inputevent.html), para a alimentação de eventos no motor. Não foram importados plugins. Não foi gerada distribuição Windows.

## Revisão da documentação

Self-review in the same session. Foram confrontados os capítulos concluídos, itens, atributos, raridades, tempos e número de mortes com os saves e registros. O contador antigo de reduções de HP do log integral também pode refletir reaplicação de estatísticas no load; ele não foi usado como total de dano de combate neste relatório. O controlador atual conta o sinal de dano real. Os links locais foram verificados por ferramenta. Continuam pendentes playtests humanos de ritmo, dificuldade e experiência subjetiva.
