import { App, PluginSettingTab, Setting, TFile } from "obsidian";

export interface MyPluginSettings {
    apiUrl: string;
    apiToken: string;
    tableId: string;

    // NEW: Path to the note containing the Base block
    baseNotePath: string;

    pollInterval: number;
}

export const DEFAULT_SETTINGS: MyPluginSettings = {
    apiUrl: "",
    apiToken: "",
    tableId: "",
    baseNotePath: "",   // NEW
    pollInterval: 60
};

export class NocoSettingsTab extends PluginSettingTab {
    private plugin: any;

    constructor(app: App, plugin: any) {
        super(app, plugin);
        this.plugin = plugin;
    }

    display(): void {
        const { containerEl } = this;
        containerEl.empty();

        containerEl.createEl("h2", { text: "NocoDB Sync Settings" });

        /* -----------------------------
         * API URL
         * ----------------------------- */
        new Setting(containerEl)
            .setName("API URL")
            .setDesc("Example: https://your-nocodb-instance.com/api/v1/db/data/noco")
            .addText(text =>
                text
                    .setPlaceholder("Enter your NocoDB API URL")
                    .setValue(this.plugin.settings.apiUrl)
                    .onChange(async (value) => {
                        this.plugin.settings.apiUrl = value.trim();
                        await this.plugin.saveSettings();
                    })
            );

        /* -----------------------------
         * API Token
         * ----------------------------- */
        new Setting(containerEl)
            .setName("API Token")
            .setDesc("Your NocoDB API authentication token")
            .addText(text =>
                text
                    .setPlaceholder("Enter your API token")
                    .setValue(this.plugin.settings.apiToken)
                    .onChange(async (value) => {
                        this.plugin.settings.apiToken = value.trim();
                        await this.plugin.saveSettings();
                    })
            );

        /* -----------------------------
         * Table ID
         * ----------------------------- */
        new Setting(containerEl)
            .setName("Table ID")
            .setDesc("The NocoDB table ID or name to sync with")
            .addText(text =>
                text
                    .setPlaceholder("Enter your table ID")
                    .setValue(this.plugin.settings.tableId)
                    .onChange(async (value) => {
                        this.plugin.settings.tableId = value.trim();
                        await this.plugin.saveSettings();
                    })
            );

        /* -----------------------------
         * Base Note Path (NEW)
         * ----------------------------- */
        new Setting(containerEl)
            .setName("Base Note Path")
            .setDesc("Path to the note containing your ```base``` block")
            .addText(text =>
                text
                    .setPlaceholder("Example: Bases/Resources.md")
                    .setValue(this.plugin.settings.baseNotePath)
                    .onChange(async (value) => {
                        this.plugin.settings.baseNotePath = value.trim();
                        await this.plugin.saveSettings();
                    })
            )
            .addButton(button =>
                button
                    .setButtonText("Pick Note")
                    .setTooltip("Choose a note from your vault")
                    .onClick(async () => {
                        const files = this.app.vault.getMarkdownFiles();

                        const modal = new BaseNotePickerModal(this.app, files, async (file) => {
                            this.plugin.settings.baseNotePath = file.path;
                            await this.plugin.saveSettings();
                            this.display();
                        });

                        modal.open();
                    })
            );

        /* -----------------------------
         * Poll Interval
         * ----------------------------- */
        new Setting(containerEl)
            .setName("Polling Interval (seconds)")
            .setDesc("How often to check for changes in NocoDB")
            .addText(text =>
                text
                    .setPlaceholder("60")
                    .setValue(String(this.plugin.settings.pollInterval))
                    .onChange(async (value) => {
                        const num = Number(value);
                        if (!isNaN(num) && num > 0) {
                            this.plugin.settings.pollInterval = num;
                            await this.plugin.saveSettings();
                        }
                    })
            );
    }
}

/* ---------------------------------------------------------
 * Modal for selecting a note from the vault
 * --------------------------------------------------------- */
class BaseNotePickerModal extends import("obsidian").Modal {
    private files: TFile[];
    private onSelect: (file: TFile) => void;

    constructor(app: App, files: TFile[], onSelect: (file: TFile) => void) {
        super(app);
        this.files = files;
        this.onSelect = onSelect;
    }

    onOpen() {
        const { contentEl } = this;
        contentEl.createEl("h3", { text: "Select Base Note" });

        this.files.forEach(file => {
            const item = contentEl.createEl("div", {
                text: file.path,
                cls: "base-note-picker-item"
            });

            item.style.padding = "6px 10px";
            item.style.cursor = "pointer";
            item.style.borderBottom = "1px solid var(--background-modifier-border)";

            item.addEventListener("click", () => {
                this.onSelect(file);
                this.close();
            });
        });
    }

    onClose() {
        this.contentEl.empty();
    }
}