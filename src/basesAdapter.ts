import { App, TFile } from "obsidian";
import { BaseBlockIO } from "./baseBlock";

export class BasesAdapter {
    private app: App;
    private io: BaseBlockIO;

    constructor(app: App) {
        this.app = app;
        this.io = new BaseBlockIO(app);
    }

    async getRows(baseNotePath: string) {
        const result = await this.io.readBaseBlock(baseNotePath);
        if (!result) return [];
        return result.block.rows;
    }

    async addRow(baseNotePath: string, row: any) {
        const result = await this.io.readBaseBlock(baseNotePath);
        if (!result) return;

        const { block } = result;
        block.rows.push(row);

        await this.io.writeBaseBlock(baseNotePath, block);
    }

    async updateRow(baseNotePath: string, rowId: string, updates: any) {
        const result = await this.io.readBaseBlock(baseNotePath);
        if (!result) return;

        const { block } = result;

        const idx = block.rows.findIndex(r => r.id === rowId);
        if (idx === -1) return;

        block.rows[idx] = { ...block.rows[idx], ...updates };

        await this.io.writeBaseBlock(baseNotePath, block);
    }

    async deleteRow(baseNotePath: string, rowId: string) {
        const result = await this.io.readBaseBlock(baseNotePath);
        if (!result) return;

        const { block } = result;

        block.rows = block.rows.filter(r => r.id !== rowId);

        await this.io.writeBaseBlock(baseNotePath, block);
    }
}