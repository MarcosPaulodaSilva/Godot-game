# Organização de pastas, contexto e repositórios

Entrega de 01/12/2026. O jogo permanece na versão 0.3.3; esta etapa organiza continuidade, documentação e arquivos auxiliares. Não altera gameplay, controles, músicas ou fontes de arte aprovadas.

## Entrada única para retomar

Leia [START_HERE](../START_HERE.md) e [PROJECT_STATE](../project-state/PROJECT_STATE.md). O guia aponta por assunto os scripts, fontes de arte, história, personagens, itens, áudio e testes. O [índice de relatórios](README.md) diferencia a evidência mais recente das etapas substituídas; o [fluxo de trabalho](../workflow/README.md) reúne comandos e publicação.

- AGENTS.md passou de 414 para 59 linhas; o texto atual contém aproximadamente 69% menos caracteres. Não é uma medição exata de tokens.
- O estado passou de 94 para 43 linhas e deixou de misturar o estado vigente com entregas antigas.
- Os dois documentos anteriores foram preservados em [docs/history](../history/state-before-organization.md), com aviso de contexto histórico. As [instruções anteriores](../history/agent-instructions-before-organization.md) não são carregadas como regras atuais.
- CLAUDE.md importa apenas AGENTS.md. As preferências de Marcos, cânone, anti-overengineering, segurança de saves e proibição de novas distribuições Windows continuam explícitas.
- O README principal apresenta o jogo e encaminha ao mapa de arquivos; não replica a lista inteira de relatórios.

## Três repositórios

| Repositório | Papel e revisão de organização |
|---|---|
| [Godot-game](https://github.com/MarcosPaulodaSilva/Godot-game) | Código, assets integrados, estado e novas entregas |
| [Projeto-R](https://github.com/MarcosPaulodaSilva/Projeto-R/commit/c05d0728520949b23a0579a63cd005dc88b1b296) | Origem preservada, README/AGENTS corrigidos e CONTINUE_IN_GODOT.md |
| [Snapshot Unity](https://github.com/MarcosPaulodaSilva/Projeto-R-2026-10-06_00-13-56/commit/fd68b552408f1748220dd90784a48bd61d375fe5) | Fonte histórica; guia de continuidade e instruções antigas arquivadas |

As duas cópias históricas locais foram atualizadas por fast-forward. Na cópia Unity, foram preservadas duas alterações preexistentes em ExplorerMotor.cs e CharacterView.cs; elas não foram incluídas nesta publicação. Não houve replicação do jogo Godot para os repositórios antigos.

## Pastas deste PC

| Papel | Caminho |
|---|---|
| Projeto editável | C:/Users/Marcos/Documents/Antigravity/Godot-game |
| Ponto de retomada da conversa | C:/Users/Marcos/Documents/Codex/2026-11-30/chat-eu/README.md |
| Entregas atuais | outputs/README.md nessa área |
| Dependências auxiliares existentes | work/python nessa área |
| Investigações antigas | work/archive/2026-12-01 nessa área |
| Ensaios intermediários da run | outputs/archive/2026-12-01-run-tests nessa área |
| Mapa exato das mudanças de caminho | work/organization/archive-map.json nessa área |
| Originais e clones históricos | C:/Users/Marcos/Downloads/Projeto R/LEIA-PRIMEIRO.md |

Foram arquivadas **35 entradas** entre investigações, pastas de ensaio e arquivos intermediários. Os nomes originais permanecem no arquivo. Os vídeos, saves e imagens finais entregues em Run-final, Build-final e Polimento-do-mundo mantiveram seus caminhos. As capturas antigas já compartilhadas também permanecem na raiz de outputs, identificadas pelo índice como históricas.

Após decodificar e validar o vídeo completo, foram removidos **156 PNGs de quadros intermediários**, liberando **14.196.447 bytes**, cerca de 13,54 MiB. O vídeo e as capturas finais foram preservados. Na cópia histórica foram removidos 31 arquivos .import não versionados e sem uso, totalizando 32.436 bytes; o limite local .gdignore foi mantido.

## Organização do projeto e editor

- docs/.gdignore separa documentação da importação de recursos na Godot. Há **40 imagens documentais**, somando **36.011.043 bytes**, nessa árvore; seus arquivos continuam disponíveis para leitura e GitHub. Essa medida evita importação desnecessária, não significa remoção desse volume de disco nem ganho de FPS medido.
- A galeria do jogo usa colagens em assets/vadronia/portraits, preservadas. A busca de consumidores em cenas/scripts/Resources não encontrou dependência de recursos em docs.
- Foram retirados três diretórios vazios de boilerplate em scripts: npc, player e ui. Nenhum arquivo de gameplay foi movido.
- O aplicador visual antigo foi removido; o relatório daquela etapa foi marcado como substituído e encaminha ao fluxo vigente. Seu conteúdo permanece no histórico Git.
- .gitignore passou a cobrir caches Python, ambiente local, logs temporários e local-artifacts. Evidências deliberadamente versionadas em docs/reports continuam permitidas.
- tools/maintenance/git_payload.py substitui os helpers temporários externos para manifesto staged e blocos base64. Usa apenas Python padrão e Git; não publica nem modifica arquivos por conta própria.
- Corrigido o caminho do manifesto/contexto musical nas referências: previous-godot/assets/music, com as seis faixas de origem preservadas.

Referência técnica: [organização de projetos na Godot](https://docs.godotengine.org/en/stable/tutorials/best_practices/project_organization.html). A separação entre documentação, fontes e recursos usados no jogo orientou a organização.

## Verificações

- Importação da Godot 4.7.2 concluída sem erro de script/recurso: [log](organization-checks/godot-import.log).
- Combat smoke test aprovado: [log](organization-checks/smoke.log).
- Journey regression aprovada, com os menus e a continuidade da jornada: [log](organization-checks/journey.log).
- Mapa das 35 movimentações conferido: origens arquivadas e destinos existentes, dentro das áreas esperadas.
- Vídeo final decodificado antes da remoção dos quadros.
- Links locais da documentação conferidos por ferramenta, incluindo as referências históricas: [resultado](organization-checks/doc-links.log).
- Revisão de diff para confirmar ausência de mudanças em gameplay, Resources, áudio e sprites.
- Publicação dos três repositórios conferida com seus respectivos commits e cópias locais.

Self-review in the same session. Os números vieram do inventário local; não foi prometido consumo fixo de tokens ou aumento de FPS. A organização oferece caminhos curtos e reduz a leitura inicial. Não houve nova run integral nesta etapa, nova distribuição Windows ou limpeza de pastas de outros projetos.
