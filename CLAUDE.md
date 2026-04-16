# CLAUDE.md

> **PRODUTO ARQUIVADO** — Games esta pausado. Nao faz parte do ecossistema Produtos/ do Axioma Studios atualmente. Repo proprio com git independente (branch develop). Moacir volta quando quiser.

> **⚠ ANTES DE TUDO: ler `~/SextaFeira/CLAUDE.md`** — tem as regras globais do ecossistema (REGRAS 0 a 25). Este arquivo aqui so tem o que e especifico deste produto.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Universe Axiom Games** is a multi-game platform for idle/tycoon browser games. The first game is **Cacador da Amazonia** — an idle tycoon set in the Amazon rainforest where players hunt animals, process resources, sell goods, and upgrade their camp.

## Tech Stack

- **Renderer:** PixiJS v8
- **Language:** TypeScript
- **Build:** Vite
- **Storage:** localforage (IndexedDB)
- **Big Numbers:** break_infinity.js
- **Target:** Web (HTML5), mobile-friendly

## Commands

```bash
npm install          # Install dependencies
npm run dev          # Dev server on localhost:3000
npm run build        # Production build to dist/
npm run preview      # Preview production build
```

## Architecture

```
universe-axiom-games/
├── shared/                    # Shared code across all games
│   ├── idle-core/             # Game loop, upgrade system
│   ├── save-system/           # SaveManager (localforage)
│   ├── ui/                    # Shared UI components (PixiJS)
│   ├── engine/                # Shared rendering helpers
│   └── utils/                 # NumberFormatter, helpers
├── games/
│   └── cacador-da-amazonia/
│       └── src/
│           ├── main.ts        # Entry point, app init
│           ├── GameState.ts   # Central state, save/load, game logic
│           ├── config/        # Data-driven configs
│           │   ├── phases.ts  # 10 phases with animals, bosses, drops
│           │   ├── weapons.ts # 10 weapons with stats and unlock costs
│           │   └── npcs.ts    # 6 NPCs + main character definitions
│           ├── scenes/        # PixiJS scenes (menu, gameplay, shop)
│           ├── entities/      # Player, NPCs, Animals sprite logic
│           ├── systems/       # Combat, economy, upgrade, idle systems
│           ├── ui/            # HUD, menus, dialogs
│           └── assets/        # Sprites, audio, tilesets, fonts
├── docs/
│   ├── GDD-cacador-da-amazonia.md   # Full Game Design Document
│   └── assets-catalogo.md           # Cataloged free asset sources
└── public/                    # Static files served by Vite
```

## Key Patterns

- **Data-driven design:** Game content (phases, weapons, NPCs, animals) is defined in `config/` files as typed arrays/objects. Add new content by extending these arrays.
- **Shared idle-core:** `GameLoop`, `UpgradeSystem`, `SaveManager` are generic and reusable across all games in the platform.
- **Auto-save:** SaveManager auto-saves every 30s + on window close. Uses IndexedDB via localforage.
- **Offline progress:** Calculated on load via `GameLoop.calculateOfflineProgress()`, applied at 50% efficiency, capped at 8 hours.
- **Path aliases:** `@shared/*` → `shared/*`, `@cacador/*` → `games/cacador-da-amazonia/src/*`

## Game Loop (Cacador da Amazonia)

Core loop: **Hunt → Collect drops → Process (fogueira/bancada/caldeirao) → Auto-sell → Upgrade → Repeat**

- `GameState.hunt()` — picks random animal from current phase, calculates combat, returns drops
- `GameState.processResources(dt)` — NPCs auto-convert raw → processed (carne→assada, couro→artesanato, veneno→pocoes)
- `GameState.autoSell(dt)` — auto-sells processed goods for money
- `GameState.unlockPhase(index)` — spend money to unlock next phase (requires previous boss defeated)

## Adding a New Game

1. Create `games/new-game-name/src/` with `main.ts` entry point
2. Import shared systems from `@shared/`
3. Update `vite.config.ts` with new alias if needed
4. Update `index.html` to point to new game's main.ts (or add routing)

## Language

Game content, variable names, and comments are in **Portuguese (Brazilian)**. Code structure (class names, method names) uses **English**.

## Status

- **Arquivado desde:** 2026-04-14
- **Repo:** ~/AxiomaStudio/Universe-Axiom/Games/ (git independente, branch develop)
- **Ultimo commit:** 29/mar/2026
- **Tasks:** Firestore (axiomstudiofinal), devTasks/ com productId == "games". Dashboard: https://axiomstudiofinal.web.app/admin-dev
