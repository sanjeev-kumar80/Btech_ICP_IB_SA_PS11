import path from "node:path";
import { fileURLToPath } from "node:url";
import whatsappWeb from "whatsapp-web.js";
import qrcode from "qrcode";
import { registerMessageHandler } from "./message.handler.js";

const { Client, LocalAuth } = whatsappWeb;
const SESSION_DIR =
    process.env.WA_SESSION_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../.wwebjs_auth");
const RECONNECT_DELAY_MS = 5000;

let client = null;
let state = "DISCONNECTED";
let qrCode = null;
let phoneNumber = null;
let initializationPromise = null;
let reconnectTimer = null;
let shouldReconnect = true;

function clearStatus() {
    state = "DISCONNECTED";
    qrCode = null;
    phoneNumber = null;
}

function createClient() {
    const waClient = new Client({
        authStrategy: new LocalAuth({ dataPath: SESSION_DIR }),
        puppeteer: {
            headless: true,
            args: ["--no-sandbox", "--disable-setuid-sandbox"]
        }
    });
    registerMessageHandler(waClient, []);

    waClient.on("qr", async (qr) => {
        try {
            const dataUrl = await qrcode.toDataURL(qr);
            if (client !== waClient) return;

            state = "QR";
            qrCode = dataUrl;
            phoneNumber = null;
        } catch (error) {
            console.error("WhatsApp QR generation failed:", error);
            if (client === waClient) clearStatus();
        }
    });

    waClient.on("ready", () => {
        if (client !== waClient) return;

        state = "CONNECTED";
        qrCode = null;
        phoneNumber = waClient.info?.wid?.user || null;
        console.log("WhatsApp connected:", phoneNumber);
    });

    waClient.on("auth_failure", (error) => {
        if (client !== waClient) return;

        clearStatus();
        console.error("WhatsApp authentication failed:", error);
    });

    waClient.on("disconnected", (reason) => {
        if (client !== waClient) return;

        clearStatus();
        console.warn("WhatsApp disconnected:", reason);
        scheduleReconnect(waClient, reason);
    });

    return waClient;
}

function scheduleReconnect(disconnectedClient, reason) {
    if (!shouldReconnect || reconnectTimer) return;
    if (/could not find chrome/i.test(String(reason?.message || reason || ""))) {
        console.error("WhatsApp auto-reconnect paused: install the Puppeteer Chrome browser, then restart the server.");
        return;
    }

    reconnectTimer = setTimeout(async () => {
        reconnectTimer = null;
        if (!shouldReconnect || client !== disconnectedClient) return;

        try {
            await disconnectedClient.destroy();
        } catch (error) {
            console.error("Could not close the disconnected WhatsApp client:", error);
        }

        if (!shouldReconnect || client !== disconnectedClient) return;
        client = null;
        initializeWhatsApp().catch((error) => {
            console.error("WhatsApp reconnection failed:", error.message);
        });
    }, RECONNECT_DELAY_MS);
}

export function initializeWhatsApp() {
    shouldReconnect = true;
    if (initializationPromise) return initializationPromise;
    if (state === "CONNECTED" || state === "QR") return Promise.resolve();

    client = createClient();
    const activeClient = client;
    initializationPromise = activeClient.initialize().catch((error) => {
        if (client === activeClient) {
            clearStatus();
            scheduleReconnect(activeClient, error);
        }
        throw error;
    }).finally(() => {
        initializationPromise = null;
    });

    return initializationPromise;
}

export function getStatus() {
    return {
        state,
        qr: qrCode,
        number: phoneNumber
    };
}

export async function sendTextMessage(phoneNumber, text) {
    if (state !== "CONNECTED" || !client) throw new Error("WhatsApp is not connected");
    const number = String(phoneNumber || "").replace(/\D/g, "");
    if (number.length < 8 || number.length > 20) throw new Error("A valid WhatsApp phone number is required");
    if (typeof text !== "string" || !text.trim() || text.length > 1000) throw new Error("A valid WhatsApp message is required");
    return client.sendMessage(`${number}@c.us`, text.trim());
}

export async function logout() {
    shouldReconnect = false;
    clearTimeout(reconnectTimer);
    reconnectTimer = null;

    const activeClient = client;
    if (!activeClient) {
        clearStatus();
        return;
    }

    try {
        if (state === "CONNECTED") {
            await activeClient.logout();
        } else {
            await activeClient.destroy();
        }
    } finally {
        if (client === activeClient) client = null;
        initializationPromise = null;
        clearStatus();
    }
}

export { client };
