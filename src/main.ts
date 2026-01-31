import { Plugin, TFile, Notice } from "obsidian";
import { DEFAULT_SETTINGS, MyPluginSettings, NocoSettingsTab } from "./settings";
import { SyncEngine } from "./syncEngine";

export default class NocoDbBasesSyncPlugin extends Plugin {
    settings: MyPluginSettings;
    syncEngine: SyncEngine;
    statusBarEl: HTMLElement;

    async onload() {
        console.log("Loading NocoDB Bases Sync plugin…");

        // 1. Load settings
        await this.loadSettings();

        // 2. Register settings tab
        this.addSettingTab(new NocoSettingsTab(this.app, this));

        // 3. Initialize sync engine
        this.syncEngine = new SyncEngine(this.app, this.settings);

        // ⭐ 3.5 Create status bar indicator
        this.statusBarEl = this.addStatusBarItem();
        this.statusBarEl.setText("NocoDB Sync: Idle");

        // 4. Initial sync on load (NocoDB → Base)
        await this.syncEngine.syncFromNoco();

        // 5. Polling loop (NocoDB → Base)
        this.registerInterval(
            window.setInterval(
                () => this.syncEngine.syncFromNoco(),
                this.settings.pollInterval
            )
        );
        // Command: Sync Now (manual trigger)
        this.addCommand({
            id: "nocodb-bases-sync-now",
            name: "Sync Now (NocoDB ↔ Bases)",
            callback: async () => {
                console.log("Manual sync triggered…");

            // First pull from NocoDB → Base
            await this.syncEngine.syncFromNoco();

            // Then push Base → NocoDB
            await this.syncEngine.syncFromBase();

            console.log("Manual sync complete.");
            new Notice("NocoDB ↔ Bases sync complete");
    }
});
        

        // 6. Base → NocoDB sync via file watcher
        this.registerEvent(
            this.app.vault.on("modify", async (file) => {
                if (!(file instanceof TFile)) return;

                const expectedPath = `.obsidian/bases/${this.settings.baseId}.json`;
                if (file.path !== expectedPath) return;

                console.log("Base file changed — syncing to NocoDB…");
                await this.syncEngine.syncFromBase();
            })
        );
    }

    onunload() {
        console.log("Unloading NocoDB Bases Sync plugin…");
    }

    async loadSettings() {
        this.settings = Object.assign(
            {},
            DEFAULT_SETTINGS,
            await this.loadData()
        );
    }

    async saveSettings() {
        await this.saveData(this.settings);
    }

    // ⭐⭐⭐ Helper methods go HERE — below settings, above end of class

    setStatus(text: string) {
        if (this.statusBarEl) {
            this.statusBarEl.setText(text);
        }
    }

    setSyncing() {
        this.setStatus("NocoDB Sync: Syncing…");
    }

    setIdle() {
        this.setStatus("NocoDB Sync: Idle");
    }

    setError() {
        this.setStatus("NocoDB Sync: Error");
    }
}
