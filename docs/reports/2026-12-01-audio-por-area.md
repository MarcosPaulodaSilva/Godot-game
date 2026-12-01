# Músicas por área · 0.3.2

| Local | Faixa original |
| --- | --- |
| Menu inicial | Beyond the Castle Threshold |
| Grünwald | Sunlight on the Thatch |
| Capital Vadronia | Morning at the Citadel Gates |
| Salão e Sala dos Relatórios | Legacy in the Stone Walls |
| Exploração da cripta | Crowns in the Cold Mist |
| Sala do Guardião durante o combate | Iron Weeps for Stone |

Cidade e castelo foram convertidos dos arquivos originais do acervo para Ogg Vorbis. O processamento usa loudness de -20 LUFS, teto de -2 dBTP e entrada gradual de 0,35 s. As quatro faixas anteriormente integradas receberam ganho de reprodução de 0,40 para reduzir a diferença de volume. Os controles de música e efeitos do menu continuam sendo aplicados pelo barramento.

Ao mudar de região, a música desce por 0,25 s e a nova faixa sobe por 0,45 s. Pedir novamente a região atual mantém o ponto da música. Trocas rápidas cancelam a transição anterior e usam o destino mais recente. As transições continuam funcionando com o menu pausado. O fechamento encerra o tween e libera o áudio.

A cripta seleciona a faixa pela sala atual e pelo estado do Guardião. Reentrar na sala do chefe retoma a música de combate. Depois da vitória, volta a exploração. Sair da cripta retoma a vila. Salvar e carregar a capital restaura a música do local.

A regressão de áudio roda no Godot renderizado e confere os arquivos em reprodução, loop, posição preservada, sequência entre áreas, trocas rápidas, pausa e derrota do Guardião. O teste de capital cobre save/load do castelo. A validação automatizada confere reprodução e roteamento. A avaliação subjetiva de mixagem fica para o playtest com os controles de volume do jogador.

Os nomes e os destinos vêm do manifesto preservado no projeto. A transição usa o volume linear do reprodutor da Godot. [Manifesto original](../references/previous-godot/assets/music/manifest.json) · [AudioStreamPlayer](https://docs.godotengine.org/en/stable/classes/class_audiostreamplayer.html)
