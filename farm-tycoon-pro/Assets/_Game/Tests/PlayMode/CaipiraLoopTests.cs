// Teste PlayMode end-to-end do loop Caipira: galinha spawna -> player coleta ->
// Mesa (galinha->carne) -> Forno (carne->churrasco) -> Banca (vende, Coin sobe).
//
// Acessa os tipos da engine via reflection (Assembly-CSharp nao tem asmdef,
// entao um test assembly nao pode referenciar direto).
//
// Cada milestone loga [AUTOTEST] pra facilitar diagnostico no log batchmode.

using System;
using System.Collections;
using System.IO;
using System.Linq;
using System.Reflection;
using NUnit.Framework;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.TestTools;
using Object = UnityEngine.Object;

public class CaipiraLoopTests
{
    const string GALINHA_DEF = "Assets/_Game/Items/Definitions/Galinha.asset";
    const string CARNE_DEF = "Assets/_Game/Items/Definitions/Carne.asset";
    const string CHURRASCO_DEF = "Assets/_Game/Items/Definitions/Churrasco.asset";
    const string BANCA_DEF = "Assets/_Game/Sellers/Banca Definition.asset";

    Type _inventoryType;
    Type _itemDefType;
    MethodInfo _containsMethod;
    Object _galinhaDef, _carneDef, _churrascoDef;
    object _coinVariable;
    PropertyInfo _runtimeValueProp;

    static Type EngineType(string fullName)
    {
        return Type.GetType(fullName + ", Assembly-CSharp");
    }

    static void Log(string msg)
    {
        Debug.Log("[AUTOTEST] " + msg);
    }

    [OneTimeSetUp]
    public void MoveSaveAside()
    {
        // Save antigo pode restaurar estado de runs anteriores — afasta sem deletar.
        string save = Path.Combine(Application.persistentDataPath, "gamedata.json");
        if (File.Exists(save))
        {
            string bak = save + ".autotest-bak-" + DateTime.Now.ToString("yyyyMMdd-HHmmss");
            File.Move(save, bak);
            Log("save existente movido pra " + bak);
        }
    }

    [UnityTest, Timeout(300000)]
    public IEnumerator LoopCompleto_GalinhaAteVenda()
    {
        // ---------- Tipos e assets ----------
        _inventoryType = EngineType("ArcadeBridge.ArcadeIdleEngine.Storage.Inventory");
        _itemDefType = EngineType("ArcadeBridge.ArcadeIdleEngine.Items.ItemDefinition");
        Assert.NotNull(_inventoryType, "Tipo Inventory nao encontrado em Assembly-CSharp");
        Assert.NotNull(_itemDefType, "Tipo ItemDefinition nao encontrado em Assembly-CSharp");
        _containsMethod = _inventoryType.GetMethod("Contains", BindingFlags.Public | BindingFlags.Instance);
        Assert.NotNull(_containsMethod, "Inventory.Contains nao encontrado");

#if UNITY_EDITOR
        _galinhaDef = UnityEditor.AssetDatabase.LoadAssetAtPath(GALINHA_DEF, _itemDefType);
        _carneDef = UnityEditor.AssetDatabase.LoadAssetAtPath(CARNE_DEF, _itemDefType);
        _churrascoDef = UnityEditor.AssetDatabase.LoadAssetAtPath(CHURRASCO_DEF, _itemDefType);
        var bancaDef = UnityEditor.AssetDatabase.LoadAssetAtPath(BANCA_DEF, typeof(ScriptableObject));
        Assert.NotNull(_galinhaDef, "Galinha.asset nao carregou");
        Assert.NotNull(_carneDef, "Carne.asset nao carregou");
        Assert.NotNull(_churrascoDef, "Churrasco.asset nao carregou");
        Assert.NotNull(bancaDef, "Banca Definition.asset nao carregou");
        var incomeProp = bancaDef.GetType().GetProperty("IncomeResource", BindingFlags.Public | BindingFlags.Instance);
        Assert.NotNull(incomeProp, "Banca Definition.IncomeResource nao encontrado");
        _coinVariable = incomeProp.GetValue(bancaDef);
        Assert.NotNull(_coinVariable, "IncomeResource (Coin) ta null na Banca Definition");
        _runtimeValueProp = _coinVariable.GetType().GetProperty("RuntimeValue",
            BindingFlags.Public | BindingFlags.Instance | BindingFlags.FlattenHierarchy);
        Assert.NotNull(_runtimeValueProp, "IntVariable.RuntimeValue nao encontrado");
#else
        Assert.Fail("Teste so roda no editor (usa AssetDatabase)");
#endif

        // ---------- Cena ----------
        SceneManager.LoadScene("Caipira");
        yield return null;
        yield return null;
        Log("cena carregada: " + SceneManager.GetActiveScene().name);

        var character = GameObject.Find("Character");
        Assert.NotNull(character, "Character nao encontrado na cena");
        var rb = character.GetComponent<Rigidbody>();
        Assert.NotNull(rb, "Rigidbody nao encontrado no Character");
        var playerInv = character.GetComponent(_inventoryType);
        Assert.NotNull(playerInv, "Inventory nao encontrado no Character");

        var galinheiro = GameObject.Find("Station_Galinheiro");
        var mesa = GameObject.Find("Station_Mesa");
        var forno = GameObject.Find("Station_Forno");
        var banca = GameObject.Find("Station_Banca");
        Assert.NotNull(galinheiro, "Station_Galinheiro nao encontrada");
        Assert.NotNull(mesa, "Station_Mesa nao encontrada");
        Assert.NotNull(forno, "Station_Forno nao encontrada");
        Assert.NotNull(banca, "Station_Banca nao encontrada");
        Log("character + 4 stations presentes");

        // ---------- 1. Galinha spawna ----------
        yield return WaitFor(() => CountActiveItems("Item Galinha") > 0, 20f, "galinha spawnar no galinheiro");
        Log("M1 OK — galinhas ativas: " + CountActiveItems("Item Galinha"));

        // ---------- 2. Player coleta galinha ----------
        yield return MoveTo(rb, ZoneCenter(galinheiro, "InventoryFeederTriggerArea"), "galinheiro/feeder");
        yield return WaitFor(() => InvContains(playerInv, _galinhaDef), 25f, "player coletar galinha");
        Log("M2 OK — player com galinha no inventario");

        // ---------- 3. Mesa coleta galinha do player ----------
        yield return MoveTo(rb, ZoneCenter(mesa, "InventoryCollectorTriggerArea"), "mesa/input");
        yield return WaitFor(() => !InvContains(playerInv, _galinhaDef), 25f, "mesa coletar a galinha do player");
        Log("M3 OK — mesa pegou a galinha");

        // ---------- 4. Player coleta carne do output da mesa ----------
        yield return MoveTo(rb, ZoneCenter(mesa, "InventoryFeederTriggerArea"), "mesa/output");
        yield return WaitFor(() => InvContains(playerInv, _carneDef), 30f, "player coletar carne da mesa");
        Log("M4 OK — player com carne");

        // ---------- 5. Forno coleta carne ----------
        yield return MoveTo(rb, ZoneCenter(forno, "InventoryCollectorTriggerArea"), "forno/input");
        yield return WaitFor(() => !InvContains(playerInv, _carneDef), 25f, "forno coletar a carne do player");
        Log("M5 OK — forno pegou a carne");

        // ---------- 6. Player coleta churrasco ----------
        yield return MoveTo(rb, ZoneCenter(forno, "InventoryFeederTriggerArea"), "forno/output");
        yield return WaitFor(() => InvContains(playerInv, _churrascoDef), 30f, "player coletar churrasco do forno");
        Log("M6 OK — player com churrasco");

        // ---------- 7. Banca vende e Coin sobe ----------
        int before = CoinValue();
        yield return MoveTo(rb, ZoneCenter(banca, "InventoryCollectorTriggerArea"), "banca/input");
        yield return WaitFor(() => CoinValue() > before, 30f, "banca vender churrasco (Coin subir)");
        Log("M7 OK — DINHEIRO: " + before + " -> " + CoinValue());

        Log("LOOP COMPLETO FUNCIONAL ✅");
    }

    // ---------- Helpers ----------

    int CoinValue()
    {
        return (int)_runtimeValueProp.GetValue(_coinVariable);
    }

    bool InvContains(Component inventory, Object itemDef)
    {
        var args = new object[] { itemDef, null };
        return (bool)_containsMethod.Invoke(inventory, args);
    }

    static int CountActiveItems(string prefix)
    {
        return Object.FindObjectsByType<Transform>(FindObjectsSortMode.None)
            .Count(t => t.name.StartsWith(prefix) && t.gameObject.activeInHierarchy);
    }

    // Centro do collider do trigger filho com o componente pedido; fallback: posicao da station.
    static Vector3 ZoneCenter(GameObject station, string componentTypeName)
    {
        foreach (var c in station.GetComponentsInChildren<Component>(true))
        {
            if (c == null || c.GetType().Name != componentTypeName)
            {
                continue;
            }
            var col = c.GetComponent<Collider>();
            Vector3 p = col != null ? col.bounds.center : c.transform.position;
            Log("zona " + componentTypeName + " de " + station.name + " em " + p);
            return p;
        }
        Log("AVISO: " + componentTypeName + " nao encontrado em " + station.name + " — usando posicao da station");
        return station.transform.position;
    }

    // Move o rigidbody do player ate o alvo (XZ). ArcadeIdleMover so mexe em velocity,
    // entao MovePosition nao conflita e os triggers disparam normalmente.
    static IEnumerator MoveTo(Rigidbody rb, Vector3 target, string label, float speed = 4f, float timeout = 20f)
    {
        float elapsed = 0f;
        while (elapsed < timeout)
        {
            Vector3 flatPos = new Vector3(rb.position.x, 0f, rb.position.z);
            Vector3 flatTarget = new Vector3(target.x, 0f, target.z);
            Vector3 delta = flatTarget - flatPos;
            if (delta.magnitude <= 0.15f)
            {
                Log("chegou em " + label + " (" + rb.position + ")");
                yield break;
            }
            Vector3 step = delta.normalized * Mathf.Min(speed * Time.fixedDeltaTime, delta.magnitude);
            rb.MovePosition(rb.position + new Vector3(step.x, 0f, step.z));
            elapsed += Time.fixedDeltaTime;
            yield return new WaitForFixedUpdate();
        }
        Assert.Fail("[AUTOTEST] TIMEOUT andando ate " + label + " — player em " + rb.position + ", alvo " + target);
    }

    static IEnumerator WaitFor(Func<bool> condition, float timeout, string label)
    {
        float elapsed = 0f;
        while (elapsed < timeout)
        {
            if (condition())
            {
                yield break;
            }
            elapsed += Time.deltaTime;
            yield return null;
        }
        Assert.Fail("[AUTOTEST] TIMEOUT esperando: " + label);
    }
}
