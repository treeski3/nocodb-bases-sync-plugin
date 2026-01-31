import { App } from "obsidian";
import { MyPluginSettings } from "./settings";
import { NocoClient } from "./nocoClient";
import { BasesAdapter } from "./basesAdapter";
import { DiffEngine } from "./diffEngine";
import { ConflictResolver } from "./conflictResolver";

export class SyncEngine {
    private app: App;
    private settings: MyPluginSettings;
    private noco: NocoClient;
    private bases: BasesAdapter;

    constructor(app: App, settings: MyPluginSettings) {
        this.app = app;
        this.settings = settings;

        this.noco = new NocoClient(settings);
        this.bases = new BasesAdapter(app);

        console.log("SyncEngine initialized");
    }

    /**
     * MAIN SYNC: Pull from NocoDB → Apply diffs → Update Base
     */
    async syncFromNoco() {
        console.log("SyncEngine: Starting sync from NocoDB…");

        if (!this.settings.apiUrl || !this.settings.apiToken || !this.settings.tableId) {
            console.warn("SyncEngine: Missing NocoDB settings — skipping sync.");
            return;
        }

        if (!this.settings.baseNotePath) {
            console.warn("SyncEngine: Missing Base note path — skipping sync.");
            return;
        }

        // 1. Fetch rows from NocoDB
        const nocoRows = await this.noco.listRows();
        console.log(`SyncEngine: Fetched ${nocoRows.length} rows from NocoDB`);

        // 2. Fetch rows from Base
        const baseRows = await this.bases.getRows(this.settings.baseNotePath);
        console.log(`SyncEngine: Loaded ${baseRows.length} rows from Base`);

        // 3. Compute diffs
        const diffs = DiffEngine.computeDiffs(nocoRows, baseRows);

        console.log("SyncEngine diffs:", {
            create: diffs.toCreate.length,
            update: diffs.toUpdate.length,
            delete: diffs.toDelete.length
        });

        // 4. Apply creates (Noco → Base)
        for (const row of diffs.toCreate) {
            const newRow = this.mapNocoToBaseRow(row);
            await this.bases.addRow(this.settings.baseNotePath, newRow);
        }

        // 5. Apply updates (Noco → Base) with conflict resolution
        for (const pair of diffs.toUpdate) {
            const { baseRow, nocoRow } = pair;

            const winner = ConflictResolver.newestWins(nocoRow, baseRow);

            if (winner === "noco") {
                const updates = this.mapNocoToBaseRow(nocoRow);
                await this.bases.updateRow(this.settings.baseNotePath, baseRow.id, {
                    ...updates,
                    updated_date: new Date().toISOString()
                });
            }
        }

        // 6. Apply deletes (Noco → Base)
        for (const baseRow of diffs.toDelete) {
            await this.bases.deleteRow(this.settings.baseNotePath, baseRow.id);
        }

        console.log("SyncEngine: Sync from NocoDB complete.");
    }

    /**
     * Sync Base → NocoDB
     */
    async syncFromBase() {
        console.log("SyncEngine: Starting sync from Base → NocoDB…");

        if (!this.settings.baseNotePath) {
            console.warn("SyncEngine: Missing Base note path — skipping sync.");
            return;
        }

        const baseRows = await this.bases.getRows(this.settings.baseNotePath);
        const nocoRows = await this.noco.listRows();

        const nocoById = new Map<string, any>();
        for (const r of nocoRows) nocoById.set(String(r.id), r);

        // 1. Create rows in NocoDB that don't exist yet
        for (const baseRow of baseRows) {
            if (!baseRow.noco_id) {
                const payload = this.mapBaseToNocoRow(baseRow);
                const created = await this.noco.createRow(payload);

                if (created?.id) {
                    await this.bases.updateRow(this.settings.baseNotePath, baseRow.id, {
                        noco_id: String(created.id),
                        updated_date: new Date().toISOString()
                    });
                }
            }
        }

        // 2. Update rows in NocoDB that changed (with conflict resolution)
        for (const baseRow of baseRows) {
            if (!baseRow.noco_id) continue;

            const nocoRow = nocoById.get(String(baseRow.noco_id));
            if (!nocoRow) continue;

            const winner = ConflictResolver.newestWins(nocoRow, baseRow);

            if (winner === "base") {
                const payload = this.mapBaseToNocoRow(baseRow);
                await this.noco.updateRow(String(baseRow.noco_id), payload);
            }
        }

        // 3. Delete rows from NocoDB that were removed from Base
        const baseNocoIds = new Set(
            baseRows.filter(r => r.noco_id).map(r => String(r.noco_id))
        );

        for (const nocoRow of nocoRows) {
            if (!baseNocoIds.has(String(nocoRow.id))) {
                await this.noco.deleteRow(String(nocoRow.id));
            }
        }

        console.log("SyncEngine: Sync from Base → NocoDB complete.");
    }

    /**
     * Convert a NocoDB row into a Base row format.
     */
    private mapNocoToBaseRow(nocoRow: any) {
        return {
            id: crypto.randomUUID(),
            noco_id: String(nocoRow.id),
            Title: nocoRow.Title,
            Type: nocoRow.Type,
            URL: nocoRow.URL,
            Areas: nocoRow.Areas,
            Tags: nocoRow.Tags,
            Notes: nocoRow.Notes,
            created_date: nocoRow.created_date,
            updated_date: nocoRow.updated_date
        };
    }

    /**
     * Convert a Base row into a NocoDB row format.
     */
    private mapBaseToNocoRow(baseRow: any) {
        return {
            Title: baseRow.Title,
            Type: baseRow.Type,
            URL: baseRow.URL,
            Areas: baseRow.Areas,
            Tags: baseRow.Tags,
            Notes: baseRow.Notes
        };
    }
}