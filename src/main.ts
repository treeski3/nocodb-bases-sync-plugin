import { Plugin, TFile } from "obsidian";
import { DEFAULT_SETTINGS, MyPluginSettings, NocoSettingsTab } from "./settings";
import { SyncEngine } from "./syncEngine";

export default class NocoDbBasesSyncPlugin extends Plugin {
    settings: MyPluginSettings;
    syncEngine: SyncEngine;

    async onload() {
        console.log("Loading NocoDB Bases Sync plugin…");

        // 1. Load settings
        await this.loadSettings();

        // 2. Register settings tab
        this.addSettingTab(new NocoSettingsTab(this.app, this));

        // 3. Initialize sync engine
        this.syncEngine = new SyncEngine(this.app, this.settings);

        // 4. Initial sync on load (NocoDB → Base)
        await this.syncEngine.syncFromNoco();

        // 5. Polling loop (NocoDB → Base)
        this.registerInterval(
            window.setInterval(
                () => this.syncEngine.syncFromNoco(),
                this.settings.pollInterval
            )
        );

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
}