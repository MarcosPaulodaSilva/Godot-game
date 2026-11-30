# Grünwald · Lago, missões e ciclo da vila

## Exploração e apresentação

- A bifurcação oeste agora tem uma placa e uma trilha mais larga para o ancoradouro. A margem tem um deque percorrível, juncos, bancos e reflexos animados. As árvores abrem espaço para a entrada do lago e ficam translúcidas quando escondem o herói.
- A praça ganhou um aro de pedra ao redor do poço, novo calçamento, floreiras e área de entrega. Otto atende junto à banca. Lukas faz a entrega do meio-dia e Brunna passa da Guilda à praça durante a tarde.
- A interface tem barras menores, falas com nome destacado, um painel compacto de conversa com Konrad e novos acabamentos. O título e o mapa do ESC acompanham a nova trilha. A cripta recebeu bordas de alvenaria e mosaicos no piso da entrada e da arena do Guardião.

## Missões, horários e Konrad

- O diário em **ESC → Diário e história** mostra a próxima ação, a localização e a contagem de cada tarefa. **!** indica uma conversa ou um relato novo, **◆** marca itens de missão ativos e **✓** indica uma entrega pronta ou o convite para Konrad. Os símbolos aparecem perto do jogador.
- Gerda pede ajuda para recuperar a corda do ancoradouro. O trajeto leva da praça ao deque e volta para a entrega. As missões anteriores conservam suas flags, recompensas e requisitos.
- O relógio reserva **5 minutos reais** para o período de luz, das **06:00 às 20:00**, e **2 minutos** para a noite. Os moradores se abrigam no entardecer e voltam aos postos ao amanhecer. O acampamento volta a ser ocupado depois do amanhecer quando o jogador está longe. O feito anterior de defesa e as entregas já concluídas permanecem no save.
- Depois de ganhar a confiança do guarda, fale com ele usando **E** para mandar esperar, voltar à praça ou acompanhar novamente. A ordem e a posição de espera são salvas. Konrad respeita a ordem de esperar do lado de fora quando o jogador atravessa o portal. Se o jogador o deixar esperando dentro da cripta e sair, ele volta à praça.

## Referências consultadas

- O snapshot Unity do Projeto R registra a transparência das copas para manter os personagens legíveis. A versão Godot aplica o mesmo princípio à posição do herói e conserva o bloqueio do tronco. [Estado do snapshot Unity](https://github.com/MarcosPaulodaSilva/Projeto-R-2026-10-06_00-13-56/blob/main/PROJECT_STATE.md) · [Repositório histórico](https://github.com/MarcosPaulodaSilva/Projeto-R).
- Pixel Origins demonstra tarefas locais com entrega por diálogo. Little Adventure usa o poço e os serviços como motivos para explorar o vilarejo. Esses precedentes orientaram o percurso curto de Gerda e as indicações de objetivo no mesmo diário da história. [Pixel Origins V2](https://github.com/Blue-Shell-Studios/Pixel-Origins-V2) · [Little Adventure](https://github.com/imikado/dupotLittleAdventure).
- SeverActions distingue seguir, esperar e dispensar um companheiro por diálogo. As três ordens foram adaptadas para aproveitar o comando de interação e a praça de Grünwald. [SeverActions](https://github.com/Severause/SeverActions).

## Validação

- Importação em uma cópia limpa do índice Git e execução no Godot 4.7.2.
- Regressões de combate e de percurso com comandos do jogador. O teste caminha da praça até o deque, recolhe a corda, retorna e entrega a missão. Também verifica fazenda, bosque, lutas e acesso e retorno em quatro seeds da cripta.
- Regressão de jornada renderizada para ver praça, lago, diário, conversa com Konrad e piso da cripta. Verificações incluem as durações do relógio, o retorno dos moradores, a distância segura para o reaparecimento dos bandidos, a transparência das copas, os três estados de Konrad e o save de jogador na cripta com Konrad aguardando fora.
