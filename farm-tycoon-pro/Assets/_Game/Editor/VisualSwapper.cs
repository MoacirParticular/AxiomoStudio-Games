using UnityEditor;
using UnityEngine;
using System.IO;

namespace FarmTycoonPro.EditorTools
{
    /// <summary>
    /// Swaps the placeholder "Visuals/Cube" inside the 3 shared engine station prefabs
    /// (Standard Spawner, Standard Transformer, Seller Floating Text) for Kenney
    /// survival-kit 3D models. Visual-only: leaves logic, scripts, colliders, wiring intact.
    /// Idempotent: detects existing Kenney child by name and skips if already swapped.
    /// </summary>
    public static class VisualSwapper
    {
        const string SPAWNER_PREFAB = "Assets/ArcadeIdleEngine/Assets/Spawners/Standard Spawner.prefab";
        const string TRANSFORMER_PREFAB = "Assets/ArcadeIdleEngine/Assets/Transformers/Standard Transformer.prefab";
        const string SELLER_PREFAB = "Assets/ArcadeIdleEngine/Assets/Sellers/Seller Floating Text.prefab";

        const string KENNEY_FENCE = "Assets/ArcadeIdleEngine/Demo/ExternalAssets/kenney_survival-kit/Models/FBX format/fenceFortified.prefab";
        const string KENNEY_ANVIL = "Assets/ArcadeIdleEngine/Demo/ExternalAssets/kenney_survival-kit/Models/FBX format/workbenchAnvil.prefab";
        const string KENNEY_BOX   = "Assets/ArcadeIdleEngine/Demo/ExternalAssets/kenney_survival-kit/Models/FBX format/boxOpen.prefab";

        const string KENNEY_CHILD_NAME = "KenneyVisual";

        [MenuItem("Farm Tycoon Pro/Swap Station Visuals (Kenney)")]
        public static void SwapAll()
        {
            SwapStation(SPAWNER_PREFAB, KENNEY_FENCE, new Vector3(0f, 0f, 0f), 1.5f);
            SwapStation(TRANSFORMER_PREFAB, KENNEY_ANVIL, new Vector3(0f, 0f, 0f), 1.5f);
            SwapStation(SELLER_PREFAB, KENNEY_BOX, new Vector3(0f, 0f, 0f), 1.5f);
            AssetDatabase.SaveAssets();
            AssetDatabase.Refresh();
            Debug.Log("[VisualSwapper] Done.");
        }

        static void SwapStation(string stationPath, string kenneyPath, Vector3 localPos, float localScale)
        {
            if (!File.Exists(stationPath))
            {
                Debug.LogError("[VisualSwapper] Missing station prefab: " + stationPath);
                return;
            }
            if (!File.Exists(kenneyPath))
            {
                Debug.LogError("[VisualSwapper] Missing Kenney prefab: " + kenneyPath);
                return;
            }

            var kenneyAsset = AssetDatabase.LoadAssetAtPath<GameObject>(kenneyPath);
            if (kenneyAsset == null)
            {
                Debug.LogError("[VisualSwapper] Could not load Kenney asset: " + kenneyPath);
                return;
            }

            var contents = PrefabUtility.LoadPrefabContents(stationPath);
            try
            {
                var visualsT = contents.transform.Find("Visuals");
                if (visualsT == null)
                {
                    Debug.LogError("[VisualSwapper] No 'Visuals' child in: " + stationPath);
                    return;
                }

                // Idempotent: if already swapped, just ensure Cube is disabled
                var existingKenney = visualsT.Find(KENNEY_CHILD_NAME);
                var cubeT = visualsT.Find("Cube");

                if (existingKenney == null)
                {
                    var instance = (GameObject)PrefabUtility.InstantiatePrefab(kenneyAsset);
                    instance.name = KENNEY_CHILD_NAME;
                    instance.transform.SetParent(visualsT, false);
                    instance.transform.localPosition = localPos;
                    instance.transform.localRotation = Quaternion.identity;
                    instance.transform.localScale = new Vector3(localScale, localScale, localScale);
                    Debug.Log("[VisualSwapper] Added Kenney visual to: " + stationPath);
                }
                else
                {
                    Debug.Log("[VisualSwapper] Already has KenneyVisual in: " + stationPath);
                }

                // Disable Cube placeholder (keep collider/transform intact for logic, just hide mesh)
                if (cubeT != null)
                {
                    var mr = cubeT.GetComponent<MeshRenderer>();
                    if (mr != null && mr.enabled)
                    {
                        mr.enabled = false;
                        Debug.Log("[VisualSwapper] Disabled Cube MeshRenderer in: " + stationPath);
                    }
                }

                PrefabUtility.SaveAsPrefabAsset(contents, stationPath);
            }
            finally
            {
                PrefabUtility.UnloadPrefabContents(contents);
            }
        }
    }
}
