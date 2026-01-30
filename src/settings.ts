import { App, PluginSettingTab, Setting } from "obsidian";

export interface MyPluginSettings {
    apiUrl: string;
    apiToken: string;
    tableId: string;
    baseId: string;
    pollInterval: number;
}

export const DEFAULT_SETTINGS: MyPluginSettings = {
    apiUrl: "",
    apiToken: "",
    tableId: "",
    baseId: "",
    pollInterval: 30000   // 30 seconds
};

export class NocoSettingsTab extends PluginSettingTab {
    plugin: any;

    constructor(app: App, plugin: any) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl("h2", { text: "NocoDB ↔ Bases Sync Settings" });

        new Setting(containerEl)
            .setName("NocoDB API URL")
            .setDesc("Example: https://your-nocodb-instance.com/api/v1/projects/yourproject/tables/yourtable")
            .addText(text =>
                text
                    .setPlaceholder("Enter API URL")
                    .setValue(this.plugin.settings.apiUrl)
                    .onChange(async (value) => {
                        this.plugin.settings.apiUrl = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("NocoDB API Token")
            .setDesc("Your NocoDB xc-token")
            .addText(text =>
                text
                    .setPlaceholder("Enter API token")
                    .setValue(this.plugin.settings.apiToken)
                    .onChange(async (value) => {
                        this.plugin.settings.apiToken = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("NocoDB Table ID")
            .setDesc("The table ID or name in NocoDB")
            .addText(text =>
                text
                    .setPlaceholder("Enter table ID")
                    .setValue(this.plugin.settings.tableId)
                    .onChange(async (value) => {
                        this.plugin.settings.tableId = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Obsidian Base ID")
            .setDesc("The Base ID inside Obsidian Bases")
            .addText(text =>
                text
                    .setPlaceholder("Enter Base ID")
                    .setValue(this.plugin.settings.baseId)
                    .onChange(async (value) => {
                        this.plugin.settings.baseId = value;
                        await this.plugin.saveSettings();
                    })
            );

        new Setting(containerEl)
            .setName("Polling Interval (ms)")
            .setDesc("How often to check NocoDB for changes")
            .addText(text =>
                text
                    .setPlaceholder("30000")
                    .setValue(String(this.plugin.settings.pollInterval))
                    .onChange(async (value) => {
                        this.plugin.settings.pollInterval = Number(value);
                        await this.plugin.saveSettings();
                    })
            );
    }
}