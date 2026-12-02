# Passe visual: casas com função e castelo maior

> Registro de uma etapa substituída. As casas atuais seguem a [restauração aprovada](2026-12-01-restauracao-casas.md) e o [polimento do mundo](2026-12-01-polimento-mundo.md). O aplicador desta etapa foi removido na organização; para editar a arte atual, use o [fluxo vigente](../workflow/README.md).

Data: 2026-12-01 · Base: `main` (d7d9250)

## O que mudou

- **Sete construções distintas** (`world/cottage|forge|inn|guild|hall|store|farm.png`). Antes eram a mesma casa com o telhado em outra cor, e a fachada tinha janelas duplicadas empilhadas. Agora a fachada é desenhada inteira, com uma só janela e a porta:
  - chalé: floreira, hera e lenha;
  - forja: pedra escura, chaminé alta, forno aceso na lateral e bigorna;
  - estalagem: vigas de madeira, placa com caneca e lampião;
  - Guilda: pedra clara, estandarte azul e degraus;
  - Salão: relógio no frontão, colunas, bandeirolas e degraus;
  - loja: toldo listrado, caixas, frutas e placa;
  - fazenda: paredes de tábuas, claraboia de feno, fardos e forcado.
- **Mesma tela e mesma porta:** todas continuam com 64×91 px, porta centrada em x=33 e soleira em y=83. Layout, colisões e pontos de interação não se movem.
- **Castelo maior na capital:** arte nova de 240×93 px (torres, muralhas, torre de menagem e portão com grade) desenhada na mesma escala dos prédios (2×), exibida com 480 px de largura em vez de 332. O castelo cobre a praça pavimentada do palácio.
- **Ajustes de layout na capital** (`capital_district.gd`): o Salão, a Guilda e a loja do canto nordeste foram afastados para não cobrir o castelo novo. As duas floreiras e os dois lampiões que ficariam escondidos atrás da muralha foram para a frente dela. A colisão do castelo acompanha a nova largura.

## Aplicação histórica

A entrega usava um aplicador pontual, preservado no histórico Git anterior à organização. Ele não faz parte do fluxo atual. Não reaplique essa etapa sobre as casas restauradas.

## Validação

Validado: desenho e inspeção visual das sete casas e do castelo em PNG ampliado; o script de ajuste foi testado em arquivo de exemplo.
**Não validado (sem Godot aqui):** como o castelo e as casas ficam no mapa renderizado, colisão do castelo e do portão, alcance do ponto "Portão dos Morigan", sobreposição com a muralha de cima, câmera, noite e as três suítes de regressão. Confira especialmente o topo do castelo na capital: a imagem chega perto do limite superior do mapa.

## Ainda pendente

Cenário de Grünwald além das casas (trilhas, árvores, cercas), interior da cripta e o resto do visual da capital.

## Integração no repositório

Os oito sprites foram integrados em PNG indexado sem perda, com todos os pixels RGBA verificados contra o patch original. Os nove pontos de substituição nos três arquivos existentes foram conferidos na base e aplicados. O gerador de construções e o script de integração também foram incluídos. A regeneração do título e a execução das suítes de regressão no Godot permanecem pendentes; a instalação local do jogo não foi acessada.
