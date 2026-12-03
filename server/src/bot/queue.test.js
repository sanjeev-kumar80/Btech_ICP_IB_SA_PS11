import { describe, expect, it } from "vitest";
import queueModule from "./queue.js";

const { enqueueByOwner } = queueModule;

describe("enqueueByOwner", () => {
    it("runs tasks in order for one owner", async () => {
        const order = [];
        let releaseFirst;
        const firstGate = new Promise((resolve) => {
            releaseFirst = resolve;
        });

        const first = enqueueByOwner("owner-a", async () => {
            order.push("first-start");
            await firstGate;
            order.push("first-end");
        });
        const second = enqueueByOwner("owner-a", async () => {
            order.push("second");
        });

        await new Promise((resolve) => setImmediate(resolve));
        expect(order).toEqual(["first-start"]);

        releaseFirst();
        await Promise.all([first, second]);
        expect(order).toEqual(["first-start", "first-end", "second"]);
    });

    it("runs different owners independently", async () => {
        const order = [];
        let releaseFirst;
        const firstGate = new Promise((resolve) => {
            releaseFirst = resolve;
        });

        const first = enqueueByOwner("owner-a", async () => {
            order.push("owner-a-start");
            await firstGate;
            order.push("owner-a-end");
        });
        const other = enqueueByOwner("owner-b", async () => {
            order.push("owner-b");
        });

        try {
            await other;
            expect(order).toEqual(["owner-a-start", "owner-b"]);
        } finally {
            releaseFirst();
        }
        await first;
    });

    it("continues processing after a queued task rejects", async () => {
        const order = [];
        const failure = enqueueByOwner("owner-a", async () => {
            throw new Error("failed");
        });
        const next = enqueueByOwner("owner-a", async () => {
            order.push("next");
        });

        await expect(failure).rejects.toThrow("failed");
        await next;
        expect(order).toEqual(["next"]);
    });
});
