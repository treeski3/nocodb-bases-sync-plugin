export class ConflictResolver {
    /**
     * Decide which row wins based on updated_date timestamps.
     * Returns "noco", "base", or "equal".
     */
    static newestWins(nocoRow: any, baseRow: any): "noco" | "base" | "equal" {
        const nocoTime = new Date(nocoRow.updated_date).getTime();
        const baseTime = new Date(baseRow.updated_date).getTime();

        if (isNaN(nocoTime) || isNaN(baseTime)) {
            // If timestamps are missing or invalid, default to NocoDB
            return "noco";
        }

        if (nocoTime > baseTime) return "noco";
        if (baseTime > nocoTime) return "base";
        return "equal";
    }
}