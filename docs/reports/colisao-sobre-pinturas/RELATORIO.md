# Colisão traçada sobre as pinturas — 0.10.14

Grünwald e Vadronia continuam com as pinturas aprovadas. Nenhum pixel das imagens foi alterado. A colisão passou a ser uma máscara do tamanho de cada pintura, traçada sobre a própria arte. [Como a máscara é feita](../../arte/novos-mapas/colisao/README.md).

## O que mudou

- **Contorno.** Telhados, paredes, copas, troncos, cercas, muros baixos, água, canteiros, mesas, barris, toras, bigorna, rebolo, poço, barracas, fogueira e entulho da ruína bloqueiam pelo contorno que ocupam na tela. Na 0.10.3, as árvores verdes só bloqueavam o tronco, e mesas, muros baixos e parte das cercas deixavam o corpo passar.
- **Passagens pintadas.** Ponte, tabuado do ancoradouro, faixa de areia, viela entre a estalagem e a forja, corredores da lavoura, entrada do quintal da fazenda, acampamento e portal são transitáveis com a largura do corpo. Onde a pintura é mais estreita que o corpo, a colisão alarga o corredor.
- **Áreas fechadas.** Chão sem ligação com o resto do mapa vira sólido. Isso inclui frestas sob copas, o pátio da estalagem, o quintal interno da fazenda, os corredores entre as bancas do mercado e os pátios internos dos quarteirões de Vadronia.
- **Vadronia.** Sólidos grandes perdem 4 px de borda porque a pintura está em escala 0,61. A rua leste, as duas passagens do pátio de cargas e a praça da esquina do mercado foram abertas com a largura do corpo. O campo fora da muralha ficou fechado.
- **Pontos do jogo.** Baú da jornada, reserva da estalagem, espera da manhã, ferramentas da forja, ervas da horta, registro de cargas, sacos de farinha e o baú da capital foram para o chão livre, à frente dos objetos desenhados. Os objetos desenhados por cima da pintura também bloqueiam. As paradas de Otto, Brunna, Henning, Elsbeth, Gerda, Eliza, Mathilde e Signe e os três bandidos do acampamento foram reposicionados. A reunião sob chuva fica na estrada, diante do muro da estalagem. A segunda sombra noturna chega pela Estrada Real, e não mais pela estrada sul, que agora é o caminho de casa dos moradores da fazenda.
- **Integração.** A versão inclui as revisões do Codex publicadas durante o trabalho: arco iluminado do portal, Pedra Marcada destacada e armas nas mãos. A pedra bloqueia pelo próprio contorno e o vão livre do arco segue o mesmo contorno do desenho do portal.
- **Saves.** A edição dos mapas passou para 2. Ao carregar um save da 0.10.3, o jogador e os inimigos que estiverem em áreas agora fechadas voltam a uma chegada segura. Inventário, missões e confrontos são mantidos.

## Antes e depois na câmera de jogo

Cada imagem mostra, lado a lado, a malha da 0.10.3 e a malha nova sobre a mesma cena, na câmera de 960 × 540. O círculo verde é o corpo do protagonista.

| Grünwald | |
|---|---|
| ![Praça](village-praca.jpg) | ![Estalagem](village-estalagem.jpg) |
| ![Viela e margem](village-viela-margem.jpg) | ![Ancoradouro e ponte](village-ancoradouro-ponte.jpg) |
| ![Forja](village-forja.jpg) | ![Lavoura](village-lavoura.jpg) |
| ![Fazenda](village-fazenda.jpg) | ![Acampamento](village-acampamento.jpg) |
| ![Ruína](village-ruina.jpg) | |

| Vadronia | |
|---|---|
| ![Portão](city-portao.jpg) | ![Guilda](city-guilda.jpg) |
| ![Mercado](city-mercado.jpg) | ![Pátio de cargas](city-cargas.jpg) |
| ![Escadaria](city-escadaria.jpg) | |

Mapas inteiros com a malha: [Grünwald](../../arte/novos-mapas/colisao/village-malha.jpg) · [Vadronia](../../arte/novos-mapas/colisao/city-malha.jpg). Vermelho é contorno traçado, azul é área fechada e ciano marca pontos de interação, rotinas e inimigos.

## Testes

**Automatizados, no Node.js**

- `npm --prefix motor test`: 95 testes passaram. Os testes cobrem a campanha percorrida a pé, os dois desfechos, rotinas, rotas de todos os compromissos, pontos de diálogo, chegadas de viagem e inimigos em chão livre. Um teste novo carrega um save da 0.10.3 com o jogador dentro do pátio fechado e um bandido sobre a barraca.
- `npm --prefix motor run art:walk`: 87 pontos em 17 trajetos e 16 obstáculos pressionados, sem falha. A varredura fez 122 mil tentativas de movimento e 13 mil testes na velocidade do dash. Nenhum deles invadiu um sólido, e nenhuma diagonal livre parou o corpo.
- `npm --prefix motor run bench`: 80 mil consultas de colisão em 19,6 ms. As 96 rotas em Grünwald levaram 22,4 ms, e dois minutos de simulação, 38,2 ms.

**Rodada no navegador, conduzida por script**

O motor real rodou no Chrome, na tela de 960 × 540, com entrada pelo teclado (W, A, S, D, Shift, Espaço e E enviados à janela) e saves só na memória da página. Não foi uma partida jogada à mão por uma pessoa. A rodada percorreu os trechos abaixo e conferiu, a cada quadro, que o corpo nunca estivesse dentro de um sólido. Nenhuma invasão foi registrada.

- Portão e muro do pátio da estalagem, empurrados com corrida e dash: o corpo para no muro.
- Viela até a margem e conversa com a pedra marcada.
- Ancoradouro, com a ponta e a lateral empurradas contra a água.
- Faixa de areia, travessia, tabuleiro da ponte e os dois guarda-corpos.
- Poço, bigorna e toras da forja.
- Conversa com Konrad.
- Porteira norte e corredores da lavoura, com os canteiros e o trigo empurrados.
- Faixa sul, entrada e cerca do quintal da fazenda.
- Centro do acampamento, com fogueira e barraca empurradas.
- Trilha da ruína e portal: abre a pergunta da viagem à cripta.
- Saída oeste sem convite, que mostra o aviso, e com convite, que leva a Vadronia.
- Em Vadronia: avenida, pátio da Guilda e conversa com Signe.
- Praça da esquina do mercado e bancas empurradas.
- Rua leste, pátio de cargas, armazém e conversa com Rikard.
- Escadaria até o portão do castelo, com o aviso de acesso.
- Muralha ao lado do portão sul.
- Rotinas às 8h, 13h, 18h36 e 21h nas duas cidades, no Laboratório. Nenhum morador apareceu dentro de sólido. Às 21h todos estavam em casa, e Konrad fazia a ronda.
- Salvamento e carga da jornada num motor novo: a posição foi mantida, em chão livre.

Capturas da rodada: [portão da estalagem](rodada/v02-portao-estalagem.jpg) · [pedra marcada](rodada/v04-margem-pedra.jpg) · [ponte](rodada/v07-ponte.jpg) · [forja](rodada/v09-forja.jpg) · [lavoura](rodada/v12-lavoura.jpg) · [quintal](rodada/v13-quintal.jpg) · [acampamento](rodada/v14-acampamento.jpg) · [portal](rodada/v16-portal.jpg) · [Guilda](rodada/c02-guilda.jpg) · [mercado](rodada/c03-mercado.jpg) · [cargas](rodada/c04-cargas.jpg) · [castelo](rodada/c06-castelo.jpg).

A rodada encontrou três problemas, corrigidos antes do commit. Um degrau da casa da esquina do mercado prendia o corpo. A cabeceira oeste da ponte não ligava a trilha ao tabuleiro. O portão fechado do pátio da estalagem deixava o corpo entrar até a mesa.

## Pendências

- O pátio da estalagem continua fechado porque a pintura mostra o portão fechado com a mesa logo atrás. Para abri-lo, a pintura precisa de um portão aberto ou de outra posição para a mesa.
- Os corredores entre as bancas do mercado e os pátios internos dos quarteirões de Vadronia têm 12 a 15 px na escala do jogo. Abri-los exige alargar muito a colisão sobre a arte.
- Uma partida jogada à mão por uma pessoa ainda deve confirmar a sensação ao contornar quinas.
