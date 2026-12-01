# Polimento visual do elenco de Grünwald · 0.1.2

Integração do passe de arte do Claude enviado por Marcos, preparado sobre a versão 0.1.1 (`b663730`).

- Perfis mais estreitos e caudas de casacos e vestidos encurtadas. A aljava do Bran e a mochila do Lukas distinguem os dois moradores de costas e em perfil. Konrad, o Capitão e o Guardião ganharam ombreiras.
- O gerador `tools/art/draw_cast.py` acompanha os 21 PNGs com mudanças efetivas. Ao regenerar, os pixels coincidem com os do patch. A folha do protagonista conserva a grade de poses e as coordenadas de empunhadura. [Grade de quadros na Godot](https://docs.godotengine.org/en/4.7/tutorials/2d/2d_sprite_animation.html)
- O passe redesenha os quadros existentes. O trabalho de transições de animação e o polimento de cenário descritos no pedido para o Claude ficam para outra etapa.

## Validação

Importação limpa em Godot 4.7.2, três suítes de regressão e inspeção do elenco e do protagonista em movimento no jogo renderizado.
