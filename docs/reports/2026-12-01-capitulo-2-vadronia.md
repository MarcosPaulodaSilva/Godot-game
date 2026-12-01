# Capítulo 2 · A estrada entre dois mundos

## Jornada

Com o convite do Capítulo 1, siga pelo marco da Estrada Real, a leste da praça de Grünwald. Cada viagem leva três horas no relógio do jogo. Na capital, Signe registra o convite na Guilda. A padeira Mathilde anota a farinha que deixou de chegar e Rikard reúne os relatos dos condutores. Leve os dois registros ao portão norte. À noite, a Estalagem da Ponte permite esperar a abertura.

Beatrice pede uma medida para a primeira remessa. Henry defende reunir as cargas e abrir o registro das entregas. Julian propõe proteger os condutores. O protagonista pode escolher uma dessas propostas ou combinar as duas. Kian mostra seu desenho da travessia. Nicasia conserva em separado as hipóteses sobre as ruínas e entrega o despacho e o selo de hóspede. Mostre o selo a Rikard para liberar a carroça e leve a via de Grünwald a Brunna. O capítulo termina na praça quando o jogador confere a remessa. A banca das carroças passa a funcionar com preços e produtos definidos pela escolha da audiência.

## Planta de Vadronia

| Região | Distribuição e atividade |
| --- | --- |
| Portão sul | Entrada da Estrada Real, ronda e caminho sinalizado para a avenida |
| Oeste | Feira de alimentos, alojamentos, estalagem e a sede da Guilda em uma rua lateral |
| Leste | Oficinas e tônicos junto à rua de comércio, tecidos e pátio de cargas mais ao sul |
| Norte | Subida em degraus, fonte lateral, residências da corte, ronda e Castelo Morigan dominando o vale |
| Castelo | Salão com estrado, brasões, memorial e bancos. Sala dos Relatórios com estantes, mesas, documentos e a conversa com Nicasia e Kian |

A capital tem treze NPCs com destinos próprios, quatro lojas operantes e doze barracas. As rotinas incluem trabalho, circulação, pontos de encontro e abrigo. Os dois guardas têm seus próprios percursos. A família ocupa espaços diferentes entre o salão e o arquivo. O mapa e o caderno identificam os lugares e os objetivos ativos.

As fachadas da capital usam as mesmas casas, estalagem, forja e sede da Guilda de Grünwald, em escala maior. Elas formam fileiras com intervalos para as vielas e pátios de serviço. Os vãos das portas têm 61–82 pixels na capital e ao menos 60 pixels em Grünwald, acima dos 56 pixels da pose mais alta do protagonista. As imagens ficam ancoradas na soleira. Os contornos físicos dos prédios da vila conservam suas posições.

## Referências

- A capital no vale, a posição dos bairros, o brasão de coroa, montanha e estrela e as personalidades dos Morigan vêm da bíblia. A Estrada Real, o salão e a Sala dos Relatórios vêm do protótipo. [Bíblia de história](../references/previous-godot/docs/lore/biblia-historia-mundo-lore-projeto-r.txt) · [Protótipo do Castelo Morigan](../references/previous-godot/project-state/project-state-v0.15.1.md) · [Pranchas locais do castelo](../references/CHARACTER_VISUAL_INDEX.md#castelo-morigan)
- A separação entre o mercado de comida, as oficinas e o pátio de cargas usa a organização de Kuttenberg por feira e ofício como precedente. [Warhorse Studios, Kuttenberg](https://www.deepsilver.com/games/kingdom-come-deliverance-ii/news/kuttenberg-a-medieval-metropolis)
- Exult documenta rotinas diárias por personagem. Flare mostra como reunir comércio, serviços e missões num núcleo que o jogador aprende a atravessar. [Exult Studio](https://exult.info/studio.html) · [Flare, desenho do mundo](https://github.com/flareteam/flare-game/wiki/World-Layout)
- A sequência entre portão, salão e dependências de serviço foi comparada com as descrições de Goodrich e Bolingbroke. [English Heritage, Goodrich](https://www.english-heritage.org.uk/medievalhousehold) · [English Heritage, Bolingbroke](https://production.english-heritage.org.uk/visit/places/bolingbroke-castle/history/)

## Verificação

A regressão da capital usa a conclusão do Capítulo 1 como estado inicial e percorre a audiência, a liberação da carroça e a entrega usando as interações do jogo. Também verifica rotas físicas a partir do portão, rotinas, compras, portão fechado de noite e save/load dentro do castelo.
