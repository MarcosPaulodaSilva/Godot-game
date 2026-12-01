# Revisão final de Grünwald · 0.1.1

## Como identificar a versão

Abra o `project.godot` na raiz do repositório Godot-game com Godot 4.7.2. A tela inicial exibe **Versão 0.1.1**. Na máquina de Marcos, o repositório oficial está em `C:/Users/Marcos/Documents/Antigravity/Godot-game`. A instalação chamada **Projeto R - Vadronia**, em Downloads, corresponde ao protótipo de outubro, com outra cena inicial e outra pasta de saves.

## Mecânicas e sprites revisados

| Área | Correção e resultado |
| --- | --- |
| Combate e equipamento | Trocar armadura atualiza atributos durante o golpe. Trocar a arma encerra o golpe antigo. A direção e a colisão continuam alinhadas à lâmina. A defesa, o aparo e a esquiva continuam usando stamina. |
| Derrota e transições | Durante a espera pelo resgate, o jogo protege o slot e bloqueia interações. O resgate reinicializa o estado de combate. Flechas e pulsos ativos são encerrados ao carregar uma partida ou entrar na cripta. |
| Saves | O arquivo passa por validação antes de alterar o mundo, a jornada ou o inventário. Falhas de escrita preservam o último save. A revisão mantém o formato de save existente. |
| Áudio | O botão Sair e o fechamento da janela interrompem a música e os efeitos antes de encerrar o jogo. |
| Recompensas | A revisão confirmou a recompensa única dos três relatos e corrigiu o texto de releitura. Os baús, o capitão e as recompensas de missão usam as regras atuais de elegibilidade. |
| Personagens | As quatro vistas estáticas dos NPCs e as poses animadas do protagonista mantêm o ponto de apoio dos pés e os retratos da revisão visual. A caminhada mantém a passada em telas com frequência maior que a simulação. Inimigos viram para a direção indicada pelo ataque. A lâmina se encaixa pelo cabo e o rastro nasce na ponta. |
| Vila e companhia | Os moradores chegam aos postos de trabalho e de abrigo. O ciclo mantém cinco minutos de luz e dois de noite. Konrad conserva a ordem de seguir, esperar ou voltar à praça. |

## Posição dos pontos interativos

A coordenada é o centro do ponto no mapa externo, em pixels do mundo. O jogador interage de uma posição transitável próxima.

| Zona | Ponto | Posição e uso |
| --- | --- | --- |
| Praça | Chegada, poço e Otto | Chegada `(0, 48)`. Poço `(12, 23)`, restaura stamina. Banca de Otto `(-94, 67)`, compra e venda. |
| Praça | Três relatos | Mural `(107, 46)`, banca do relato `(82, -30)` e placa da Guilda `(-20, -87)`. Juntos liberam o portal. |
| Praça e forja | Gerda, Henning e treino | Gerda junto ao poço `(-67, 33)`. Forja de Henning `(-196, -10)`. Boneco de treino no pátio `(-253, -14)`. |
| Oeste e noroeste | Estalagem, placa do lago e corda | Helga na estalagem `(-341, 90)`. Placa no entroncamento oeste `(-441, 22)`. Corda junto ao deque `(-508, -148)`, após falar com Gerda. |
| Leste | Casa de Elsbeth, bifurcação e ervas | Elsbeth `(219, -49)`. Placa do bosque `(352, -6)`. Folhas em `(334, -69)`, `(301, 72)` e `(249, 104)`, após aceitar a missão. A placa ficou na margem da estrada, e a folha leste ficou afastada de Bran. |
| Sul da estrada leste | Fazenda e caixa | Eliza no portão `(305, 195)`. Caixa da colheita junto à cerca `(272, 184)`, durante o pedido de Eliza. |
| Sudeste | Acampamento | Dois bandidos começam na clareira em `(533, 137)` e `(593, 184)`. Podem fornecer ferro recuperado. |
| Nordeste | Ruína e portal | Portal sob o arco em `(524, -229)`. Entre depois de conferir os três relatos. O selo azul após o Guardião permite retornar. |

Em **ESC → Mapa**, o ponto branco marca o jogador. Na cripta, marca o portal externo. Os losangos dourados indicam relatos pendentes, itens de missão ativos ou entregas prontas. O mapa também distingue o lago, a praça, a ruína, a fazenda e o acampamento por cor.

Em **ESC → Catálogo de itens**, os **73 itens** exibem **Onde encontrar**. Equipamento inicial, banca de Otto, folhas, ferro, Fragmento do Guardião e Lâmina do Marco têm origem identificável. Equipamento de sorteio pode aparecer no baú ou com o capitão conforme o item e sua raridade. O conteúdo desses encontros acompanha a seed. A busca aceita nome, tipo, raridade e local.

## Validação executada

- Importação e execução em Godot 4.7.2. O menu, a vila com os sprites atuais, o mapa e o catálogo foram capturados no jogo renderizado.
- As três suítes do projeto cobrem combate e stamina, inventário, mapa, missões, isolamento entre a jornada normal e o Laboratório, ordens de Konrad, ciclo e respawn. A regressão compara 128 seeds e comprova o bloqueio físico dos portões e o retorno em quatro percursos.
- A inspeção de navegação amostrou mais de dez mil posições conectadas à praça com o corpo físico do protagonista. Conferiu a ação E nos treze pontos interativos, nos onze moradores e guarda, e as rotinas diurnas e noturnas dos dez civis.
- Em um teste isolado na arena da seed 1047, a espada do jogador derrotou o Guardião de 220 HP com comandos do jogo. O Guardião entrou na segunda fase. O teste confirmou aparo, Fragmento do Guardião e saída pelo selo. O percurso que compara quatro seeds usa derrotas assistidas para verificar todos os portões.
- Na inspeção a 120 quadros por segundo, a marcha manteve as quatro poses de caminhada durante o deslocamento. A correção evita a pose parada entre ticks físicos.
- Em cinco execuções pelo botão Sair e uma pelo fechamento da janela, o jogo encerrou sem os avisos de áudio reproduzidos antes da correção. [Encerramento de jogos na documentação da Godot](https://docs.godotengine.org/en/4.7/tutorials/inputs/handling_quit_requests.html)

## Referências

O Projeto R preserva seus dois arquivos históricos. Consultei o histórico visual sobre empunhadura e proporção. Comparei a leitura das rotas e serviços com a vila aberta de Little Adventure e a separação de movimento e janela de impacto com Pixel Origins. [Projeto-R](https://github.com/MarcosPaulodaSilva/Projeto-R) · [Snapshot Unity](https://github.com/MarcosPaulodaSilva/Projeto-R-2026-10-06_00-13-56) · [Little Adventure](https://github.com/imikado/dupotLittleAdventure) · [Pixel Origins V2](https://github.com/Blue-Shell-Studios/Pixel-Origins-V2).
