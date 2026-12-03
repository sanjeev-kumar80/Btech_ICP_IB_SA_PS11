const path = require("node:path");
const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode");
const { registerMessageHandler } = require("./message.handler");

const SESSION_DIR =
    process.env.WA_SESSION_DIR || path.resolve(__dirname, "../../.wwebjs_auth");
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
    const ownerWhitelist = (process.env.WA_OWNER_WHITELIST || "")
        .split(",")
        .map((number) => number.trim())
        .filter(Boolean);

    registerMessageHandler(waClient, ownerWhitelist);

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
        scheduleReconnect(waClient);
    });

    return waClient;
}

function scheduleReconnect(disconnectedClient) {
    if (!shouldReconnect || reconnectTimer) return;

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

function initializeWhatsApp() {
    shouldReconnect = true;
    if (initializationPromise) return initializationPromise;
    if (state === "CONNECTED" || state === "QR") return Promise.resolve();

    client = createClient();
    const activeClient = client;
    initializationPromise = activeClient.initialize().catch((error) => {
        if (client === activeClient) {
            clearStatus();
            scheduleReconnect(activeClient);
        }
        throw error;
    }).finally(() => {
        initializationPromise = null;
    });

    return initializationPromise;
}

function getStatus() {
    return {
        state,
        qr: qrCode,
        number: phoneNumber
    };
}

async function logout() {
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

module.exports = {
    get client() {
        return client;
    },
    initializeWhatsApp,
    getStatus,
    logout
};
