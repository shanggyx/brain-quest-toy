using System;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Reflection;
using System.Windows.Forms;
using System.Threading;

[assembly: AssemblyTitle("脑力大冒险")]
[assembly: AssemblyProduct("Brain Quest")]
[assembly: AssemblyVersion("1.2.0.0")]

internal static class BrainQuest {
    // Keep a fixed URL so a game update doesn't move the browser's local storage.
    static string Install() {
        string root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "BrainQuestToy", "game");
        Directory.CreateDirectory(Path.Combine(root, "runtime"));
        var assembly = Assembly.GetExecutingAssembly();
        var marker = Path.Combine(root, "version.txt");
        string version = assembly.ManifestModule.ModuleVersionId.ToString();
        bool update = !File.Exists(marker) || File.ReadAllText(marker) != version;
        using (var zip = new ZipArchive(assembly.GetManifestResourceStream("game.zip"), ZipArchiveMode.Read)) {
            foreach (var entry in zip.Entries) {
                if (entry.Name.Length == 0) continue;
                if (entry.FullName != "index.html" && entry.FullName != "runtime/" + entry.Name)
                    throw new InvalidDataException("资源目录错误。");
                string dest = Path.Combine(root, entry.FullName);
                if (!update && File.Exists(dest) && new FileInfo(dest).Length == entry.Length) continue;
                string temp = dest + "." + Guid.NewGuid().ToString("N") + ".tmp";
                try {
                    using (var input = entry.Open())
                    using (var output = new FileStream(temp, FileMode.CreateNew, FileAccess.Write)) input.CopyTo(output);
                    if (File.Exists(dest)) File.Replace(temp, dest, null);
                    else File.Move(temp, dest);
                } finally { if (File.Exists(temp)) File.Delete(temp); }
            }
        }
        if (update) File.WriteAllText(marker, version);
        return Path.Combine(root,"index.html");
    }

    static string Browser() {
        foreach (var rel in new [] { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" })
        foreach (var dir in new [] { Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.LocalApplicationData }) {
            string folder = Environment.GetFolderPath(dir);
            if (String.IsNullOrEmpty(folder)) continue;
            string file = Path.Combine(folder, rel);
            if (File.Exists(file)) return file;
        }
        return null;
    }

    [STAThread]
    static int Main(string[] args) {
        bool verify = args.Length == 1 && args[0] == "--verify";
        try {
            string index;
            using (var guard = new Mutex(false, @"Local\BrainQuestToy-Install")) {
                try { if (!guard.WaitOne(TimeSpan.FromSeconds(45))) throw new TimeoutException(); }
                catch (AbandonedMutexException) { }
                try { index = Install(); } finally { guard.ReleaseMutex(); }
            }
            if (!File.Exists(index)) throw new FileNotFoundException("找不到游戏首页。");
            var browser = Browser();
            if (verify) return browser == null ? 2 : 0;
            if (browser == null) Process.Start(new ProcessStartInfo(index) { UseShellExecute=true });
            else Process.Start(new ProcessStartInfo(browser, "--app=\"" + new Uri(index).AbsoluteUri + "\" --window-size=1280,860") { UseShellExecute=false });
            return 0;
        } catch (Exception e) {
            if (!verify) MessageBox.Show("启动失败，请尝试解压网页版并打开 index.html。\n" + e.Message, "脑力大冒险");
            return 1;
        }
    }
}
