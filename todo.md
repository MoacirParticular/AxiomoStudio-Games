# TODO — Cacador da Amazonia

## Fases implementadas

- [x] Fase 1 — Fluxo fisico visivel (hunt → deposit → cook → sell → collect)
- [x] Fase 2 — Madeira como recurso de expansao (zonas, arvores cortaveis)
- [x] Fase 3 — Construcao com trabalhadores (3 edificios)
- [x] Fase 4+5 — Trabalhadores permanentes com vida util (cacador/cozinheiro/carregador)
- [x] Fase 6 — Sistema de upgrades (7 upgrades, 4 categorias)
- [x] Fase 7 — Expansao da base (3 camp levels, 4 novos edificios)
- [x] Fase 8 — Restaurante (mesas, garcom, refeicoes)

## Bugs a corrigir

- [x] Double money no balcao — sellCarne() somava dinheiro + moeda no chao (CORRIGIDO)
- [ ] Worker lifespan congela offline — timer nao decrementa enquanto jogo fechado
- [ ] Construcao em andamento perdida no reload — recursos gastos sem completar edificio
- [ ] Worker cacador capacity hardcoded em 3 — upgrade carga_cacador nao afeta worker
- [ ] Carne cozinhando perdida no reload — fogueiras mid-cook nao sao salvas
- [ ] Itens carregados pelo hunter perdidos no reload — hunterCarne/hunterMadeira nao salvos

## Features futuras

- [ ] Sistema de login (nao obrigatorio para jogar, necessario para ranking)
- [ ] Sistema de ranking online (requer login)
- [ ] Balanceamento geral de economia
- [ ] Soft launch
