# Port nativo da campanha HTML com o mundo Godot

Entrega 0.4.0, 02/12/2026. Esta etapa torna a campanha da referência jogável em cenas/scripts Godot e preserva o visual aprovado do mundo. O HTML serve como referência visual somente para organização de menus, inventário e estatísticas, conforme a última correção de Marcos. Nenhum asset anterior foi substituído nesta entrega; não há navegador embutido.

## Origem e observação

Original preservado: C:/Users/Marcos/Downloads/Projeto R/Projeto R GPT/projeto-r-v0.25.9-cloud-base-0.14.html, 296365 bytes. SHA256 antes/depois: 9D5E835145BB8F768AE407056ABD1418BE9194BC63BF78BD54DB5A6259F29B0C.

O original foi localizado pelo Explorador e aberto. Para jogar sem alterar seu armazenamento pessoal, usou-se uma cópia idêntica servida em origem local separada. Foram observados conversa/aceitação de Konrad, contribuição à paliçada, movimentação, combate, esquiva, tônico, inventário, diário, noite, clima e resgate. Houve duas mortes nessa exploração manual; não foi concluída a missão da estrada nem a dungeon HTML. O contador de mortes de inimigos também recebe atividade dos guardas; não prova abates do jogador.

A extração executada com DOM simulado reproduziu `showDialogue is not defined`: a extensão v0.25.3 tenta acessar função privada após o fechamento da IIFE. Isso interrompe extensões seguintes. É diagnóstico da execução isolada, sem alegar confirmação pelo console do navegador. O arquivo se chama 0.25.9, mas título interno e marcador de build são anteriores. Definições posteriores foram recuperadas do código e adaptadas nativamente.

Para comparação de organização de inventário também foi consultado o código aberto [GDQuest Open RPG](https://github.com/gdquest-demos/godot-open-rpg/blob/main/src/common/inventory.gd). Não foi importado um framework novo.

## Implementado e compatibilidade

| Área | Resultado |
|---|---|
| Missões | Cinco pedidos com aceitação, objetivos, devolução, recompensa única e diário: estrada, ervas, forja, marco antigo e vozes da vila |
| Moradores | Brunna ferreira junto à forja, Gerda junto à fazenda, Otto na estalagem, Elsbeth curandeira e Konrad guarda. Sprites existentes preservados; demais moradores mantêm presença compatível |
| Serviços | Tratamento, pousada, venda de peles, comércio com reputação e lâmina final desbloqueada pelo Guardião |
| Equipamento | 17 Resources da referência, descrições/estatísticas, escudo secundário e IDs html_ sem sobrescrever os itens anteriores |
| Inventário | Bolsa à esquerda, detalhes/comparação à direita, equipamento na mesma tela, ícones e ações contextuais |
| Personagem | Cinco atributos, investimento/redistribuição, derivados, custos, confiança e relações |
| Combate | Valores iniciais e custos adaptados, arqueiro, veterano, sombras, aparo de projéteis; Guardião de 380 PV em duas fases |
| Comunidade | Diárias, projetos, necessidades, vínculos, recuperação, oito memórias originais, títulos e conversas coletivas ao entardecer |
| Morte | Resgate nativo; perda de moedas/XP e metade dos suprimentos novos da cripta; itens de missão/equipamento protegidos |
| Persistência | Save/load no menu, autosave das alterações, estado dentro de story_flags, slots novos separados dos antigos |

**Jogar** usa a campanha nova em user://html0259. **Jornadas anteriores** mantém os saves originais em user:// e os dois capítulos anteriores, incluindo a capital. A 0.3.4 permanece como checkpoint Git 389dac5915b075b0bbf3e303bb87aa982afbe4a7. Não houve alteração dos saves pessoais nem do HTML original.

Preservados por escolha de Marcos: mapa/arte Godot, movimentos/ataques existentes, I e ESC centralizando funções, Q alternando arma/arco, cinco minutos de luz e dois de noite e músicas por área. A ruína usa o mapa nativo de oito salas; geometria e RNG não são cópia exata do HTML. Fórmulas secundárias da comunidade e cadência das conversas são adaptações. Não se declara equivalência integral de todas as extensões JavaScript.

## Testado e corrigido

- Importação do projeto no editor: exit 0, sem exportar executável.
- reference_campaign_regression: exit 0; cenários preparados verificam começo, catálogo, objetivos/recompensas, interfaces, autosave/load, morte real com resgate e perdas, reunião física de moradores e conversa ao entardecer.
- reference_campaign_run: exit 0. Controlador automatizado usa movimento, combate e ações de interface, sem injetar vida, loot ou conclusão de missão. Aceitou e concluiu as cinco missões, comprou/equipou itens, investiu atributos, recrutou Konrad, atravessou a cripta, venceu o Guardião, retornou e salvou/carregou. Nível final 5, zero mortes e 90 PV de dano acumulado. Também houve uma execução renderizada completa com esses resultados.
- full_campaign_run legado: exit 0, concluiu os dois capítulos, nível 4 e zero mortes. Perfil anterior continua funcional.
- combat_smoke_test, community_regression, journey_regression, capital_regression, village_watch_regression e world_polish_regression: exit 0.
- audio_regression: exit 0 em Godot renderizada com áudio; fontes/transições existentes preservadas.
- reference_ui_review: amostra preparada e renderizada, sem rolagem horizontal. Inventário 852×484 dentro de viewport 852×520; Personagem 844×618, com rolagem vertical para relações. Não representa itens obtidos numa run.

Durante a run foi reproduzido bloqueio no retorno à vila: após um atalho direto, o caminho em cache retomava pontos atrás do personagem, fazendo-o oscilar. VillageRoutes agora recalcula a partir da posição atual ao sair do atalho. Foram corrigidos painéis estreitos, ícones de referência sem correspondência, retorno de Personagem ao inventário e retenção de texturas em cache no encerramento. O teste do catálogo foi atualizado para aceitar Texture2D de 32 pixels, incluindo os ícones gerados, em vez de exigir exclusivamente AtlasTexture.

As runs são automatizadas e aceleradas; não representam experiência ou ritmo humano. Morte e alguns eventos comunitários foram validados em cenários preparados separados. Ainda cabe revisão humana de dificuldade, leitura e paridade de detalhes secundários. A arte do mundo não foi refeita nem promovida como nova nesta etapa.

## Capturas reais dos menus

![Inventário nativo, amostra preparada](port-html-checks/inventory-final.png)

![Personagem nativo, amostra preparada](port-html-checks/character-final.png)

Resumo verificável: [results.json](port-html-checks/results.json). Logs, imagens de combate e run.json completos ficam na entrega local C:/Users/Marcos/Documents/Codex/2026-11-30/chat-eu/outputs/Port-HTML. Não são saves pessoais.

## Continuar ou reproduzir

| Assunto | Caminho relativo à raiz |
|---|---|
| Campanha/diálogos/serviços | scripts/world/reference_campaign.gd |
| Dados auditáveis | resources/reference/content.json e items/ |
| Extração do original sem modificá-lo | tools/reference/export_html_data.cjs |
| Resources dos itens | tools/reference/import_html_items.py |
| Layouts | scenes/ui/pause_menu.gd e character_page.gd |
| Rotinas e caminho | scripts/world/village_chatter.gd e village_routes.gd |
| Persistência e seleção de perfil | scripts/autoload/save_manager.gd e scenes/ui/title_screen.gd |

Da raiz do projeto, com Godot no PATH:

```powershell
godot --headless --path . --editor --import --quit
godot --headless --path . --fixed-fps 60 --script res://scripts/tests/reference_campaign_regression.gd
New-Item -ItemType Directory -Force -Path C:/Temp/ProjetoR-run
godot --headless --path . --fixed-fps 60 --script res://scripts/tests/reference_campaign_run.gd -- C:/Temp/ProjetoR-run
godot --path . --fixed-fps 60 --script res://scripts/tests/reference_ui_review.gd -- C:/Temp/ProjetoR-run
```

O teste de áudio requer execução renderizada: `godot --path . --script res://scripts/tests/audio_regression.gd`. Nenhum comando acima gera distribuição Windows.
