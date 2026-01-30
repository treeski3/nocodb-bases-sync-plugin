import { MyPluginSettings } from "./settings";

export class NocoClient {
    private apiUrl: string;
    private apiToken: string;
    private tableId: string;

    constructor(settings: MyPluginSettings) {
        this.apiUrl = settings.apiUrl;
        this.apiToken = settings.apiToken;
        this.tableId = settings.tableId;
    }

    private get headers() {
        return {
            "Content-Type": "application/json",
            "xc-token": this.apiToken
        };
    }

    /**
     * GET all rows from the NocoDB table
     */
    async listRows(): Promise<any[]> {
        const url = `${this.apiUrl}/tables/${this.tableId}/rows`;

        try {
            const res = await fetch(url, { headers: this.headers });
            if (!res.ok) throw new Error(`NocoDB listRows failed: ${res.status}`);
            const data = await res.json();
            return data.list || [];
        } catch (err) {
            console.error("NocoClient.listRows error:", err);
            return [];
        }
    }

    /**
     * POST a new row to NocoDB
     */
    async createRow(rowData: any): Promise<any> {
        const url = `${this.apiUrl}/tables/${this.tableId}/rows`;

        try {
            const res = await fetch(url, {
                method: "POST",
                headers: this.headers,
                body: JSON.stringify(rowData)
            });

            if (!res.ok) throw new Error(`NocoDB createRow failed: ${res.status}`);
            return await res.json();
        } catch (err) {
            console.error("NocoClient.createRow error:", err);
            return null;
        }
    }

    /**
     * PATCH an existing row in NocoDB
     */
    async updateRow(rowId: string, rowData: any): Promise<any> {
        const url = `${this.apiUrl}/tables/${this.tableId}/rows/${rowId}`;

        try {
            const res = await fetch(url, {
                method: "PATCH",
                headers: this.headers,
                body: JSON.stringify(rowData)
            });

            if (!res.ok) throw new Error(`NocoDB updateRow failed: ${res.status}`);
            return await res.json();
        } catch (err) {
            console.error("NocoClient.updateRow error:", err);
            return null;
        }
    }

    /**
     * DELETE a row from NocoDB
     */
    async deleteRow(rowId: string): Promise<boolean> {
        const url = `${this.apiUrl}/tables/${this.tableId}/rows/${rowId}`;

        try {
            const res = await fetch(url, {
                method: "DELETE",
                headers: this.headers
            });

            if (!res.ok) throw new Error(`NocoDB deleteRow failed: ${res.status}`);
            return true;
        } catch (err) {
            console.error("NocoClient.deleteRow error:", err);
            return false;
        }
    }
}