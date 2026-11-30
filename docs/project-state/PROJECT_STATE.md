# PROJECT_STATE — Projeto R / Godot

**Versão:** 0.0.1 — Esqueleto inicial
**Data:** 2026-11-29
**Engine:** Godot 4.7.2, 2D, GL Compatibility

## FEITO

- Repositório criado e clonado
- Estrutura de diretórios definida
- `project.godot` configurado para 2D (1920×1080, pixel art, canvas_items stretch)
- Cena principal `main.tscn` criada
- `AGENTS.md` com filosofia de desenvolvimento
- `.gitignore` configurado

## ATUAL

Projeto vazio. Pronto para abrir no editor Godot e começar o vertical slice.

## PRÓXIMO

1. Abrir no editor Godot para gerar `.godot/` e validar configuração
2. Player: cena, sprite placeholder, movimento 8-dir, colisão
3. Tilemap: chão e paredes básicas para teste de colisão
4. Câmera: follow suave com look-ahead

## BUGS CONHECIDOS

Nenhum (projeto vazio).

## DECISÕES IMPORTANTES

- Engine: Godot 4.7.2 (decisão do usuário)
- Perspectiva: 2D top-down (herança do projeto Unity)
- Renderer: GL Compatibility (performance em hardware modesto)
- Resolução: 1920×1080 com stretch canvas_items
- Filtro de textura: Nearest (pixel art)
