# Performance Budgets

**O que este documento responde:** metas e como medir. Números só entram após profiling.

| Métrica | Meta | Medido | Como medir |
|---|---|---|---|
| FPS | 60 (fallback 30 estável) | — | Debug overlay, build Windows |
| RAM do processo | < ~700 MB (proposta D-003) | — | Profiler / Memory Profiler em build |
| GC alloc em gameplay | 0 B/frame fora de loading | — | Profiler, cena de stress |
| Frame CPU / GPU | a definir | — | Profiler |
| Draw calls | a definir | — | Frame Debugger |
| Entidades ativas (full sim) | a definir | — | Debug overlay |

## Perfil de referência
PC de 4 GB RAM + GPU integrada (modelo específico a definir). Presets: Very Low / Low / Medium / High. Very Low nunca remove informação de gameplay.

## Cenário de stress (criar no Slice B)
Área urbana + NPCs + companion + noite + luzes + UI + streaming + combate.
