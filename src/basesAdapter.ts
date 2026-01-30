import { App, TFile } from "obsidian";

export interface BaseRow {
    id: string;
    [key: string]: any;
}

export interface BaseData {
    rows: BaseRow[];
    [key: string]: any;
}

export class BasesAdapter {
    private app: App;

    constructor(app: App) {
        this.app = app;
    }

    /**
     * Locate the Base JSON file inside the vault.
     * Bases stores each Base as a JSON file under:
     *   .obsidian/bases/<baseId>.json
     */
    private getBaseFile(baseId: string): TFile | null {
        const path = `.obsidian/bases/${baseId}.json`;
        const file = this.app.vault.getAbstractFileByPath(path);

        if (file instanceof TFile) return file;

        console.warn(`BasesAdapter: Base file not found at ${path}`);
        return null;
    }

    /**
     * Read and parse the Base JSON file.
     */
    async readBase(baseId: string): Promise<BaseData | null> {
        const file = this.getBaseFile(baseId);
        if (!file) return null;

        try {
            const raw = await this.app.vault.read(file);
            return JSON.parse(raw);
        } catch (err) {
            console.error("BasesAdapter.readBase error:", err);
            return null;
        }
    }

    /**
     * Write updated Base JSON back to disk.
     */
    async writeBase(baseId: string, data: BaseData): Promise<void> {
        const file = this.getBaseFile(baseId);
        if (!file) return;

        try {
            const json = JSON.stringify(data, null, 2);
            await this.app.vault.modify(file, json);
        } catch (err) {
            console.error("BasesAdapter.writeBase error:", err);
        }
    }

    /**
     * Return all rows from the Base.
     */
    async getRows(baseId: string): Promise<BaseRow[]> {
        const base = await this.readBase(baseId);
        return base?.rows ?? [];
    }

    /**
     * Add a new row to the Base.
     */
    async addRow(baseId: string, row: BaseRow): Promise<void> {
        const base = await this.readBase(baseId);
        if (!base) return;

        base.rows.push(row);
        await this.writeBase(baseId, base);
    }

    /**
     * Update an existing row by ID.
     */
    async updateRow(baseId: string, rowId: string, updates: any): Promise<void> {
        const base = await this.readBase(baseId);
        if (!base) return;

        const row = base.rows.find(r => r.id === rowId);
        if (!row) return;

        Object.assign(row, updates);
        await this.writeBase(baseId, base);
    }

    /**
     * Delete a row by ID.
     */
    async deleteRow(baseId: string, rowId: string): Promise<void> {
        const base = await this.readBase(baseId);
        if (!base) return;

        base.rows = base.rows.filter(r => r.id !== rowId);
        await this.writeBase(baseId, base);
    }
}