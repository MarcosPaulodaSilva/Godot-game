# Composição de Grünwald e Vadronia

Referências criadas em 01/12/2026 para organizar o mundo existente. As imagens abaixo são conceitos, com maior detalhe pictórico que a arte do jogo. As [capturas reais e os testes](../../reports/2026-12-01-polimento-mundo.md) mostram a implementação.

## Grünwald

![Conceito de composição de Grünwald](grunwald-concept.jpg)

O poço organiza a praça. A Guilda fica ao norte; forja e estalagem ficam a oeste; a erveira atende a leste. A trilha nordeste conduz à ruína. O ancoradouro fica ao noroeste e a fazenda, com quatro canteiros, ao sudeste. O acampamento dos bandidos permanece fora dos terrenos da vila.

As cercas pertencem à fazenda, com um corredor central e duas passagens. A vegetação fecha as bordas do bosque e abre espaço nos acessos. As copas menores ao sul preservam a leitura da plantação.

## Vadronia

![Conceito de composição de Vadronia](vadronia-concept.jpg)

O portão sul, a avenida e a escadaria conduzem ao castelo. O mercado oeste reúne seis bancas em duas fileiras. O mercado leste diferencia alimentos, ferramentas e tecidos; as carroças e os volumes ficam junto ao pátio de cargas. Jardins contornam as moradias e a fonte ocupa o lado leste do pátio real, livre das fachadas.

## Continuidade da arte

O jogo conserva a volumetria das casas aprovadas por Marcos; as portas foram ampliadas dentro da fachada. Os personagens conservam suas identidades e animações. O atlas novo fornece carvalho, bétula, pinheiro, arbustos, ruína e fonte. A divisão em células e a redução para a grade do jogo são reproduzíveis em `tools/art/import_world_atlas.py`; o original fica em `assets/vadronia/sources/nature-atlas.png`.

Os [prompts](prompts.md) preservam a intenção e distinguem o estudo de arquitetura dos sprites integrados. O conceito não corresponde a uma captura nem a uma promessa de equivalência pixel a pixel.

## Precedentes consultados

- [Flare — World Layout](https://github.com/flareteam/flare-game/wiki/World-Layout). A cidade inicial concentra serviços e missões, enquanto a entrada da dungeon ocupa outra área. Aplicado à praça e à trilha para a ruína de Grünwald.
- [Flare — Map Files](https://github.com/flareteam/flare-engine/wiki/Map-Files). Separação explícita entre camadas visuais, colisão e entidades. Aplicada à revisão das cercas e ao pavimento estático; sem importar código ou assets.
- [Godot — 2D lights and shadows](https://docs.godotengine.org/en/4.6/tutorials/2d/2d_lights_and_shadows.html). Custo de luzes por pixels afetados e possibilidade de desativação. Aplicado às lanternas externas, que desligam de dia.
- [Godot — GPU optimization](https://docs.godotengine.org/en/latest/tutorials/performance/gpu_optimization.html). Reuso de materiais e texturas. Aplicado ao material de recorte da vegetação e à textura compartilhada das lanternas.

Também foram consultados os READMEs atuais de [Projeto-R](https://github.com/MarcosPaulodaSilva/Projeto-R) e [snapshot Unity](https://github.com/MarcosPaulodaSilva/Projeto-R-2026-10-06_00-13-56), além da bíblia e do índice visual preservados em `docs/references/`. Não foram acrescentados reinos, personagens ou explicações aos mistérios da história.
