import { initializeApp, getApp, getApps } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import {
    getFirestore,
    doc,
    getDoc,
    runTransaction,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

const isLocalEmulatorHost = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);

const firebaseConfig = {
    apiKey: "AIzaSyD3ptwKTkLqFCmvrTVJFooFiVLE63mh83c",
    authDomain: "class-web-7241e.firebaseapp.com",
    projectId: isLocalEmulatorHost ? "demo-stellars-gifts" : "class-web-7241e",
    storageBucket: "class-web-7241e.firebasestorage.app",
    messagingSenderId: "167560389153",
    appId: "1:167560389153:web:f61f4f821275c48373f960",
    measurementId: "G-DTHTZNT135"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
if (isLocalEmulatorHost && app.options.projectId !== "demo-stellars-gifts") {
    throw new Error("Local Christmas Gift testing stopped: the app is not connected to the demo Firebase project.");
}
const auth = getAuth(app);
const db = getFirestore(app);

const giftButton = document.getElementById("christmasGiftButton");
const giftTitle = document.getElementById("christmasGiftButtonTitle");
const giftStatus = document.getElementById("christmasGiftStatus");
const giftReveal = document.getElementById("christmasGiftReveal");
const prizeName = document.getElementById("christmasPrizeName");
const prizeDetails = document.getElementById("christmasPrizeDetails");

const STOCK_ID = "main";
const STOCK_PATH = ["christmasGiftStock", STOCK_ID];
const STOCK_REF = doc(db, ...STOCK_PATH);
const INITIAL_STOCK = Object.freeze({
    lego: 20,
    snack: 20,
    indomie: 2,
    storage: 2,
    pencil: 1
});

const PRIZES = Object.freeze({
    lego: {
        name: "Building Bricks / LEGO",
        details: "You got one building-brick or LEGO set. Time to build something fun!"
    },
    snack: {
        name: "Christmas Snack Hamper",
        details: "You got one festive snack bundle. A little box full of treats!"
    },
    indomie: {
        name: "Indomie Bundle — 5 Packs",
        details: "You got one bundle containing five packs of Indomie. Five little meals, one lucky Star!"
    },
    storage: {
        name: "Storage Box",
        details: "You got one storage box. A new home for all your little things!"
    },
    pencil: {
        name: "Jumbo Pencil",
        details: "You got the one and only jumbo pencil. The rarest surprise under the tree!"
    }
});

let currentUser = auth.currentUser;
let authInitialized = false;
let resolveAuthReady;
const authReady = new Promise(resolve => { resolveAuthReady = resolve; });

onAuthStateChanged(auth, user => {
    currentUser = user;
    if (!authInitialized) {
        authInitialized = true;
        resolveAuthReady(user);
    }
});


let giftOpening = false;
let giftPhotoPromise = null;

async function loadChristmasPrizePhoto() {
    const photo = document.getElementById("christmasPrizePhoto");
    if (!photo || photo.dataset.ready === "true") return;
    if (!giftPhotoPromise) {
        giftPhotoPromise = (async () => {
            const response = await fetch("assets/christmas/prize-flatlay.webp.b64?v=20261216", { cache: "force-cache" });
            if (!response.ok) throw new Error("The Christmas prize photo could not be loaded.");
            const encoded = (await response.text()).trim();
            if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) {
                throw new Error("The Christmas prize photo data is incomplete.");
            }
            photo.src = "data:image/webp;base64," + encoded;
            photo.dataset.ready = "true";
        })();
    }
    return giftPhotoPromise;
}

function randomInteger(max) {
    if (!Number.isInteger(max) || max <= 0) {
        throw new Error("No gifts remain in the Christmas inventory.");
    }

    if (window.crypto && window.crypto.getRandomValues) {
        const limit = Math.floor(0x100000000 / max) * max;
        const buffer = new Uint32Array(1);
        do {
            window.crypto.getRandomValues(buffer);
        } while (buffer[0] >= limit);
        return buffer[0] % max;
    }

    return Math.floor(Math.random() * max);
}

function pickPrize(remaining, total) {
    let ticket = randomInteger(total);
    for (const prizeId of Object.keys(INITIAL_STOCK)) {
        const amount = Number(remaining[prizeId] || 0);
        if (ticket < amount) return prizeId;
        ticket -= amount;
    }
    throw new Error("The Christmas gift stock is inconsistent. Please contact the STELLARS team.");
}

async function ensureGiftStock() {
    await runTransaction(db, async transaction => {
        const stockSnapshot = await transaction.get(STOCK_REF);
        if (stockSnapshot.exists()) return;

        transaction.set(STOCK_REF, {
            remaining: { ...INITIAL_STOCK },
            total: 45,
            initializedAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });
    });
}

async function getOrAssignPrize(user) {
    const assignmentRef = doc(db, "christmasGiftAssignments", user.uid);

    return runTransaction(db, async transaction => {
        const assignmentSnapshot = await transaction.get(assignmentRef);
        if (assignmentSnapshot.exists()) {
            const savedPrizeId = assignmentSnapshot.data().prizeId;
            if (!PRIZES[savedPrizeId]) {
                throw new Error("Your saved Christmas gift record needs to be checked by the STELLARS team.");
            }
            return { prizeId: savedPrizeId, alreadyAssigned: true };
        }

        const stockSnapshot = await transaction.get(STOCK_REF);
        if (!stockSnapshot.exists()) {
            throw new Error("The Christmas gift inventory is not ready yet. Please open the gift again.");
        }

        const stock = stockSnapshot.data();
        const remaining = {};
        let availableTotal = 0;

        for (const prizeId of Object.keys(INITIAL_STOCK)) {
            const amount = Number(stock.remaining?.[prizeId]);
            if (!Number.isInteger(amount) || amount < 0 || amount > INITIAL_STOCK[prizeId]) {
                throw new Error("The Christmas gift stock is inconsistent. Please contact the STELLARS team.");
            }
            remaining[prizeId] = amount;
            availableTotal += amount;
        }

        if (Number(stock.total) !== availableTotal) {
            throw new Error("The Christmas gift stock count needs to be checked by the STELLARS team.");
        }

        const prizeId = pickPrize(remaining, availableTotal);
        remaining[prizeId] -= 1;

        transaction.update(STOCK_REF, {
            remaining,
            total: availableTotal - 1,
            updatedAt: serverTimestamp()
        });

        transaction.set(assignmentRef, {
            uid: user.uid,
            prizeId,
            createdAt: serverTimestamp()
        });

        return { prizeId, alreadyAssigned: false };
    });
}

function showPrize(prizeId, alreadyAssigned) {
    const prize = PRIZES[prizeId];
    if (!prize) throw new Error("Your Christmas gift could not be identified.");

    if (giftReveal) giftReveal.hidden = false;
    if (giftButton) {
        giftButton.classList.add("is-open");
        giftButton.setAttribute("aria-expanded", "true");
    }
    if (giftTitle) giftTitle.textContent = "Your gift is open!";
    if (prizeName) prizeName.textContent = prize.name;
    if (prizeDetails) prizeDetails.textContent = prize.details;
    if (giftStatus) {
        giftStatus.textContent = alreadyAssigned
            ? "Your gift was already saved to this account. It will stay yours whenever you return."
            : "A little surprise has been assigned and saved to your STELLARS account!";
    }
}

function showGiftError(error) {
    console.error("STELLARS Christmas Gift:", error);
    const code = error?.code || "";

    if (code === "permission-denied") {
        if (giftStatus) giftStatus.textContent = "The Christmas gift system is not activated yet. The STELLARS team needs to publish the latest Firestore Rules.";
        if (prizeName) prizeName.textContent = "Almost ready!";
        if (prizeDetails) prizeDetails.textContent = "Your account and gift inventory are safe. Please try again after the system is activated.";
        return;
    }

    if (code === "unavailable" || code === "network-request-failed") {
        if (giftStatus) giftStatus.textContent = "The gift could not connect to the server. Check your connection and try again.";
        if (prizeName) prizeName.textContent = "Connection needed";
        if (prizeDetails) prizeDetails.textContent = "Your gift has not been changed. Please try again.";
        return;
    }

    if (giftStatus) giftStatus.textContent = error?.message || "Something went wrong while opening your gift. Please try again.";
    if (prizeName) prizeName.textContent = "Let's try again";
    if (prizeDetails) prizeDetails.textContent = "Your prize will only be saved after the server confirms it.";
}

async function openChristmasGift() {
    if (giftOpening) return;
    giftOpening = true;

    if (giftButton) giftButton.disabled = true;
    if (giftReveal) giftReveal.hidden = false;
    loadChristmasPrizePhoto().catch(error => console.warn("STELLARS Christmas prize photo:", error));
    if (prizeName) prizeName.textContent = "Unwrapping your surprise...";
    if (prizeDetails) prizeDetails.textContent = "Checking the gift assigned to your account.";
    if (giftStatus) giftStatus.textContent = "Opening your Christmas present...";

    try {
        await authReady;
        const user = currentUser;
        if (!user) {
            if (giftStatus) giftStatus.textContent = "Please sign in with your STELLARS account first. Your personal gift is saved to your account.";
            if (prizeName) prizeName.textContent = "Your surprise is waiting";
            if (prizeDetails) prizeDetails.textContent = "Sign in, then open the gift again to reveal the prize assigned to you.";
            return;
        }

        const profileSnapshot = await getDoc(doc(db, "users", user.uid));
        if (!profileSnapshot.exists() || profileSnapshot.data().isActive !== true) {
            throw new Error("This gift is available to active STELLARS accounts only. Please contact the class team if this looks incorrect.");
        }

        await ensureGiftStock();
        const assignment = await getOrAssignPrize(user);
        showPrize(assignment.prizeId, assignment.alreadyAssigned);
    } catch (error) {
        showGiftError(error);
    } finally {
        giftOpening = false;
        if (giftButton) giftButton.disabled = false;
    }
}

window.addEventListener("stellars:christmas-gift-open", openChristmasGift);
