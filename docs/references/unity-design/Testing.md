# Testing

**O que este documento responde:** o que testar, onde, e quando uma feature está DONE.

## Camadas
- **EditMode (lógica determinística):** Save atômico, migrações, validação de dados, resolvers (morte/loot), geração lógica de dungeon.
- **Integração:** save↔world, morte, inventário, relações, progressão.
- **Stress/Performance:** dungeon com muitas seeds; death resolver com muitos inventários; cena de stress.

## Rodar
Test Runner → EditMode → Run All.

## Definition of Done
1. Funciona. 2. Integra com sistemas relevantes. 3. Salva/carrega se aplicável. 4. Suporta teclado/mouse e gamepad. 5. Trata estados inválidos. 6. Tem debug. 7. Tem testes. 8. Respeita budget. 9. Contrato público documentado. 10. Não duplica sistema.

## Testes existentes
`Assets/_Project/Tests/EditMode/`: StableIdTests, AttackDefinitionTests, SaveTests, Direction8Tests, PixelViewportConfigTests.
