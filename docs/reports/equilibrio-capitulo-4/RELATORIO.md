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
3. Trocar parte das coroas do capítulo por fama ou itens únicos das delegações (Migriard e Vitehria), já que o dinheiro não tem destino.
