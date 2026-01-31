import { App, TFile } from "obsidian";
import yaml from "js-yaml";

export interface BaseBlock {
    columns: any[];
    rows: any[];
}

export class BaseBlockIO {
    private app: App;

    constructor(app: App) {
        this.app = app;
    }

    /**
     * Extract the Base block from a note.
     * Returns { block: BaseBlock, start: number, end: number }
     */
    async readBaseBlock(filePath: string): Promise<{ block: BaseBlock, start: number, end: number } | null> {
        const file = this.app.vault.getAbstractFileByPath(filePath);
        if (!(file instanceof TFile)) return null;

        const content = await this.app.vault.read(file);

        const regex = /```base([\s\S]*?)```/gm;
        const match = regex.exec(content);
        if (!match) return null;

        if (!match || !match[1]) {
            return null;
        }

        const blockText = match[1].trim();
        const start = match.index;
        const end = start + match[0].length;

        let parsed: any;
        try {
            parsed = yaml.load(blockText);
        } catch (err) {
            console.error("Failed to parse Base block YAML:", err);
            return null;
        }

        return {
            block: {
                columns: parsed.columns || [],
                rows: parsed.rows || []
            },
            start,
            end
        };
    }

    /**
     * Write a Base block back into the note.
     * Replaces the existing block while preserving all other content.
     */
    async writeBaseBlock(filePath: string, newBlock: BaseBlock): Promise<void> {
        const file = this.app.vault.getAbstractFileByPath(filePath);
        if (!(file instanceof TFile)) return;

        const content = await this.app.vault.read(file);

        const regex = /```base([\s\S]*?)```/gm;
        const match = regex.exec(content);
        if (!match) {
            console.warn("No Base block found in note:", filePath);
            return;
        }

        const start = match.index;
        const end = start + match[0].length;

        const yamlText = yaml.dump({
            columns: newBlock.columns,
            rows: newBlock.rows
        });

        const newBlockText = "```base\n" + yamlText + "```";

        const updated =
            content.slice(0, start) +
            newBlockText +
            content.slice(end);

        await this.app.vault.modify(file, updated);
    }
}