export interface DiffResult {
    toCreate: any[];   // rows missing in Base
    toUpdate: any[];   // rows present in both but changed
    toDelete: any[];   // rows in Base but not in NocoDB
}

/**
 * Compare NocoDB rows vs Base rows and determine:
 * - which rows need to be created in Base
 * - which rows need to be updated in Base
 * - which rows need to be deleted from Base
 *
 * Matching is done via the "noco_id" field.
 */
export class DiffEngine {
    /**
     * Compute diffs between NocoDB and Base.
     */
    static computeDiffs(nocoRows: any[], baseRows: any[]): DiffResult {
        const toCreate: any[] = [];
        const toUpdate: any[] = [];
        const toDelete: any[] = [];

        // Build lookup maps for fast matching
        const baseByNocoId = new Map<string, any>();
        const baseById = new Map<string, any>();

        for (const row of baseRows) {
            if (row.noco_id) baseByNocoId.set(row.noco_id, row);
            baseById.set(row.id, row);
        }

        // 1. Compare NocoDB → Base
        for (const nocoRow of nocoRows) {
            const nocoId = String(nocoRow.id);

            const baseRow = baseByNocoId.get(nocoId);

            if (!baseRow) {
                // Row exists in NocoDB but not in Base → create it
                toCreate.push(nocoRow);
                continue;
            }

            // Row exists in both → check if changed
            if (DiffEngine.rowsDiffer(nocoRow, baseRow)) {
                toUpdate.push({ baseRow, nocoRow });
            }
        }

        // 2. Find rows in Base that no longer exist in NocoDB
        const nocoIds = new Set(nocoRows.map(r => String(r.id)));

        for (const baseRow of baseRows) {
            if (baseRow.noco_id && !nocoIds.has(String(baseRow.noco_id))) {
                toDelete.push(baseRow);
            }
        }

        return { toCreate, toUpdate, toDelete };
    }

    /**
     * Compare two rows shallowly.
     * We ignore Base's internal "id" and only compare user fields.
     */
    private static rowsDiffer(nocoRow: any, baseRow: any): boolean {
        for (const key of Object.keys(nocoRow)) {
            if (key === "id") continue; // NocoDB ID is stored separately as noco_id

            const nVal = nocoRow[key];
            const bVal = baseRow[key];

            if (JSON.stringify(nVal) !== JSON.stringify(bVal)) {
                return true;
            }
        }
        return false;
    }
}