# Equilíbrio do Capítulo 4 — 0.10.53

A partida simulada (`npm --prefix motor run playtest -- <perfil> <semente>`) passou a jogar o Capítulo 4 depois do fim do 3: convocação, hóspedes, tratado com a promessa "comprovado", escolta protegendo a delegação com a emboscada lutada de verdade, nova expedição à cripta até o Guardião, Fragmento no relicário, hipóteses no Arquivo, Kian, Conselho e a conversa final com Nicasia. Rodada de 06/12/2026, quatro perfis com três sementes, com compras. Sem partida manual.

| Perfil | Semente | Nível | PV máx. | Coroas | PV perdidos na emboscada | Pior luta com o Guardião | Tônicos no cap. 4 | Minutos simulados |
|---|---|---|---|---|---|---|---|---|
| ruim | 1 | 11 → 14 | 198 → 228 | 157 → 338 | 5 | 104 | 2 | 2,0 |
| ruim | 2 | 11 → 14 | 198 → 228 | 156 → 338 | 12 | 91 | 2 | 2,0 |
| ruim | 3 | 11 → 14 | 198 → 228 | 158 → 344 | 27 | 80 | 0 | 2,0 |
| iniciante | 1 | 11 → 14 | 198 → 228 | 156 → 347 | 12 | 36 | 0 | 1,8 |
| iniciante | 2 | 11 → 14 | 201 → 231 | 151 → 340 | 5 | 49 | 0 | 1,8 |
| iniciante | 3 | 11 → 14 | 201 → 231 | 151 → 333 | 24 | 76 | 1 | 1,8 |
| médio | 1 | 11 → 14 | 198 → 228 | 159 → 343 | 26 | 64 | 1 | 2,0 |
| médio | 2 | 11 → 14 | 201 → 231 | 151 → 344 | 0 | 30 | 0 | 1,8 |
| médio | 3 | 11 → 14 | 201 → 231 | 151 → 344 | 5 | 36 | 0 | 1,9 |
| hábil | 1 | 11 → 14 | 201 → 231 | 151 → 344 | 0 | 26 | 0 | 1,9 |
| hábil | 2 | 11 → 14 | 201 → 231 | 151 → 339 | 13 | 38 | 0 | 2,0 |
| hábil | 3 | 11 → 14 | 201 → 231 | 151 → 350 | 5 | 18 | 0 | 1,8 |

Todas as 12 partidas terminaram o capítulo, e nenhuma caiu durante ele.

## Achados

- **A emboscada não ameaça.** Os três atacantes da entrada oeste tiram de 0 a 27 PV de um herói com cerca de 200, no nível 11 ou 12. Eles têm a força da estrada do Capítulo 1.
- **O Guardião da segunda expedição é a única luta do capítulo.** Ele tira de 18 a 104 PV. O perfil ruim ainda usa tônicos; os outros passam sem beber.
- **Sobram coroas de novo.** O capítulo paga cerca de 190 coroas, e o jogador chega ao fim com 330 a 350, mesmo depois da forja de Brunna (0.10.52).
- **Três níveis em um capítulo curto.** Do 11 ao 14 em cerca de dois minutos simulados de caminhada e conversa.
- **Recanto a oeste de Grünwald.** Depois da emboscada, o herói pode parar num recanto ao sul da entrada oeste (perto de −468, 180) que a busca de rota com folga de 0,75 não liga ao resto do mapa, embora o movimento real saia dele. Afeta só quem usa a busca de rota (o jogador simulado e quem segue o herói), não o jogador. A partida simulada tenta de novo com raio 6.

## Sugestões, por prioridade

1. Escalar a emboscada com o nível do herói, ou trocar os três atacantes por uma patrulha das Casas rivais com veterano e arqueira mais fortes.
2. Dar à segunda expedição o despertar máximo da cripta, para o Guardião do Capítulo 4 ser a luta de clímax que o capítulo promete.
3. Trocar parte das coroas do capítulo por fama ou itens únicos das delegações (Migriard e Vitehria), já que o dinheiro não tem destino. Revista abaixo: o destino existe, nas obras de Grünwald.

## Ajuste da 0.10.54

As duas primeiras sugestões entraram. Os três atacantes da emboscada ganham 8% de vida e dano por nível do herói, até +80% (no nível 11, o veterano tem 117 PV e bate 41). Enquanto o Fragmento não chega ao relicário, a cripta fica no despertar máximo (+48%), e o Guardião dessa expedição é a luta de clímax do capítulo. A sugestão 3 (coroas) fica em aberto.

| Perfil | Semente | PV perdidos na emboscada | Pior luta com o Guardião | Tônicos no cap. 4 |
|---|---|---|---|---|
| ruim | 1 | 8 | 186 | 6 |
| ruim | 2 | 31 | 218 | 7 |
| ruim | 3 | 77 | 69 | 3 |
| iniciante | 1 | 20 | 37 | 0 |
| iniciante | 2 | 45 | 104 | 5 |
| iniciante | 3 | 47 | 78 | 2 |
| médio | 1 | 33 | 91 | 3 |
| médio | 2 | 7 | 57 | 0 |
| médio | 3 | 9 | 82 | 4 |
| hábil | 1 | 0 | 65 | 0 |
| hábil | 2 | 45 | 62 | 1 |
| hábil | 3 | 9 | 84 | 0 |

As 12 partidas terminam o capítulo sem cair nele. O Guardião passou de 18–104 para 37–218 PV, e o perfil ruim bebe de 3 a 7 tônicos. A emboscada passou de 0–27 para 0–77 PV. O herói ainda termina com 345 a 367 coroas.

## Coroas no fim: revisão de 06/12/2026

A sugestão 3 partia de que o dinheiro não tem destino. Tem: as três obras de Grünwald (Paliçada com Konrad, Posto de Elsbeth e Armazém com Otto) aceitam 12 coroas por contribuição, e terminar as três pede cerca de 21 contribuições, ou 250 coroas. O jogador simulado nunca contribui com obras, por isso termina com 345 a 367. A recompensa do capítulo não muda; o que falta é o jogo lembrar das obras quando a bolsa enche, o que fica como ideia de interface.

Na mesma revisão, a partida simulada deixou de contar duas vezes uma luta que começa durante a aproximação (o Guardião aparecia duas vezes em algumas sementes, com a segunda entrada somando a primeira). As tabelas acima usam o pior registro de cada partida, que já era o total da luta.

## Capítulo 5 (0.10.55)

A partida simulada passou a jogar também o Capítulo 5, escolhendo acompanhar Henry e o relato "os dois". Nas 12 partidas (quatro perfis, três sementes), todas terminam o capítulo em cerca de um dia de jogo, do nível 14 ao 15, com 80 coroas a mais (425 a 447 no fim). Henry é o herdeiro em todas, porque o caminho simulado empurra o saldo para ele. As peles de lobo vieram de uma caçada na estrada no mesmo dia. O capítulo não tem luta difícil; é de conversa e decisão. Sem partida manual.

## A estrada acompanha o herói (0.10.56)

Antes, os lobos, bandidos, a arqueira e o veterano da estrada de Grünwald, que voltam a cada amanhecer, e as sombras da noite tinham sempre a força do Capítulo 1. Do Capítulo 2 em diante, um herói de nível 8 a 15 atravessava a estrada sem precisar se esquivar. Agora, a partir do nível 4, esses inimigos ganham 5% de vida e dano por nível, até +50% (`roadMight` em `motor/game/night-watch.js`), e o abate rende a mesma proporção a mais de experiência e coroas. Os níveis 1 a 3 ficam como estavam, e a emboscada e a cripta seguem com as regras próprias.

| Nível do herói | 1–3 | 5 | 7 | 9 | 11 | 13+ |
|---|---|---|---|---|---|---|
| Vida e dano da estrada | 100% | 110% | 120% | 130% | 140% | 150% |

Na partida simulada (quatro perfis, três sementes), as 12 partidas terminam o Capítulo 5; o jogador simulado quase não cruza a estrada cheia depois do Capítulo 1, então o efeito aparece nas partidas reais e no teste da campanha a pé: um herói de nível 13 que atravessa a estrada sem lutar e sem tônicos agora cai, o que não acontecia antes. Sem partida manual.

Na 0.10.57, Konrad passou a acompanhar a mesma regra: o golpe dele na ronda cresce com o nível do herói (`konradBlow` em `motor/game/night-watch.js`, 8 vezes `roadMight`). Na 0.10.56, uma sombra de nível 13 pedia seis golpes de Konrad em vez de quatro, e duas sombras juntas derrubavam o capitão (60 PV) antes de ele vencer a primeira. Agora ele derruba a sombra com os mesmos quatro golpes de antes em qualquer nível.
