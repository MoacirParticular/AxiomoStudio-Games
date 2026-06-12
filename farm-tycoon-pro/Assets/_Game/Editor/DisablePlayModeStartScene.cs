using UnityEditor;
using UnityEditor.SceneManagement;

namespace FarmTycoonPro.EditorTools
{
    // O template Arcade Idle Engine traz `BootSceneLoader` ([InitializeOnLoad]) que,
    // por padrao (EditorPref "LoadBootingSceneFirst" == true), seta
    // EditorSceneManager.playModeStartScene para a cena de build index 0.
    //
    // Com playModeStartScene != null, ao entrar em PlayMode (inclusive via PlayMode
    // Test Runner em batchmode) o Unity recarrega aquela cena e descarta o setup que o
    // test framework injeta na cena ativa — o teste nunca roda, o editor fica preso em
    // PlayMode sem ninguem dirigindo e sem o Timeout do teste disparar (main thread
    // ocupada no boot da cena). Resultado: hang logo apos "Loaded scene".
    //
    // Esta classe neutraliza isso: desliga o EditorPref e forca playModeStartScene = null
    // antes de cada entrada em PlayMode. Roda DEPOIS de qualquer [InitializeOnLoad]
    // (hook em playModeStateChanged), entao vence a ordem nao-deterministica de init.
    [InitializeOnLoad]
    public static class DisablePlayModeStartScene
    {
        const string LOAD_BOOTING_SCENE_FIRST_KEY = "LoadBootingSceneFirst";

        static DisablePlayModeStartScene()
        {
            EditorPrefs.SetBool(LOAD_BOOTING_SCENE_FIRST_KEY, false);
            EditorSceneManager.playModeStartScene = null;
            EditorApplication.playModeStateChanged -= OnPlayModeStateChanged;
            EditorApplication.playModeStateChanged += OnPlayModeStateChanged;
        }

        static void OnPlayModeStateChanged(PlayModeStateChange change)
        {
            if (change == PlayModeStateChange.ExitingEditMode)
            {
                EditorSceneManager.playModeStartScene = null;
            }
        }
    }
}
