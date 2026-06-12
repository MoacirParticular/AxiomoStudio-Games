using System.Linq;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

namespace FarmTycoonPro.EditorTools
{
    public static class Build
    {
        const string OUT_DIR = "Builds/iOS";
        const string OUT_DIR_MAC = "Builds/macOS/FarmTycoonPro.app";
        const string BUNDLE_ID = "com.axiomastudio.farmtycoonpro";
        // Caipira (theme: aÃ§ougue caipira brasileiro). Loop: Galinha â†’ Mesa â†’ Forno â†’ Banca.
        const string SAMPLE_SCENE = "Assets/_Game/Scenes/Caipira.unity";
        const string BOOTING_SCENE = "Assets/ArcadeIdleEngine/Demo/_Scenes/Booting.unity";

        [MenuItem("Farm Tycoon Pro/Build iOS Simulator")]
        public static void BuildIOSSimulator()
        {
            PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.iOS, BUNDLE_ID);
            PlayerSettings.SetScriptingBackend(NamedBuildTarget.iOS, ScriptingImplementation.IL2CPP);
            PlayerSettings.SetArchitecture(NamedBuildTarget.iOS, 2); // Universal (arm64 + x86_64)
            PlayerSettings.SetApiCompatibilityLevel(NamedBuildTarget.iOS, ApiCompatibilityLevel.NET_Unity_4_8);
            PlayerSettings.defaultInterfaceOrientation = UIOrientation.LandscapeLeft;
            PlayerSettings.allowedAutorotateToLandscapeLeft = true;
            PlayerSettings.allowedAutorotateToLandscapeRight = true;
            PlayerSettings.allowedAutorotateToPortrait = false;
            PlayerSettings.allowedAutorotateToPortraitUpsideDown = false;
            PlayerSettings.iOS.targetOSVersionString = "13.0";
            PlayerSettings.iOS.appleEnableAutomaticSigning = false;
            PlayerSettings.iOS.sdkVersion = iOSSdkVersion.SimulatorSDK;
            PlayerSettings.SplashScreen.show = false;

            // Booting faz async load de "Sample Game" por nome e trava em build standalone.
            // Sample Game direto funciona: NullRefs sao de ads/IAP opcionais nao fatais.
            EditorBuildSettings.scenes = new[]
            {
                new EditorBuildSettingsScene(SAMPLE_SCENE, true)
            };
            Debug.Log("[FarmTycoonPro] Build scene: " + SAMPLE_SCENE + ", bundle = " + BUNDLE_ID);

            EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.iOS, BuildTarget.iOS);

            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { SAMPLE_SCENE },
                locationPathName = OUT_DIR,
                target = BuildTarget.iOS,
                targetGroup = BuildTargetGroup.iOS,
                options = BuildOptions.None
            });
            Debug.Log("[FarmTycoonPro] Build result: " + report.summary.result + ", size " + report.summary.totalSize + " bytes");
            if (report.summary.result != BuildResult.Succeeded)
            {
                throw new System.Exception("Build failed: " + report.summary.result);
            }
        }

        [MenuItem("Farm Tycoon Pro/Build macOS")]
        public static void BuildMacOS()
        {
            PlayerSettings.SetApplicationIdentifier(NamedBuildTarget.Standalone, BUNDLE_ID);
            PlayerSettings.SplashScreen.show = false;

            // Mesma cena Caipira do iOS — Booting trava em standalone (async load por nome).
            EditorBuildSettings.scenes = new[]
            {
                new EditorBuildSettingsScene(SAMPLE_SCENE, true)
            };
            Debug.Log("[FarmTycoonPro] Build macOS scene: " + SAMPLE_SCENE + ", bundle = " + BUNDLE_ID);

            EditorUserBuildSettings.SwitchActiveBuildTarget(BuildTargetGroup.Standalone, BuildTarget.StandaloneOSX);

            var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
            {
                scenes = new[] { SAMPLE_SCENE },
                locationPathName = OUT_DIR_MAC,
                target = BuildTarget.StandaloneOSX,
                targetGroup = BuildTargetGroup.Standalone,
                options = BuildOptions.None
            });
            Debug.Log("[FarmTycoonPro] Build macOS result: " + report.summary.result + ", size " + report.summary.totalSize + " bytes");
            if (report.summary.result != BuildResult.Succeeded)
            {
                throw new System.Exception("macOS build failed: " + report.summary.result);
            }
        }
    }
}
