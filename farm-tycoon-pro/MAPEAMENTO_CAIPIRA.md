# Mapeamento Caipira Empire → Arcade Idle Engine (HyperCasual)

Doc tecnico mapeando cada feature que queriamos no Caipira Empire pro que o template ja entrega
ou pra trabalho novo que precisa ser feito.

**Premissa:** trabalhar em 3D dentro de `farm-tycoon-pro/`, usar arte low-poly do template como ponto de partida (sem comprar pack adicional ainda).

---

## ✅ FEATURES QUE O TEMPLATE JA ENTREGA (zero codigo novo, so configurar)

### Loop economico basico

| Caipira queria | Template entrega via |
|---|---|
| Animal spawna no mapa | `Spawner` + `SpawnerDefinition` (ScriptableObject) |
| Player coleta automaticamente | `Player` prefab + `InventoryManager` + `InventoryCollectorTriggerArea` |
| Stack de items na cabeca | `Inventory` (visivel ou invisivel) |
| Mesa (animal → carne) | `Transformer` + `TransformerRuleset` + `TransformerDefinition` |
| Forno (carne → churrasco) | Segundo `Transformer` em cadeia |
| Banca (vender) | `SellerFloatingText` ou `SellerFloatingImage` |
| Item generico (com sprite/preco) | `Item` + `ItemDefinition` |
| Helper / Açougueiro / Assador / Garçom / Gerente (5 NPCs) | `Worker` + `WorkerManager` + `WorkerAssigner` (5 papeis = 5 configs) |

### Economia e save

| Feature | Template entrega |
|---|---|
| Moeda (R$) | `IntVariable` + `IntVariableMonitor` + `ResourceTargetImage` |
| BigNumber pra idle (1k, 1M, 1B) | `Symbol` + `SymbolicFloat` + `SymbolicFloatVariable` |
| Save/Load completo | `SaveManager` + `Saveable` + `AutomaticSaveLoad` |
| Save migrations | `SaveUpgrader` |
| UI moeda/score/timers | `IntVariableMonitor` + `TimerMonitor` + `MonitorEntrySpriteText` |

### Progressao e geracao de level

| Feature | Template entrega |
|---|---|
| Multiplos niveis (Dia 1, Dia 2...) | `LevelGenerator` + `LevelGeneratorDefinition` |
| Boss no fim do nivel | `Group` com Boss flag |
| Teleporte entre niveis | `Portal` |
| Reset / Game Over | `SceneRestart` |
| Pool de spawn (otimizacao) | `ObjectPool` + `ItemPool` + `TextPool` |

### Combat (DESCOBERTA!)

**Template TEM 5 prefabs de enemies prontos:**
- `Enemy Orc Variant.prefab`
- `Enemy Bee Variant.prefab`
- `Enemy Skull Variant.prefab`
- `Enemy Crab Variant.prefab`
- `Enemy Base.prefab` (base de todos)

Script `EnemyAI.cs` em `Scripts/Experimental/` (marcado experimental mas existe).

**Reskin direto:**
- Orc → Jacaré
- Skull → Cobra
- Crab → Onça
- Bee → ??? (poderiamos descartar, sao 3 inimigos no Caipira)

### Gathering (player COLETA com ferramentas, ex: machado → arvore)

| Feature | Template entrega |
|---|---|
| Ferramenta (machado, foice, picareta) | `GatheringTool` + `GatheringToolType` + `GatheringToolDefinition` |
| Fonte gatherable (arvore, minerio) | `GatherableSource` + `GatherableDefinition` |
| Logica de coleta | `Gatherer` |
| Comprar/upgradar ferramenta | `GatheringToolSeller` |
| Animacao de coleta | `HumanoidAnimationManager` + Animator transitions |

### Animacoes e feedback

| Feature | Template entrega |
|---|---|
| Tween/pulse em coleta/venda | `TweenFeedback` (DOTween) |
| Resource flying anim ($ subindo) | `FloatingTextResourceAnimator` + `FloatingImageResourceAnimator` |
| Punch/shake em hit | `PunchScaleFeedback` + `ShakeScaleFeedback` |

---

## ❌ FEATURES QUE FALTAM (preciso escrever em 3D)

### Cofre (Vault)
**Caipira tinha:** grana excedente vai pro Cofre. Player encosta → saca $100/tick.
**Template:** NAO tem equivalent.
**Trabalho:** ~2-3h. Criar `VaultBehaviour.cs` 3D + UI. Suction effect que captura money que sobra no Player.

### Torres automaticas
**Caipira tinha:** Pad TORRE $300, compra → spawna torre no canto que atira em inimigos.
**Template:** NAO tem.
**Trabalho:** ~4-6h. Criar `TowerBehaviour.cs` (range detection, projectile fire rate, dano). Reaproveitar prefab pool.

### Assaltantes (RobberNpc)
**Caipira tinha:** assaltante invade fazenda, ataca guarda, rouba Cofre. Reset por roubo.
**Template:** parcial — pode-se usar `EnemyAI` reskinizado pra "Robber" + adicionar comportamento "ir pro cofre".
**Trabalho:** ~3-4h (reaproveita EnemyAI existente).

### Waves crescentes (ondas timer-based)
**Caipira tinha:** WaveSpawner com `WaveConfigSO[]` (duration, enemyHp, enemyDamage, customerCount).
**Template:** parcial — `LevelGenerator` faz progressao mas e por trigger (Portal). Pra timer-based puro precisa custom.
**Trabalho:** ~3-4h. Criar `WaveSpawnerBehaviour.cs` que usa `EnemyAI` + `Spawner` em ondas timer.

### Vida da cerca (HP do mapa)
**Caipira tinha:** Lives.cs com HP 200, inimigo damage 3. Game over quando HP 0.
**Template:** NAO tem.
**Trabalho:** ~1-2h. Criar `FenceLives.cs` + UI Slider monitorado.

### Customer queue (clientes em fila com paciencia)
**Caipira tinha:** clientes vem em ondas, ficam na fila, saem insatisfeitos depois de timeout (dano HP).
**Template:** NAO tem direto. Pode-se usar `Worker` reverso (Worker que vai do mundo pra Banca → pega item → sai).
**Trabalho:** ~4-5h. Criar `CustomerQueueBehaviour.cs` + paciencia/timeout.

---

## 📊 RESUMO QUANTITATIVO

| Categoria | Status | Trabalho |
|---|---|---|
| Loop economico (spawn/process/sell) | ✅ Pronto | 0h (so configurar) |
| Workers/Helpers | ✅ Pronto | 0h (configurar 5 papeis) |
| Save/Load | ✅ Pronto | 0h |
| UI/HUD | ✅ Pronto | configurar texturas |
| Combat (enemies) | ✅ Pronto (reskin) | ~2h (reskin 3 inimigos) |
| Cofre | ❌ Falta | ~2-3h |
| Torres | ❌ Falta | ~4-6h |
| Assaltantes | ⚠️ Parcial | ~3-4h |
| Waves timer | ⚠️ Parcial | ~3-4h |
| HP Cerca | ❌ Falta | ~1-2h |
| Customer queue | ❌ Falta | ~4-5h |
| **TOTAL trabalho novo** | | **~20-30h** |

Vs. portar Caipira 2D→3D from scratch: **~100-150h**.

---

## 🚦 ORDEM DE EXECUCAO PROPOSTA

### Fase 1 — Loop minimo jogavel (1-2 dias)
1. Estudar Sample Game scene + Demo prefabs (entender padrao do template)
2. Criar **1 Resource customizado** (ex: `Galinha`)
3. Criar **1 Spawner** (galinha aparece no mapa)
4. Criar **1 Transformer Mesa** (galinha → carne)
5. Criar **1 Transformer Forno** (carne → churrasco)
6. Criar **1 Seller Banca** (churrasco → $)
7. Player anda + coleta + processa + vende. **Build iOS Sim** + screenshot.

### Fase 2 — 5 Workers especialistas (1 dia)
8. Configurar 5 paths: Açougueiro (animal→Mesa), Assador (Mesa out→Forno), Garçom (Forno out→Banca), Gerente (banca→cofre/upgrade), Guarda (patrulha)
9. Comprar workers via `GatheringToolSeller` ou equivalent

### Fase 3 — Combat (1-2 dias)
10. Reskin Enemy Orc → Jacaré, Skull → Cobra, Crab → Onça (trocar materials + nomes)
11. Configurar EnemyAI pra atacar cerca (escrever `FenceLives.cs` + linking)
12. Wave timer (`WaveSpawnerBehaviour.cs`)

### Fase 4 — Heist (1-2 dias)
13. Cofre 3D + suction money (`VaultBehaviour.cs`)
14. Reskin EnemyAI → Robber com behaviour de ir pro Cofre
15. Reset por roubo (`SceneRestart` ja existe, so linkar)

### Fase 5 — Defesa (1 dia)
16. Torres compraveis nos 4 cantos (`TowerBehaviour.cs` + UI buy button)
17. Linkar com workers Guarda (auto-mira)

### Fase 6 — Polish (1-2 dias)
18. Customer Queue (`CustomerQueueBehaviour.cs`)
19. Tutorial UI (template nao tem)
20. i18n pt-BR/en (strings em ScriptableObjects)

### Fase 7 — Lancamento (semanas)
21. Reskin visual (manter farm OU pack açougue $30-50)
22. Ads/IAP integration (AdMob + App Store Connect SKUs)
23. App Store metadata + submissao

**Total realista MVP jogavel:** ~2 semanas trabalho focado.
**Total ate App Store:** ~3-4 semanas + 1-2 semanas Apple review.

---

## ⚠️ RISCOS / DECISOES PENDENTES

1. **Render pipeline**: Mobile_RPAsset.asset HDR ja desligado pra iOS sim. URP funcional.
2. **NullRef em iOS**: features de ads/IAP no Sample Game geram NullRef nao-fatal. Vou stripar quando for hora de ads serios.
3. **Tema visual**: arte low-poly do template (cenoura/dock/peixes) NAO casa com "açougue caipira brasileiro". Decisao: aceitar o low-poly farm ate fase 7 OU comprar pack açougue ja na fase 1 (US$30-50). User pediu pra adiar compra.
4. **Booting scene**: pulamos no build pra evitar crash. Pra producao precisa fix do LoadingScreenTween + GameBooter referenciar Sample Game corretamente.

---

## 📝 Proximos passos imediatos (se aprovado)

1. Eu abro o Sample Game no Editor headless e exploro a hierarchy/prefabs pra entender o padrao
2. Implemento Fase 1 (loop minimo galinha→carne→churrasco→venda)
3. Build iOS + screenshot pra validar
4. So depois passo pra Fase 2
