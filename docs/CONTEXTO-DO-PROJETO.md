# Projeto R — Central de contexto

Este documento é uma referência sob demanda para histórico, fontes e decisões compartilhadas; não é leitura inicial obrigatória. Para tarefas específicas, use [START_HERE](START_HERE.md) e procure apenas os trechos necessários. O chat **Projeto R — Central de contexto** guarda as decisões que atravessam várias áreas, os pedidos de Marcos e o histórico das mudanças de direção. O repositório guarda os arquivos que qualquer chat precisa consultar.

O jogo ativo é um RPG de ação 2D em JavaScript e Canvas, na pasta `motor/` de `Projeto R Motor`. O nome `Godot-game` identifica o repositório que acompanha o desenvolvimento. Confira a versão, as funcionalidades e os limites da última validação no [estado atual](project-state/PROJECT_STATE.md). [Repositório ativo](https://github.com/MarcosPaulodaSilva/Godot-game).

## História, prompts e referências

| Material | Onde consultar |
|---|---|
| Visão original, reinos, política, progressão e mistérios | [Super Master Prompt](world/SUPER-MASTER-PROMPT.txt) e [bíblia de história e mundo](world/biblia-historia-mundo-lore-projeto-r.txt) |
| Elenco, família Morigan e bíblia de pré-produção | [Mundo e elenco](world/WORLD_AND_CAST_REFERENCE.md) |
| Capítulos atuais, desvios do prompt e mistérios reservados | [Campanha e cânone](project-state/CAMPANHA-E-CANONE.md) e [campanha no código](../motor/game/campaign.js) |
| Protótipo Cloud 0.16.1 de Claude e Cloud Base 0.25.9 de GPT | [Comparação com as versões HTML](COMPARACAO-HTML.md) |
| Plantas aprovadas, prompts de imagem, colisões e capturas | [Grünwald e Vadronia](arte/novos-mapas/README.md), [prompts dos mapas](arte/novos-mapas/fontes/PROMPTS.md) e [guia da malha](arte/novos-mapas/colisao/README.md) |
| Retratos, sprites, castelo, objetos, música e efeitos | [Arquivo de arte](arte/README.md) e [mídia do motor](../motor/assets/README.md) |
| Repositórios de origem e snapshot Vadronia Demo | [Origens históricas](START_HERE.md) |

Em `Downloads/Projeto R`, `Projeto R Claude` guarda `projeto-r-v0_16_1-vadronia.html` e o histórico dessa versão. `Projeto R GPT` guarda `projeto-r-v0.25.9-cloud-base-0.14.html`. `Projeto R Lore`, `Projeto R Imagens de Referencia`, `Projeto R Musica` e `Projeto R Relatório` preservam material fonte local. Para trabalhar a partir do GitHub, comece pelos arquivos versionados na tabela.

## Linha do tempo

| Etapa | Registro |
|---|---|
| Pré-produção em Unity e protótipos Cloud em HTML | A bíblia preserva a visão de mundo, e os comparativos registram as decisões testadas nos protótipos. [Mundo e elenco](world/WORLD_AND_CAST_REFERENCE.md) · [Comparações Cloud](COMPARACAO-HTML.md) |
| Protótipo em Godot e recuperação das fontes | O histórico conserva a cripta, as correções de execução e a importação de narrativa, arte e som. [Revisão em Godot](https://github.com/MarcosPaulodaSilva/Godot-game/commit/b1bc261abb87932b0ae121fc9f8949f43a2c1aa2) |
| Motor JavaScript assume o desenvolvimento | A campanha passa a rodar no motor de simulação. A organização dos arquivos passa a acompanhar essa versão. [Integração da campanha](https://github.com/MarcosPaulodaSilva/Godot-game/commit/1e47329ee9794e33c961e48c42d4d94dcf2ee059) · [Mudança para JavaScript](https://github.com/MarcosPaulodaSilva/Godot-game/commit/1a7f79137bb8c0382f9c46037e1407a73c0f2b34) |
| Grünwald e Vadronia ganham as pinturas aprovadas | As artes entram como cenário. A colisão passa a seguir o desenho e os caminhos são verificados pelo teste de caminhada. [Traçado das máscaras](https://github.com/MarcosPaulodaSilva/Godot-game/commit/bfbc1c61e1b4d0fa84e09052e11c4d2796c074b1) · [Pátios e passagens](https://github.com/MarcosPaulodaSilva/Godot-game/commit/b26278e44719fa6f9380a756e4392466af128420) |
| Inventário e interface recuperam a clareza dos protótipos | Mochila em grade, comparação de peças, missão atual, cartas e conversas no rodapé. [Inventário](https://github.com/MarcosPaulodaSilva/Godot-game/commit/6475fb5b7b649f872bbd3bd8088e21c37efe266b) · [Fluxo da 0.16.1](https://github.com/MarcosPaulodaSilva/Godot-game/commit/022e1a82b00173fd5d01c613d7a43fc020b468fd) |
| Câmera e nitidez da 0.10.19 | Aproximação da câmera, Canvas em resolução nativa e sprites recortados em tamanho maior. [Implementação](https://github.com/MarcosPaulodaSilva/Godot-game/commit/cb8634ca98e17ba7c0a6cbb09c6104987c820848) |
| Manuseio de itens e cinto configurável | Arrastar entre mochila, equipamento e cinto. Os itens largados ficam no mapa e entram no save. O menu de ações e a configuração do cinto também funcionam no controle. [Manuseio](https://github.com/MarcosPaulodaSilva/Godot-game/commit/98ccd1937f203972abaded4518ee532dea84287c) · [Ações no controle](https://github.com/MarcosPaulodaSilva/Godot-game/commit/fbf0932b68368af73100aabcbdf8f9ae5e3d40cb) · [Controles e regras](project-state/PERSONAGEM.md#manusear-itens) |
| Vadronia compacta na 0.10.22 | Pintura nova na escala dos personagens, ruas e malha redesenhadas e migração das posições dos saves da capital. A revisão seguinte levou a pintura para o mapa do ESC. [Planta de Vadronia](arte/novos-mapas/README.md#vadronia) · [Implementação](https://github.com/MarcosPaulodaSilva/Godot-game/commit/f7895fc2bd0bead4067dd0fd184fc0bc658c21c4) |
| Grünwald e retratos em alta resolução na 0.10.24 | O jogo usa a pintura ampliada de Grünwald e retratos maiores nas conversas. As coordenadas e a máscara de colisão da vila seguem a pintura original. [Fontes e reprodução](arte/novos-mapas/README.md#resolução-do-vilarejo-e-dos-retratos-01024) · [Implementação](https://github.com/MarcosPaulodaSilva/Godot-game/commit/2807ca51f3c14ee57e756b76b1c3315d4bff4b3f) |
| Motor e depuração na 0.10.25 | Grade espacial para consultas de colisão, cache de pinturas e quebras de texto, e painel F1 com tempos de quadro e malha de colisão. O guia explica como usar os serviços no desenho e nos testes. [Motor e validação](project-state/MOTOR-E-VALIDACAO.md#organização) · [Revisão integrada](https://github.com/MarcosPaulodaSilva/Godot-game/pull/11) |

Para ver mudanças por área, use o histórico da `main` com o caminho encontrado no [guia de arquivos](START_HERE.md).

```powershell
git log --oneline origin/main
git log --oneline origin/main -- motor/game/campaign.js
```

## Decisões que os chats compartilham

- **Campanha.** O protagonista chega sem nome, conquista confiança em Grünwald e recebe o convite da família Morigan. Vadronia amplia a trama com as caravanas, a audiência e o Arquivo. A travessia e a última conferência vêm antes da escolha de Nicasia sobre a relação. Konrad entra como companheiro por confiança e pode esperar ou voltar ao posto. [Campanha e cânone](project-state/CAMPANHA-E-CANONE.md) · [Rotinas e vínculos](project-state/VIDA-SOCIAL.md).
- **Experiência.** Uma missão aparece por vez no HUD. O Diário reúne cartas, fama e capítulos. O inventário no I reúne mochila, equipamento e personagem. O mapa deve fazer sentido pelo desenho e pelas passagens que o jogador encontra. [Estado atual](project-state/PROJECT_STATE.md) · [Plantas e colisões](arte/novos-mapas/README.md).
- **Implementação.** Parta da experiência pedida por Marcos. Use soluções diretas, compare precedentes próximos e só adote sistemas mais abstratos quando houver um uso imediato ou uma fase futura mapeada. Codex e Claude têm autonomia para melhorar o trabalho existente e compartilhar o resultado pelo Git. Use o Laboratório ou armazenamento temporário ao testar. [Instruções do projeto](../AGENTS.md) · [Guia de colaboração](COLABORACAO.md).

## Como abrir um chat especializado

Comece pela tarefa e aponte para esta central. O [guia de arquivos](START_HERE.md) leva aos documentos e ao código por área. História e cânone, NPCs e rotinas, mapas e colisões, arte e áudio, combate e progressão, interface e saves ou motor e validação podem ser tocados em conversas próprias.

> Você está trabalhando no Projeto R na área de **[área]**. Trabalhe no repositório `Projeto R Motor`, com a `main` do GitHub como base comum. Leia `AGENTS.md` e use `docs/START_HERE.md` para localizar a área. Consulte apenas as seções relevantes da central ou do estado geral se a tarefa exigir. A tarefa é **[pedido]**. Confira o trabalho em andamento antes de editar, valide o que mudou e registre o commit, os testes e as decisões que outras áreas precisam saber.

Traga a este chat as decisões que mudam o cânone, a direção do jogo, os controles compartilhados ou o caminho de integração entre áreas. A atualização permanente vai no documento do sistema correspondente, acessível por este índice. [Como entregar uma mudança](COLABORACAO.md#como-passar-uma-mudança-adiante).
