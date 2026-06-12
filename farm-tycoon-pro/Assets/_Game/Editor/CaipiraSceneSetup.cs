// Editor-only utility — reconstroi a cena Caipira do ZERO a partir da Sample Game.
// Volta pro basico: chao + player + cerca retangular + 4 pads coloridos no chao.
// Sem spawner/transformer/seller funcional nesta fase (so visual).
//
// Run via menu: Farm Tycoon Pro > Build Caipira Scene
//
// Filosofia:
//   - Mantem Player, Camera, EventSystem, UI, Managers da Sample Game (engine deps)
//   - Mata TODO o resto (decoracao, estacoes antigas, hexagons, etc)
//   - Adiciona: 1 plano verde como chao, cerca Kenney ao redor, 4 quadrados coloridos pads

using System.Collections.Generic;
using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace FarmTycoonPro.EditorTools
{
    public static class CaipiraSceneSetup
    {
        const string SAMPLE_SCENE_PATH = "Assets/ArcadeIdleEngine/Demo/_Scenes/Sample Game.unity";
        const string CAIPIRA_SCENE_PATH = "Assets/_Game/Scenes/Caipira.unity";

        // Modelos Kenney pra cerca
        const string FENCE_FBX = "Assets/ArcadeIdleEngine/Demo/ExternalAssets/kenney_survival-kit/Models/FBX format/fenceFortified.prefab";

        // Roots que DEVEM ser preservados (engine deps essenciais) — tudo o resto morre.
        // Sample Game usa "Character" como nome do Player root e "CM vcam" como Cinemachine virtual cam.
        // Tambem preserva "Monitor Canvas" (HUD), e qualquer root que termine com "Manager".
        static readonly string[] KEEP_PREFIXES = new[]
        {
            "Player",
            "Character",
            "Main Camera",
            "Cinemachine",
            "CM ",
            "Camera",
            "EventSystem",
            "Canvas",
            "Monitor Canvas",
            "UI",
            "Joystick",
            "Managers",
            "GameManager",
            "SaveManager",
            "WorkerManager",
            "InventoryManager",
            "InputManager",
            "Audio",
            "Directional Light",
            "Light",
            "Volume",
            "Global Volume",
            "GameBooter",
            "------- Managers",
            "------",
        };

        [MenuItem("Farm Tycoon Pro/Build Caipira Scene")]
        public static void BuildCaipiraScene()
        {
            Debug.Log("[CaipiraSceneSetup] === STEP 1: abrir Sample Game como base ===");
            var scene = EditorSceneManager.OpenScene(SAMPLE_SCENE_PATH, OpenSceneMode.Single);

            Debug.Log("[CaipiraSceneSetup] === STEP 2: matar tudo exceto engine ===");
            int killed = KillNonEssentialRoots(scene);
            Debug.Log("[CaipiraSceneSetup] Killed " + killed + " roots");

            Debug.Log("[CaipiraSceneSetup] === STEP 3: criar chao verde plano 30x30 ===");
            CreateGround();

            Debug.Log("[CaipiraSceneSetup] === STEP 4: criar cerca retangular 16x10 (Kenney fence) ===");
            CreateFence();

            Debug.Log("[CaipiraSceneSetup] === STEP 5: criar 4 pads coloridos no chao ===");
            CreatePads();

            Debug.Log("[CaipiraSceneSetup] === STEP 6: instanciar stations do template em cima dos pads ===");
            InstantiateStations();

            Debug.Log("[CaipiraSceneSetup] === STEP 7: garantir Character do template na cena ===");
            EnsureCharacter();

            Debug.Log("[CaipiraSceneSetup] === STEP 8: posicionar player no centro ===");
            CenterPlayer();

            Debug.Log("[CaipiraSceneSetup] === STEP 7: salvar Caipira.unity ===");
            var dir = Path.GetDirectoryName(CAIPIRA_SCENE_PATH);
            if (!Directory.Exists(dir)) Directory.CreateDirectory(dir);
            EditorSceneManager.MarkSceneDirty(scene);
            EditorSceneManager.SaveScene(scene, CAIPIRA_SCENE_PATH, true);
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log("[CaipiraSceneSetup] DONE -> " + CAIPIRA_SCENE_PATH);
        }

        static int KillNonEssentialRoots(Scene scene)
        {
            var roots = scene.GetRootGameObjects();
            var toKill = new List<GameObject>();
            foreach (var root in roots)
            {
                if (root == null) continue;
                bool keep = false;
                foreach (var prefix in KEEP_PREFIXES)
                {
                    if (root.name.StartsWith(prefix, System.StringComparison.OrdinalIgnoreCase))
                    {
                        keep = true;
                        break;
                    }
                }
                if (!keep) toKill.Add(root);
            }
            foreach (var go in toKill)
            {
                Debug.Log("[CaipiraSceneSetup]  killing root: " + go.name);
                Object.DestroyImmediate(go);
            }
            return toKill.Count;
        }

        static void CreateGround()
        {
            var ground = GameObject.CreatePrimitive(PrimitiveType.Plane);
            ground.name = "Ground";
            ground.transform.position = Vector3.zero;
            ground.transform.localScale = new Vector3(3f, 1f, 3f); // Plane default 10x10 → 30x30
            var mat = MakeMaterial("Mat_Ground_Grass", new Color(0.35f, 0.65f, 0.30f));
            ground.GetComponent<Renderer>().sharedMaterial = mat;
        }

        // FASE 1: campo pequeno 8x6. Plano: aumentar com progressao (Fase 2: 12x8, Fase 3: 16x10, Fase 4: 20x14)
        const float FIELD_W = 8f;
        const float FIELD_D = 6f;

        static void CreateFence()
        {
            // Retangulo FIELD_W x FIELD_D, centrado em (0,0,0). Cada peca de cerca = 2 units.
            var fencePrefab = AssetDatabase.LoadAssetAtPath<GameObject>(FENCE_FBX);
            var parent = new GameObject("Fence");

            float W = FIELD_W;
            float D = FIELD_D;
            const float STEP = 2f;

            // Front (z = +D/2) e Back (z = -D/2)
            for (float x = -W/2f; x <= W/2f - STEP*0.5f; x += STEP)
            {
                SpawnFence(parent, fencePrefab, new Vector3(x + STEP/2f, 0f,  D/2f), 0f);
                SpawnFence(parent, fencePrefab, new Vector3(x + STEP/2f, 0f, -D/2f), 0f);
            }
            // Left (x = -W/2) e Right (x = +W/2) — rotation 90 pra ficar alinhado
            for (float z = -D/2f; z <= D/2f - STEP*0.5f; z += STEP)
            {
                SpawnFence(parent, fencePrefab, new Vector3(-W/2f, 0f, z + STEP/2f), 90f);
                SpawnFence(parent, fencePrefab, new Vector3( W/2f, 0f, z + STEP/2f), 90f);
            }
        }

        static void SpawnFence(GameObject parent, GameObject fencePrefab, Vector3 pos, float yRot)
        {
            GameObject go;
            if (fencePrefab != null)
            {
                go = (GameObject)PrefabUtility.InstantiatePrefab(fencePrefab);
            }
            else
            {
                // Fallback: cubo marrom 2x1x0.2
                go = GameObject.CreatePrimitive(PrimitiveType.Cube);
                go.transform.localScale = new Vector3(2f, 1f, 0.2f);
                go.GetComponent<Renderer>().sharedMaterial = MakeMaterial("Mat_Fence", new Color(0.55f, 0.35f, 0.18f));
            }
            go.name = "FencePiece";
            go.transform.SetParent(parent.transform, false);
            go.transform.position = pos;
            go.transform.rotation = Quaternion.Euler(0f, yRot, 0f);
        }

        static void CreatePads()
        {
            // 4 pads visiveis, 1.2x1.2 units (menor pra caber em campo 8x6), achatado.
            // Layout em linha horizontal: x = -3, -1, +1, +3, z = +1.5 (parte de cima do campo)
            var pads = new (string name, float x, float z, Color color)[]
            {
                ("Pad_Galinheiro", -3f, 1.5f, new Color(0.95f, 0.85f, 0.35f)),  // amarelo claro
                ("Pad_Mesa",       -1f, 1.5f, new Color(0.85f, 0.30f, 0.25f)),  // vermelho
                ("Pad_Forno",       1f, 1.5f, new Color(0.95f, 0.55f, 0.20f)),  // laranja
                ("Pad_Banca",       3f, 1.5f, new Color(0.30f, 0.65f, 0.95f)),  // azul
            };
            var parent = new GameObject("Pads");
            foreach (var p in pads)
            {
                var cube = GameObject.CreatePrimitive(PrimitiveType.Cube);
                cube.name = p.name;
                cube.transform.SetParent(parent.transform, false);
                cube.transform.position = new Vector3(p.x, 0.02f, p.z); // 2cm acima do chao
                cube.transform.localScale = new Vector3(1.2f, 0.05f, 1.2f); // 1.2x1.2 chao, fininho
                var mat = MakeMaterial("Mat_" + p.name, p.color);
                cube.GetComponent<Renderer>().sharedMaterial = mat;
                // Remove collider (pad e so visual; collision real fica no game logic)
                var col = cube.GetComponent<Collider>();
                if (col != null) Object.DestroyImmediate(col);

                // Label flutuante 3D acima do pad
                AddLabel(cube.transform, p.name.Replace("Pad_", "").ToUpper(), p.color);
            }
        }

        static void AddLabel(Transform parent, string text, Color color)
        {
            var labelGO = new GameObject("Label_" + text);
            labelGO.transform.SetParent(parent, false);
            labelGO.transform.localPosition = new Vector3(0f, 30f, 0f); // localPosition em scale 0.05y = 1.5u no mundo
            labelGO.transform.localScale = Vector3.one * 20f;
            var mesh = labelGO.AddComponent<TextMesh>();
            mesh.text = text;
            mesh.fontSize = 30;
            mesh.characterSize = 0.1f;
            mesh.color = Color.white;
            mesh.anchor = TextAnchor.MiddleCenter;
            mesh.alignment = TextAlignment.Center;
            // Billboard pra cam — adiciona quando o jogo rodar via script proprio se quisermos
        }

        // Instancia prefabs do template (Spawner/Transformer/Seller) na posicao de cada pad colorido.
        // Cada prefab vem com triggers + componentes ja wireados, so precisa setar o Definition SO.
        // Visuais internos (Cube cinza + KenneyVisual marrom) sao desabilitados pra nao ofuscar os pads coloridos.
        static void InstantiateStations()
        {
            const string SPAWNER_PREFAB = "Assets/ArcadeIdleEngine/Demo/_Scenes/Assets/Spawners/Standard Spawner.prefab";
            const string TRANSFORMER_PREFAB = "Assets/ArcadeIdleEngine/Demo/_Scenes/Assets/Transformers/Standard Transformer.prefab";
            const string SELLER_PREFAB = "Assets/ArcadeIdleEngine/Demo/_Scenes/Assets/Sellers/Seller Floating Text.prefab";

            const string GALINHA_SPAWNER_DEF = "Assets/_Game/Spawners/Galinha Spawner Definition.asset";
            const string MESA_TRANSFORMER_DEF = "Assets/_Game/Transformers/Mesa Transformer Definition.asset";
            const string FORNO_TRANSFORMER_DEF = "Assets/_Game/Transformers/Forno Transformer Definition.asset";
            const string BANCA_DEF = "Assets/_Game/Sellers/Banca Definition.asset";

            var spawnerPrefab = AssetDatabase.LoadAssetAtPath<GameObject>(SPAWNER_PREFAB);
            var transformerPrefab = AssetDatabase.LoadAssetAtPath<GameObject>(TRANSFORMER_PREFAB);
            var sellerPrefab = AssetDatabase.LoadAssetAtPath<GameObject>(SELLER_PREFAB);

            var galinhaDef = AssetDatabase.LoadAssetAtPath<ScriptableObject>(GALINHA_SPAWNER_DEF);
            var mesaDef = AssetDatabase.LoadAssetAtPath<ScriptableObject>(MESA_TRANSFORMER_DEF);
            var fornoDef = AssetDatabase.LoadAssetAtPath<ScriptableObject>(FORNO_TRANSFORMER_DEF);
            var bancaDef = AssetDatabase.LoadAssetAtPath<ScriptableObject>(BANCA_DEF);

            if (spawnerPrefab == null || transformerPrefab == null || sellerPrefab == null
             || galinhaDef == null || mesaDef == null || fornoDef == null || bancaDef == null)
            {
                Debug.LogWarning("[CaipiraSceneSetup] Prefabs ou Definitions faltando — pulando stations:"
                    + " spawnerPrefab=" + (spawnerPrefab == null ? "NULL" : "ok")
                    + " transformerPrefab=" + (transformerPrefab == null ? "NULL" : "ok")
                    + " sellerPrefab=" + (sellerPrefab == null ? "NULL" : "ok")
                    + " galinhaDef=" + (galinhaDef == null ? "NULL" : "ok")
                    + " mesaDef=" + (mesaDef == null ? "NULL" : "ok")
                    + " fornoDef=" + (fornoDef == null ? "NULL" : "ok")
                    + " bancaDef=" + (bancaDef == null ? "NULL" : "ok"));
                return;
            }

            // ItemDefinitions que cada station coleta (Mesa coleta Galinha → produz Carne; Forno coleta Carne → produz Churrasco; etc)
            var galinhaItemDef = AssetDatabase.LoadAssetAtPath<ScriptableObject>("Assets/_Game/Items/Definitions/Galinha.asset");
            var carneItemDef = AssetDatabase.LoadAssetAtPath<ScriptableObject>("Assets/_Game/Items/Definitions/Carne.asset");
            var churrascoItemDef = AssetDatabase.LoadAssetAtPath<ScriptableObject>("Assets/_Game/Items/Definitions/Churrasco.asset");

            // Tenta multiplos nomes possiveis de componente (template usa Spawner ou ItemSourceSpawner dependendo da versao)
            // collectsItem: que ItemDefinition o InventoryCollectorTriggerArea da station precisa aceitar
            var stations = new[]
            {
                ("Pad_Galinheiro", spawnerPrefab,     galinhaDef, new[] {"Spawner", "ItemSourceSpawner"}, (ScriptableObject)null),
                ("Pad_Mesa",       transformerPrefab, mesaDef,    new[] {"Transformer"},                   galinhaItemDef),
                ("Pad_Forno",      transformerPrefab, fornoDef,   new[] {"Transformer"},                   carneItemDef),
                ("Pad_Banca",      sellerPrefab,      bancaDef,   new[] {"SellerFloatingText", "Seller"},  churrascoItemDef),
            };
            foreach (var (padName, prefab, def, compNames, collectsItem) in stations)
            {
                var pad = GameObject.Find(padName);
                if (pad == null) { Debug.LogWarning("[CaipiraSceneSetup] Pad nao encontrado: " + padName); continue; }

                var inst = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
                inst.name = padName.Replace("Pad_", "Station_");
                inst.transform.SetParent(pad.transform.parent, true);
                inst.transform.position = pad.transform.position + new Vector3(0f, 0.05f, 0f);
                inst.transform.rotation = Quaternion.identity;
                // Galinheiro precisa de area de spawn maior — escala 3x3 pra galinhas espalharem,
                // senao spawnam todas no mesmo ponto e fazem linha. Stations de processo mantem 1x1.
                if (padName == "Pad_Galinheiro")
                {
                    inst.transform.localScale = new Vector3(3f, 1f, 3f);
                }

                // Desabilita TODOS os tipos de Renderer (Mesh + Sprite + Canvas world-space UI)
                foreach (var r in inst.GetComponentsInChildren<Renderer>(true)) r.enabled = false;
                foreach (var cr in inst.GetComponentsInChildren<CanvasRenderer>(true)) cr.gameObject.SetActive(false);
                foreach (var canvas in inst.GetComponentsInChildren<Canvas>(true)) canvas.gameObject.SetActive(false);
                // Desabilita colliders SOLIDOS (nao-trigger) pra player passar por cima.
                // Triggers ficam ativos pra detectar player + acionar Spawner/Transformer/Seller.
                foreach (var col in inst.GetComponentsInChildren<Collider>(true))
                {
                    if (!col.isTrigger) col.enabled = false;
                }

                // Linka Definition tentando cada nome possivel
                bool linked = false;
                foreach (var compName in compNames)
                {
                    if (TrySetSerializedField(inst, "_definition", def, compName)) { linked = true; break; }
                }
                if (!linked) Debug.LogWarning("[CaipiraSceneSetup] " + padName + " — nao linkei def em nenhum de: " + string.Join("/", compNames));
                else Debug.Log("[CaipiraSceneSetup] " + padName + " -> " + inst.name + " com " + def.name);

                // Wire _itemsToCollect no InventoryCollectorTriggerArea (se aplicavel)
                if (collectsItem != null)
                {
                    WireItemsToCollect(inst, collectsItem, padName);
                }
            }
        }

        // Wire o _itemsToCollect array do InventoryCollectorTriggerArea com 1 entry: {ItemDefinition: collectsItem, Count: 1}
        // Sem isso, o array vem com elemento null e Inventory.Contains crasha em runtime quando player entra na zone.
        static void WireItemsToCollect(GameObject root, Object collectsItem, string padName)
        {
            var components = root.GetComponentsInChildren<Component>(true);
            foreach (var c in components)
            {
                if (c == null) continue;
                if (c.GetType().Name != "InventoryCollectorTriggerArea") continue;
                var so = new SerializedObject(c);
                var arr = so.FindProperty("_itemsToCollect");
                if (arr == null || !arr.isArray)
                {
                    Debug.LogWarning("[CaipiraSceneSetup] " + padName + " — _itemsToCollect nao encontrado em InventoryCollectorTriggerArea");
                    return;
                }
                arr.arraySize = 1;
                var elem = arr.GetArrayElementAtIndex(0);
                var defProp = elem.FindPropertyRelative("ItemDefinition");
                var countProp = elem.FindPropertyRelative("Count");
                if (defProp != null) defProp.objectReferenceValue = collectsItem;
                if (countProp != null) countProp.intValue = 1;
                so.ApplyModifiedPropertiesWithoutUndo();
                EditorUtility.SetDirty(c);
                Debug.Log("[CaipiraSceneSetup] " + padName + " — _itemsToCollect = [{" + collectsItem.name + ", 1}]");
                return;
            }
            Debug.LogWarning("[CaipiraSceneSetup] " + padName + " — InventoryCollectorTriggerArea nao encontrado");
        }

        static bool TrySetSerializedField(GameObject root, string fieldName, Object value, string componentTypeName)
        {
            var components = root.GetComponentsInChildren<Component>(true);
            foreach (var c in components)
            {
                if (c == null) continue;
                if (c.GetType().Name != componentTypeName) continue;
                var so = new SerializedObject(c);
                var prop = so.FindProperty(fieldName);
                if (prop != null)
                {
                    prop.objectReferenceValue = value;
                    so.ApplyModifiedPropertiesWithoutUndo();
                    EditorUtility.SetDirty(c);
                    return true;
                }
            }
            return false;
        }

        // Garante que o Character do template existe na cena. Sem ele,
        // InventoryManager nao roda e Transformers/Sellers nao reagem ao player.
        static void EnsureCharacter()
        {
            const string CHARACTER_PREFAB = "Assets/ArcadeIdleEngine/Demo/_Scenes/Assets/Actors/Character.prefab";
            // Procura Character ja na cena
            foreach (var r in SceneManager.GetActiveScene().GetRootGameObjects())
            {
                if (r.name.StartsWith("Character", System.StringComparison.OrdinalIgnoreCase))
                {
                    Debug.Log("[CaipiraSceneSetup] Character ja existe: " + r.name);
                    return;
                }
            }
            var prefab = AssetDatabase.LoadAssetAtPath<GameObject>(CHARACTER_PREFAB);
            if (prefab == null)
            {
                Debug.LogError("[CaipiraSceneSetup] Character.prefab nao encontrado em " + CHARACTER_PREFAB);
                return;
            }
            var charInst = (GameObject)PrefabUtility.InstantiatePrefab(prefab);
            charInst.name = "Character";
            charInst.transform.position = new Vector3(0f, 0f, 0f); // centro do mapa
            Debug.Log("[CaipiraSceneSetup] Character instanciado no centro");
        }

        static void CenterPlayer()
        {
            var roots = SceneManager.GetActiveScene().GetRootGameObjects();
            // Sample Game usa "Character" como root do Player. Aceitamos qualquer um dos dois.
            foreach (var r in roots)
            {
                if (r.name.StartsWith("Player", System.StringComparison.OrdinalIgnoreCase)
                 || r.name.StartsWith("Character", System.StringComparison.OrdinalIgnoreCase))
                {
                    r.transform.position = new Vector3(0f, 0f, -2f); // centro, atras dos pads
                    Debug.Log("[CaipiraSceneSetup] Player/Character centralizado em " + r.transform.position + " (root: " + r.name + ")");
                    return;
                }
            }
            Debug.LogWarning("[CaipiraSceneSetup] Player/Character root nao encontrado");
        }

        // Carrega material EXISTENTE do template (que sabidamente esta incluido no build iOS).
        // Cria material novo via Shader.Find causa shader stripping em release builds — ficava pink no iOS.
        // Template tem palette: Green Light/Dark, Red Dark, Orange Medium/Dark, Yellow Light, Blue Medium, Brown Light, etc.
        const string MAT_BASE = "Assets/ArcadeIdleEngine/Demo/Materials/";

        static Material LoadTemplateMaterial(string name)
        {
            var path = MAT_BASE + name + ".mat";
            var mat = AssetDatabase.LoadAssetAtPath<Material>(path);
            if (mat == null) Debug.LogError("[CaipiraSceneSetup] Material nao encontrado: " + path);
            return mat;
        }

        // Compat — old "MakeMaterial" wrapper que so retorna material existente do template baseado em hint de cor
        // Mantido por compat com chamadas existentes. Mapeia cor pra nome do material via lookup.
        static Material MakeMaterial(string name, Color color)
        {
            // Mapeia pelo NOME do pad direto pra evitar erro de heuristica de cor (azul/verde confundindo).
            string templateName;
            if (name.Contains("Galinheiro")) templateName = "Yellow Light";
            else if (name.Contains("Mesa"))      templateName = "Red Dark";
            else if (name.Contains("Forno"))     templateName = "Orange Medium";
            else if (name.Contains("Banca"))     templateName = "Blue Medium";
            else if (name.Contains("Ground"))    templateName = "Green Light";
            else if (name.Contains("Fence"))     templateName = "Brown Light";
            else templateName = "White Light";
            var mat = LoadTemplateMaterial(templateName);
            Debug.Log("[CaipiraSceneSetup] Material " + name + " -> '" + templateName + "'");
            return mat;
        }
    }
}
