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
const giftOpening = document.getElementById("christmasGiftOpening");
const giftResult = document.getElementById("christmasGiftResult");
const giftPhoto = document.getElementById("christmasPrizePhoto");
const prizeCaption = document.getElementById("christmasPrizeCaption");
const prizeName = document.getElementById("christmasPrizeName");
const prizeDetails = document.getElementById("christmasPrizeDetails");
const closeGiftButton = document.getElementById("christmasGiftClose");

const STOCK_ID = "main";
const STOCK_REF = doc(db, "christmasGiftStock", STOCK_ID);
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
        details: "You got one building-brick or LEGO set. Time to build something fun!",
        image: "assets/christmas/prize-bricks.webp",
        alt: "A colorful assortment of LEGO-style building bricks",
        caption: "A colorful building-brick surprise"
    },
    snack: {
        name: "Christmas Snack Hamper",
        details: "You got one festive snack bundle. A little box full of treats!",
        image: "assets/christmas/prize-snack.webp",
        alt: "A Christmas-themed hamper filled with assorted snacks and treats",
        caption: "A bundle of festive snacks"
    },
    indomie: {
        name: "Indomie Bundle — 5 Packs",
        details: "You got one bundle containing five packs of Indomie. Five little meals, one lucky Star!",
        image: "assets/christmas/prize-indomie.webp",
        alt: "Five packs of Indomie Mi Goreng instant noodles",
        caption: "One bundle containing five packs"
    },
    storage: {
        name: "Storage Box",
        details: "You got one storage box. A new home for all your little things!",
        image: "assets/christmas/prize-storage.webp",
        alt: "A clear rectangular plastic storage box with a lid",
        caption: "A practical storage box"
    },
    pencil: {
        name: "Jumbo Pencil",
        details: "You got the one and only jumbo pencil. The rarest surprise under the tree!",
        image: "assets/christmas/prize-pencil.webp",
        alt: "An oversized yellow novelty pencil",
        caption: "The jumbo pencil — the rarest surprise"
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

let giftBusy = false;

function delay(ms) {
    return new Promise(resolve => window.setTimeout(resolve, ms));
}

function showOverlay() {
    if (!giftReveal) return;
    giftReveal.hidden = false;
    giftReveal.classList.remove("is-opening", "is-blasting");
    if (giftButton) giftButton.setAttribute("aria-expanded", "true");
    if (giftOpening && giftResult) {
        giftOpening.hidden = false;
        giftResult.hidden = true;
        giftOpening.classList.remove("is-bouncing", "is-exploding");
        void giftOpening.offsetWidth;
        giftOpening.classList.add("is-bouncing");
    }
}

async function playGiftAnimation() {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion && giftReveal) {
        giftReveal.classList.add("is-opening");
    }
    await delay(reducedMotion ? 100 : 2250);
    if (giftOpening) {
        giftOpening.classList.remove("is-bouncing");
        giftOpening.classList.add("is-exploding");
    }
    if (!reducedMotion && giftReveal) {
        giftReveal.classList.add("is-blasting");
    }
    await delay(reducedMotion ? 100 : 1050);
    if (giftReveal) giftReveal.classList.remove("is-blasting");
}

function displayResult(title, details, status, prizeId = null) {
    if (giftOpening) {
        giftOpening.classList.remove("is-bouncing", "is-exploding");
        giftOpening.hidden = true;
    }
    if (giftResult) {
        giftResult.hidden = false;
        giftResult.classList.remove("is-revealing");
        void giftResult.offsetWidth;
        giftResult.classList.add("is-revealing");
    }

    if (prizeId && PRIZES[prizeId] && giftPhoto) {
        const prize = PRIZES[prizeId];
        giftPhoto.hidden = false;
        giftPhoto.alt = prize.alt;
        giftPhoto.onerror = () => {
            giftPhoto.hidden = true;
            if (prizeCaption) prizeCaption.textContent = "Photo unavailable right now.";
        };
        giftPhoto.onload = () => {
            if (prizeCaption) prizeCaption.textContent = prize.caption;
        };
        giftPhoto.src = prize.image;
        if (prizeCaption) prizeCaption.textContent = prize.caption;
    } else if (giftPhoto) {
        giftPhoto.hidden = true;
        if (prizeCaption) prizeCaption.textContent = "";
    }

    if (giftTitle) giftTitle.textContent = prizeId ? "Your gift is open!" : "Let's try again";
    if (prizeName) prizeName.textContent = title;
    if (prizeDetails) prizeDetails.textContent = details;
    if (giftStatus) giftStatus.textContent = status;

    if (giftButton) {
        giftButton.classList.add("is-open");
        giftButton.setAttribute("aria-expanded", "true");
    }
}

function showPrize(prizeId, alreadyAssigned) {
    const prize = PRIZES[prizeId];
    if (!prize) throw new Error("Your saved Christmas gift could not be identified.");

    displayResult(
        prize.name,
        prize.details,
        alreadyAssigned
            ? "Your gift was already saved to this account. It will stay yours whenever you return."
            : "A little surprise has been assigned and saved to your STELLARS account!",
        prizeId
    );
}

function showGiftError(error) {
    console.error("STELLARS Christmas Gift:", error);
    const code = error?.code || "";
    let title = "Let's try again";
    let details = error?.message || "Something went wrong while opening your gift. Please try again.";
    let status = "Your prize will only be shown after the server confirms it.";

    if (code === "permission-denied") {
        title = "Almost ready!";
        details = "The STELLARS team needs to publish the latest Firestore Rules before this draw can run.";
        status = "Your account and gift inventory are safe. Please try again after the system is activated.";
    } else if (code === "aborted" || code === "deadline-exceeded") {
        title = "Lots of Stars are opening gifts!";
        details = "The gift draw is busy right now. Your account has not been given a second gift. Please tap Open Your Gift once more in a moment.";
        status = "A saved prize will remain the same. The system will check your account before trying again.";
    } else if (code === "unavailable" || code === "network-request-failed") {
        title = "Connection needed";
        details = "The gift could not connect to the server. Check your connection and try again.";
        status = "Your gift has not been changed. Please try again.";
    } else if (details.toLowerCase().includes("sign in")) {
        title = "Your surprise is waiting";
        status = "Please sign in with your STELLARS account first.";
    }

    displayResult(title, details, status);
}

function closeGiftReveal() {
    if (giftReveal) {
        giftReveal.hidden = true;
        giftReveal.classList.remove("is-opening", "is-blasting");
    }
    if (giftButton) {
        giftButton.setAttribute("aria-expanded", "false");
        giftButton.focus();
    }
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
    }, { maxAttempts: 50 });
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
    }, { maxAttempts: 50 });
}

async function openChristmasGift() {
    if (giftBusy) return;
    giftBusy = true;

    if (giftButton) giftButton.disabled = true;
    showOverlay();
    if (giftStatus) giftStatus.textContent = "Opening your Christmas present...";

    const animation = playGiftAnimation();

    try {
        await authReady;
        const user = currentUser;
        if (!user) {
            await animation;
            showGiftError(new Error("Please sign in with your STELLARS account first. Your personal gift is saved to your account."));
            return;
        }

        const profileSnapshot = await getDoc(doc(db, "users", user.uid));
        if (!profileSnapshot.exists() || profileSnapshot.data().isActive !== true) {
            throw new Error("This gift is available to active STELLARS accounts only. Please contact the class team if this looks incorrect.");
        }

        // Small per-account jitter spreads the initial stock transactions
        // so a group opening at once does not hit the same inventory document
        // in a single burst. The visual opening animation runs during this wait.
        await delay(Math.floor(Math.random() * 1500));
        await ensureGiftStock();
        const assignment = await getOrAssignPrize(user);
        await animation;
        showPrize(assignment.prizeId, assignment.alreadyAssigned);
    } catch (error) {
        await animation;
        showGiftError(error);
    } finally {
        giftBusy = false;
        if (giftButton) giftButton.disabled = false;
    }
}

if (closeGiftButton) closeGiftButton.addEventListener("click", closeGiftReveal);
window.addEventListener("keydown", event => {
    if (event.key === "Escape" && giftReveal && !giftReveal.hidden && giftResult && !giftResult.hidden) {
        closeGiftReveal();
    }
});
window.addEventListener("stellars:christmas-gift-open", openChristmasGift);
