# Game Design Document: Cacador da Amazonia

## Visao Geral

**Nome:** Cacador da Amazonia
**Genero:** Idle Tycoon / Survival
**Plataforma:** Web (HTML5) — Mobile-friendly
**Perspectiva:** 2D Top-down isometrico
**Tema:** Sobrevivencia e comercio na floresta amazonica

**Premissa:** Voce e Cauã, um jovem ribeirinho que precisa sustentar sua comunidade. Cace animais selvagens, processe os recursos no acampamento e venda no mercado ribeirinho para expandir seu territorio e se tornar o maior comerciante da Amazonia.

---

## Core Game Loop

```
CACAR → COLETAR → PROCESSAR → VENDER → EVOLUIR → REPETIR
```

1. **Cacar** — O jogador envia Cauã (ou aliados) para combater animais na fase atual
2. **Coletar** — Animais derrotados dropam recursos (carne, couro, penas, dentes, veneno, escamas)
3. **Processar** — Recursos brutos sao processados nas estacoes do acampamento (fogueira, bancada, caldeirão)
4. **Vender** — Produtos processados sao vendidos no mercado (barco comerciante, feira, turistas)
5. **Evoluir** — Dinheiro e usado para melhorar armas, acampamento, desbloquear areas e aliados
6. **Repetir** — Novas fases com animais mais fortes e recursos mais valiosos

---

## PERSONAGENS

### Personagem Principal

#### Cauã — O Cacador
- **Idade:** 25 anos
- **Aparencia:** Pele morena, cabelo preto curto, corpo atletico. Usa bermuda cargo verde-escuro, colete de couro marrom por cima de camiseta bege, botas de borracha preta (tipicas da regiao), faca na cintura, chapeu de palha
- **Background:** Jovem ribeirinho criado pela avo nas margens do Rio Solimoes. Aprendeu a cacar e pescar desde criança. Quando sua comunidade comeca a passar necessidade, ele decide se aventurar floresta adentro para prover recursos e construir um comercio prospero
- **Personalidade:** Corajoso, determinado, respeitoso com a natureza
- **Arma inicial:** Facão de mato
- **Habilidade especial:** "Olho de Aguia" — detecta animais escondidos na vegetacao

### NPCs Aliados (desbloqueados por fase)

#### Iara — A Cozinheira (disponivel na Fase 1)
- **Idade:** 55 anos
- **Aparencia:** Mulher robusta, cabelo grisalho preso num coque, vestido florido, avental manchado de carvao, sempre com uma colher de pau na mao
- **Funcao:** Opera a fogueira. Assa e defuma carnes. Quanto mais evoluida, mais rapido e mais produtos processa
- **Background:** Avo de Cauã. Cozinheira lendaria da regiao, conhecida pelo tucunare assado
- **Frase:** "Menino, traz essa carne que eu transformo em ouro!"

#### Tiago — O Artesao (disponivel na Fase 3)
- **Idade:** 40 anos
- **Aparencia:** Homem magro e forte, sem camisa, calca de linho, varios colares no pescoco, maos calejadas, cabelo longo preso
- **Funcao:** Opera a bancada de artesanato. Transforma couro, penas, dentes e escamas em itens de valor (colares, bolsas, cintos, adornos)
- **Background:** Artesao indigena que se juntou a comunidade. Mestre em trabalhar com materiais da floresta
- **Frase:** "Cada peca conta uma historia da floresta"

#### Raoni — O Curandeiro (disponivel na Fase 5)
- **Idade:** 70 anos
- **Aparencia:** Idoso de pele muito escura, corpo pintado com jenipapo, cocar pequeno, cajado de madeira, bolsa de ervas pendurada
- **Funcao:** Opera o caldeirao. Transforma venenos, ervas e ingredientes exoticos em remedios, pocoes e repelentes de alto valor
- **Background:** Paje de uma tribo vizinha. Detentor de conhecimentos ancestrais sobre plantas medicinais
- **Frase:** "A floresta cura tudo, basta saber ouvir"

#### Marina — A Comerciante (disponivel na Fase 2)
- **Idade:** 30 anos
- **Aparencia:** Mulher bonita de pele clara queimada de sol, cabelo castanho cacheado, camiseta regata azul, short jeans, chinelo havaianas, oculos de sol na cabeca, caderno na mao
- **Funcao:** Gerencia o ponto de venda. Quanto mais evoluida, melhores precos consegue e atrai clientes especiais (turistas, colecionadores)
- **Background:** Biologa de Manaus que largou a carreira academica para empreender no turismo ecologico
- **Frase:** "Turista paga o triplo se voce souber contar a historia!"

#### Bento — O Pescador (disponivel na Fase 4)
- **Idade:** 60 anos
- **Aparencia:** Senhor baixo e atarracado, pele curtida de sol, bigode grosso, chapeu de palha furado, camisa aberta, calca arregacada, sempre descalco
- **Funcao:** Pesca automaticamente nos rios. Fornece peixes como recurso extra e isca para atrair animais
- **Background:** Pescador mais antigo da regiao. Conhece cada curva do rio
- **Frase:** "Esse rio tem mais segredo que agua"

#### Yara — A Rastreadora (disponivel na Fase 7)
- **Idade:** 22 anos
- **Aparencia:** Jovem indigena, atletica, pinturas faciais vermelhas, top de couro, saia curta de fibra, arco nas costas, descalca, cabelo longo e liso
- **Funcao:** Aliada de combate. Ajuda Cauã nas cacadas, aumentando velocidade e dano. Pode ser enviada em missoes solo
- **Background:** Guerreira da tribo de Raoni. Melhor rastreadora da floresta
- **Frase:** "Eu sinto o cheiro da onca a um rio de distancia"

---

## ANIMAIS POR FASE

### FASE 1 — Beira do Rio (Tutorial)
**Ambiente:** Margem do rio com igapos, vegetacao rasteira, aguas calmas
**Dificuldade:** Muito Facil
**Desbloqueio:** Inicio do jogo

| Animal | HP | Dano | Drop | Valor Base |
|--------|-----|------|------|------------|
| Piranha | 10 | 3 | Carne de peixe (2x) | $5 |
| Capivara | 25 | 5 | Carne (3x), Couro (1x) | $15 |
| Jacare-acu filhote | 40 | 8 | Carne (2x), Escamas (2x) | $25 |

**Boss:** Jacare-Acu Gigante
- HP: 150 | Dano: 20
- Drop: Carne (10x), Escamas (8x), Dente de jacare (3x)
- Mecanica: Ataca com rabada que causa dano em area

---

### FASE 2 — Igapo (Floresta Alagada)
**Ambiente:** Arvores parcialmente submersas, raizes aereas, agua escura, neblina
**Dificuldade:** Facil
**Desbloqueio:** Derrotar Boss da Fase 1 + $200

| Animal | HP | Dano | Drop | Valor Base |
|--------|-----|------|------|------------|
| Sapo-cururu | 15 | 5 | Veneno (1x) | $10 |
| Ariranha | 35 | 10 | Couro (2x), Carne (2x) | $25 |
| Sucuri jovem | 60 | 15 | Couro (3x), Carne (4x) | $40 |

**Boss:** Sucuri Gigante (Anaconda)
- HP: 300 | Dano: 35
- Drop: Couro premium (5x), Carne (15x), Escamas (10x)
- Mecanica: Enrola o jogador — precisa apertar rapido pra escapar

---

### FASE 3 — Floresta Densa
**Ambiente:** Copas fechadas, pouca luz, solo coberto de folhas, cipós, cogumelos
**Dificuldade:** Medio
**Desbloqueio:** Derrotar Boss da Fase 2 + $500

| Animal | HP | Dano | Drop | Valor Base |
|--------|-----|------|------|------------|
| Macaco-aranha | 30 | 12 | Carne (1x), Penas¹ (1x) | $20 |
| Aranha-caranguejeira | 45 | 18 | Veneno (3x), Seda (2x) | $35 |
| Jaguatirica | 80 | 22 | Couro (4x), Carne (3x), Pele pintada (1x) | $60 |

¹ _Coleta penas de aves que o macaco derruba_

**Boss:** Harpia (Gaviao-Real)
- HP: 500 | Dano: 45
- Drop: Penas raras (8x), Garras (4x), Carne (8x)
- Mecanica: Ataca do ar em mergulho — janela curta pra contra-atacar

---

### FASE 4 — Rio Profundo
**Ambiente:** Rio largo e caudaloso, corredeiras, pedras, margens ingremes
**Dificuldade:** Medio
**Desbloqueio:** Derrotar Boss da Fase 3 + $1.200

| Animal | HP | Dano | Drop | Valor Base |
|--------|-----|------|------|------------|
| Pirarucu | 70 | 15 | Carne nobre (5x), Escamas (4x) | $55 |
| Poraquê (enguia eletrica) | 50 | 30 | Orgao eletrico (2x), Carne (2x) | $45 |
| Boto-vermelho | 90 | 20 | Gordura (3x), Couro (3x) | $65 |

**Boss:** Cardume de Piranhas-Vermelhas (enxame)
- HP: 700 (total) | Dano: 50 (acumulado)
- Drop: Carne (20x), Dentes afiados (10x), Escamas (15x)
- Mecanica: Inimigo em enxame — atacar causa dano distribuido, precisa usar ataques em area

---

### FASE 5 — Pantano Sombrio
**Ambiente:** Aguas paradas, lodo, raizes retorcidas, mosquitos, atmosfera densa e escura
**Dificuldade:** Dificil
**Desbloqueio:** Derrotar Boss da Fase 4 + $3.000

| Animal | HP | Dano | Drop | Valor Base |
|--------|-----|------|------|------------|
| Surucucu (cobra) | 80 | 35 | Veneno potente (3x), Couro (2x) | $70 |
| Jacare-acu adulto | 120 | 28 | Couro resistente (4x), Dentes (3x), Carne (5x) | $90 |
| Onca-parda | 150 | 40 | Pele (2x), Carne (4x), Garras (2x) | $110 |

**Boss:** Cobra Grande (criatura lendaria)
- HP: 1.200 | Dano: 65
- Drop: Escamas encantadas (10x), Veneno lendario (5x), Couro mistico (3x)
- Mecanica: Mergulha no pantano e ataca de surpresa — precisa observar bolhas na agua

---

### FASE 6 — Serra da Floresta
**Ambiente:** Terreno elevado, cachoeiras, vegetacao de altitude, neblina nas montanhas, cavernas
**Dificuldade:** Dificil
**Desbloqueio:** Derrotar Boss da Fase 5 + $7.000

| Animal | HP | Dano | Drop | Valor Base |
|--------|-----|------|------|------------|
| Galo-da-serra | 40 | 15 | Penas brilhantes (5x) | $80 |
| Queixada (bando) | 100 | 35 | Carne (6x), Couro (3x), Dentes (2x) | $95 |
| Suçuarana | 180 | 45 | Pele premium (2x), Carne (5x), Garras (3x) | $130 |

**Boss:** Aguia-real da Serra
- HP: 1.800 | Dano: 80
- Drop: Penas douradas (8x), Garras de ouro (4x), Bico (2x)
- Mecanica: Cria correntes de vento que empurram o jogador — precisa se esconder atras de rochas

---

### FASE 7 — Cavernas Ancestrais
**Ambiente:** Cavernas profundas com pinturas rupestres, rios subterraneos, cristais, morcegos
**Dificuldade:** Muito Dificil
**Desbloqueio:** Derrotar Boss da Fase 6 + $15.000

| Animal | HP | Dano | Drop | Valor Base |
|--------|-----|------|------|------------|
| Morcego-vampiro (bando) | 60 | 25 | Presa (2x), Membrana (3x) | $75 |
| Tatu-canastra | 140 | 30 | Carapaca (3x), Carne (4x) | $120 |
| Jararacussu | 160 | 55 | Veneno raro (4x), Couro (3x), Presas (2x) | $150 |

**Boss:** Preguica-gigante (criatura ancestral — inspirada na megafauna)
- HP: 2.500 | Dano: 90
- Drop: Osso ancestral (6x), Pele grossa (5x), Garra fossilizada (3x)
- Mecanica: Muito lenta mas com defesa absurda — precisa atacar por tras

---

### FASE 8 — Coracao da Selva
**Ambiente:** Floresta virgem intocada, arvores gigantes, cipós grossos, sons intensos, biodiversidade extrema
**Dificuldade:** Muito Dificil
**Desbloqueio:** Derrotar Boss da Fase 7 + $30.000

| Animal | HP | Dano | Drop | Valor Base |
|--------|-----|------|------|------------|
| Tucandeira (formiga gigante - bando) | 100 | 40 | Mandibula (4x), Acido (2x) | $130 |
| Anta | 200 | 35 | Carne nobre (8x), Couro grosso (4x) | $170 |
| Onca-pintada jovem | 250 | 60 | Pele pintada (3x), Garras (3x), Carne (6x) | $220 |

**Boss:** Onca-Pintada Alfa
- HP: 4.000 | Dano: 120
- Drop: Pele lendaria (5x), Garras de obsidiana (4x), Colar de presas (2x), Espirito da onca (1x)
- Mecanica: Extremamente rapida. Se camufla na vegetacao e ataca de surpresa. Pode rugir e atordoar

---

### FASE 9 — Rio Negro Misterioso
**Ambiente:** Aguas completamente negras, floresta refletida na agua, bioluminescencia, noite eterna, neblina espessa
**Dificuldade:** Extremo
**Desbloqueio:** Derrotar Boss da Fase 8 + $60.000

| Animal | HP | Dano | Drop | Valor Base |
|--------|-----|------|------|------------|
| Candiru gigante | 120 | 50 | Espinho (3x), Orgao raro (2x) | $180 |
| Poraquê ancestral | 200 | 70 | Cristal eletrico (3x), Carne energizada (4x) | $250 |
| Jacare-negro | 300 | 65 | Escamas negras (5x), Couro blindado (3x), Dentes (4x) | $300 |

**Boss:** Boto Encantado (criatura mistica)
- HP: 6.000 | Dano: 140
- Drop: Perola do rio (8x), Essencia mistica (5x), Couro encantado (3x)
- Mecanica: Transforma-se em forma humana pra confundir. Cria ilusoes. Precisa identificar o real

---

### FASE 10 — Territorio do Mapinguari (Fase Final)
**Ambiente:** Regiao proibida da floresta. Arvores retorcidas, nevoeiro verde, ruinas antigas, energia mistica, sons sobrenaturais
**Dificuldade:** Lendario
**Desbloqueio:** Derrotar Boss da Fase 9 + $120.000

| Animal | HP | Dano | Drop | Valor Base |
|--------|-----|------|------|------------|
| Boiuna (cobra de fogo) | 350 | 80 | Escamas de fogo (5x), Essencia flamejante (3x) | $400 |
| Curupira (guardiao) | 400 | 90 | Cabelo de fogo (4x), Espirito da floresta (2x) | $500 |
| Matinta-Perera | 300 | 100 | Pena maldita (6x), Sombra condensada (3x) | $450 |

**Boss Final:** Mapinguari — O Guardiao da Amazonia
- HP: 12.000 | Dano: 200
- Drop: Coracao da Floresta (1x), Pele impenetravel (5x), Garra divina (3x), Olho do guardiao (1x)
- Mecanica: 3 fases de luta
  - **Fase 1 (100%-60% HP):** Ataques corpo a corpo devastadores, grito que causa dano em area
  - **Fase 2 (60%-30% HP):** Invoca animais da floresta pra ajudar, regenera HP com a natureza
  - **Fase 3 (30%-0% HP):** Fica furioso, velocidade dobra, ataques causam envenenamento. Precisa usar pocoes do Raoni

---

## SISTEMA DE ECONOMIA

### Recursos Brutos (obtidos na caca)
| Recurso | Fonte Principal | Uso |
|---------|----------------|-----|
| Carne | Todos os animais | Fogueira → carne assada/defumada |
| Couro | Mamiferos, repteis | Bancada → artesanato |
| Penas | Aves | Bancada → adornos |
| Escamas | Peixes, repteis | Bancada → acessorios |
| Dentes/Garras | Predadores | Bancada → colares, amuletos |
| Veneno | Cobras, aranhas, sapos | Caldeirao → pocoes |
| Seda | Aranhas | Bancada → tecidos |
| Ervas | Coleta automatica | Caldeirao → remedios |

### Produtos Processados
| Estacao | Produto | Valor Multiplicador |
|---------|---------|-------------------|
| Fogueira Lv1 | Carne assada | 2x valor da carne |
| Fogueira Lv2 | Carne defumada | 3x valor da carne |
| Fogueira Lv3 | Moqueca especial | 5x valor da carne |
| Bancada Lv1 | Artesanato simples | 3x valor do material |
| Bancada Lv2 | Artesanato decorado | 5x valor do material |
| Bancada Lv3 | Artesanato premium | 8x valor do material |
| Caldeirao Lv1 | Remedio basico | 4x valor dos ingredientes |
| Caldeirao Lv2 | Pocao curandeira | 7x valor dos ingredientes |
| Caldeirao Lv3 | Elixir ancestral | 12x valor dos ingredientes |

### Clientes (desbloqueados progressivamente)
| Cliente | Aparece na | Bonus |
|---------|-----------|-------|
| Ribeirinho | Fase 1+ | Compra tudo, preco normal |
| Barco comerciante | Fase 2+ | Compra em lote, +20% preco |
| Turista nacional | Fase 4+ | Paga +50% em artesanato |
| Turista estrangeiro | Fase 6+ | Paga +100% em artesanato |
| Colecionador | Fase 8+ | Paga +200% em itens raros |
| Cientista | Fase 5+ | Paga +150% em venenos e pocoes |

---

## SISTEMA DE UPGRADE

### Armas de Cauã
| Arma | Dano | Velocidade | Custo | Desbloqueio |
|------|------|-----------|-------|-------------|
| Facão de mato | 10 | Normal | Inicial | Fase 1 |
| Arco curto | 18 | Rapido | $300 | Fase 2 |
| Zarabatana | 15 + veneno | Rapido | $800 | Fase 3 |
| Lanca de madeira | 25 | Lento | $1.500 | Fase 4 |
| Arco longo reforçado | 35 | Normal | $5.000 | Fase 5 |
| Lanca de osso | 50 | Lento | $12.000 | Fase 6 |
| Arco ancestral | 70 | Rapido | $25.000 | Fase 7 |
| Borduna mistica | 90 | Normal | $45.000 | Fase 8 |
| Zarabatana do paje | 60 + veneno forte | Muito rapido | $80.000 | Fase 9 |
| Lanca do Mapinguari | 150 | Normal | Drop Boss Final | Fase 10 |

### Acampamento
| Nivel | Nome | Capacidade | Estacoes | Custo |
|-------|------|-----------|----------|-------|
| 1 | Acampamento basico | 1 fogueira | Fogueira | Inicial |
| 2 | Acampamento ampliado | +Bancada | Fogueira, Bancada | $400 |
| 3 | Vilarejo pequeno | +Caldeirao | Todas | $2.000 |
| 4 | Vilarejo | +Armazem | Todas + estoque | $8.000 |
| 5 | Vila ribeirinha | +Porto | Todas + comercio maritimo | $20.000 |
| 6 | Vila prospera | Tudo melhorado | Todas Lv2 | $50.000 |
| 7 | Comunidade | +Treinamento | Todas Lv2 + aliados mais fortes | $100.000 |
| 8 | Comunidade forte | Tudo max | Todas Lv3 | $200.000 |

### Transporte
| Veiculo | Funcao | Custo |
|---------|--------|-------|
| A pe | Acesso: Fase 1-3 | Inicial |
| Canoa | Acesso: fases aquaticas, +velocidade | $500 |
| Barco a remo | Acesso: rio profundo, +carga | $3.000 |
| Barco a motor | Acesso: todas areas aquaticas, rapido | $15.000 |
| Nenhum (trilha) | Desbloqueio serra e cavernas | $10.000 (equipamento escalada) |

---

## SISTEMA IDLE / AFK

- **Caca automatica:** Aliados cacam automaticamente na ultima fase desbloqueada (rendimento reduzido a 50%)
- **Processamento automatico:** NPCs processam recursos automaticamente quando ha estoque
- **Venda automatica:** Marina vende produtos automaticamente (preco 70% do manual)
- **Progresso offline:** Ao voltar ao jogo, o jogador recebe recursos acumulados (max 8 horas)
- **Boost de retorno:** Assistir ad opcional dobra os recursos offline

---

## INTERFACE (UI)

### Tela Principal
```
[Mapa da fase atual — area de caca]
   |
   v
[Botao CACAR] → animacao de combate → drops caem
   |
   v
[Acampamento — ver estacoes processando]
   |
   v
[Mercado — ver vendas acontecendo]
   |
   v
[HUD: $ dinheiro | recursos | nivel | fase]
```

### Menu Lateral
- Mapa (selecionar fase)
- Inventario (recursos e itens)
- Upgrades (armas, acampamento, aliados)
- Aliados (gerenciar NPCs)
- Loja (compras com moeda premium opcional)
- Conquistas

---

## AUDIO E ATMOSFERA

- **Trilha sonora:** Sons da floresta amazonica (rios, passaros, cigarras, chuva)
- **Efeitos:** Sons de combate, fogueira crepitando, marteladas na bancada, caldeirao borbulhando
- **Variacao por fase:** Cada fase tem ambientacao sonora propria
  - Beira do rio: agua corrente, sapos
  - Pantano: mosquitos, sons graves
  - Cavernas: eco, goteiras
  - Fase final: sons sobrenaturais, tambores

---

## MONETIZACAO (Opcional)

- **Ads opcionais:** Dobrar recompensas offline, acelerar producao
- **Moeda premium:** Comprar skins cosmeticas para personagens
- **Sem pay-to-win:** Tudo e alcancavel jogando normalmente
