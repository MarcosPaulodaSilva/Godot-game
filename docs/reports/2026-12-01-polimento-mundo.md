# Polimento do mundo — 0.3.3

Revisão de Grünwald, Vadronia e dos interiores existentes em 01/12/2026. As [imagens conceituais](../design/world-polish/README.md) orientaram a composição. As imagens desta página são capturas reais da Godot.

## Vilarejo e sprites

![Grünwald no jogo](world-polish/village-overview.png)

- Carvalho, bétula, pinheiro, arbustos e ruína foram produzidos a partir de um mesmo atlas. As copas formam margens do bosque e a entrada da dungeon conserva o caminho nordeste.
- As casas conservam o desenho e a volumetria aprovados por Marcos. As portas ganharam altura dentro da fachada, sem alongar a construção inteira. O estudo de arquitetura gerado nesta revisão permaneceu como referência.
- A forja ganhou bigorna e lenha. A erveira tem vasos e lavanda junto à loja. Os objetos da estalagem, pomar e fazenda foram agrupados com seus locais de uso.
- O título continua sendo gerado pelas mesmas posições da cena. O atlas original de natureza fica fora da importação da Godot; somente os sprites reduzidos entram no jogo.

## Cercas e circulação

![Fazenda e corredor central](world-polish/farm.png)

A fazenda tem quatro trechos horizontais e quatro laterais unidos em um terreno, com abertura ao norte e ao sul do corredor central. Foram retiradas cercas soltas junto à erveira, ao pomar e às ruas da capital. Os testes físicos verificam os dois portões com o volume do jogador e bloqueios ao longo dos quatro lados. As copas ao sul foram reduzidas para manter os canteiros legíveis.

## Cidade e interiores

![Vadronia no jogo](world-polish/city-overview.png)

O pavimento foi refeito em uma superfície contínua de pedras menores, com avenida central, mercados delimitados, jardins ligados às moradias e pátio de carga em cascalho. O mercado oeste tem duas fileiras de três bancas; o leste diferencia provisões, ferramentas e tecidos. Caixas e carroças ficam junto às áreas comerciais. A fonte fica no lado leste do pátio real, com espaço em relação aos telhados.

![Capital à noite](world-polish/city-night.png)

As dez lanternas da capital agora seguem o relógio. Cada distrito compartilha uma textura de iluminação; as luzes externas desligam quando a intensidade chega perto de zero durante o dia. O material de recorte da vegetação também é compartilhado e conserva a transparência das copas quando cobrem o jogador.

![Salão real à noite](world-polish/palace-hall.png)

Salão e arquivo receberam pavimento mais discreto, molduras de piso e acabamento nos tapetes. Os interiores mantêm luz ambiente legível à noite. O layout de audiência, os membros dos Morigan, os documentos, as saídas e as rotinas permanecem integrados ao capítulo 2.

## Otimização medida

Godot 4.7.2, GL Compatibility, GPU RTX 2060 deste PC. A primeira preparação de navegação fazia 17.721 consultas de colisão em uma chamada. Agora realiza no máximo 512 por quadro e reutiliza o objeto de consulta. Durante a preparação inicial, um NPC com caminho bloqueado aguarda a grade; a conclusão ocorre em 35 quadros se há uma solicitação por quadro. A regra de trajetos e a colisão permanecem iguais.

O ensaio anterior mediu **28,277 ms** na primeira chamada bloqueada. Os ensaios posteriores ficaram próximos de **2 ms** nessa primeira chamada. Isso mede a retirada do trabalho concentrado de um quadro; o trabalho total é distribuído, e o número não representa um aumento de FPS. Os valores completos estão no [ensaio anterior](world-polish/baseline.log) e no [ensaio final](world-polish/polished-final.log). As estatísticas de física são amostras do monitor da Godot, não um perfil completo de GPU nem uma garantia de desempenho em computadores mais fracos.

Para repetir com uma pasta de capturas existente, a partir da raiz do projeto:

```powershell
& 'C:/Users/Marcos/Downloads/Godot_v4.7.2-stable_win64_console.exe' --path . --script res://tools/profile_world.gd -- C:/Users/Marcos/Documents/Codex/2026-11-30/chat-eu/outputs/Polimento-do-mundo
```

## Testes executados

| Verificação | Resultado | Evidência |
|---|---|---|
| Importação no editor | Sem erro de script ou recurso | Importação local Godot 4.7.2 |
| Combate, defesa, dano e equipamentos | Passou | [Combate](world-polish/combat.log) |
| Movimentação, inventário, cripta, recompensas e save/load | Passou | [Percurso jogável](world-polish/playable.log) |
| Jornada e conclusão do capítulo 1 | Passou | [Jornada](world-polish/journey.log) |
| Rotinas, entardecer, abrigo e ataque noturno | Passou, também com renderização | [Vila](world-polish/village-render.log) |
| Capital, serviços, audiência, entrega e retorno à vila | Passou, também com renderização | [Capital](world-polish/capital-render.log) |
| Cercas, portões, orçamento de navegação e iluminação | Passou | [Polimento](world-polish/world-polish.log) |
| Músicas por área, transições e save/load | Passou com áudio e renderização | [Áudio](world-polish/audio.log) |

Os percursos são automatizados dentro da Godot. O teste da cripta elimina encontros por script para isolar portas e progressão; o teste de combate cobre os contatos separadamente. Não foi feita uma campanha humana completa nem medição em GPU integrada. Não foram geradas distribuições Windows.

Para repetir uma suíte sem janela, a partir da raiz:

```powershell
& 'C:/Users/Marcos/Downloads/Godot_v4.7.2-stable_win64_console.exe' --headless --path . --script res://scripts/tests/world_polish_regression.gd
```

## Limites visuais desta revisão

As referências têm maior detalhe pictórico que o jogo. A implementação segue sua organização espacial e incorpora o atlas de natureza; conserva o kit de casas, o elenco e as animações já aprovados. Não há equivalência pixel a pixel entre conceito e captura. A cripta passou pelos testes de circulação e progressão; esta revisão não substituiu seus módulos por nova arte.

## Revisão da documentação

Self-review in the same session. Foram confrontados os caminhos, as versões, as contagens de bancas e lanternas, os limites de navegação e os resultados das suítes com os arquivos e logs da entrega. Os links locais novos foram verificados por ferramenta. A aparência permanece sujeita à avaliação visual de Marcos.
