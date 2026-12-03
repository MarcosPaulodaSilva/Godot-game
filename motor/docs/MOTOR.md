# Motor próprio do Projeto R

JavaScript puro (ES modules + Canvas 2D), sem dependências. Roda em qualquer navegador moderno.

- Rodar: `iniciar.bat` (Windows) ou `./iniciar.sh`, depois http://localhost:8000. É preciso servidor local porque os módulos e os JSON não carregam abrindo o arquivo direto.
- Testar sem navegador: `node tests/smoke.mjs` (precisa do Node.js).
- Controles: WASD/setas, F1 mostra colisões e FPS.
- Camadas: `engine/` não conhece o jogo; `game/` usa a engine e guarda as regras e os dados (`game/data/*.json`).
- Próximos passos e convenções: veja `docs/PROMPT_CHATGPT.md`.
