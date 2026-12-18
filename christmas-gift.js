import { initializeApp, getApp, getApps } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import {
    getFirestore,
    doc,
    getDoc,
    getDocs,
    collection,
    query,
    where,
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
const hostPanel = document.getElementById("christmasHostPanel");
const hostProgress = document.getElementById("christmasHostProgress");
const hostStock = document.getElementById("christmasHostStock");
const hostStatus = document.getElementById("christmasHostStatus");
const hostMemberName = document.getElementById("christmasHostMemberName");
const hostMemberRole = document.getElementById("christmasHostMemberRole");
const hostDrawNameButton = document.getElementById("christmasHostDrawName");
const hostOpenGiftButton = document.getElementById("christmasHostOpenGift");
const resultIntro = document.getElementById("christmasResultIntro");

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
let activeMembers = [];
let assignedMemberIds = new Set();
let selectedMember = null;
let currentStock = null;
let currentHostProfile = null;

function delay(ms) {
    return new Promise(resolve => window.setTimeout(resolve, ms));
}

function showOverlay() {
    if (!giftReveal) return;
    giftReveal.hidden = false;
    giftReveal.classList.remove("is-opening", "is-blasting");
    if (giftButton) giftButton.setAttribute("aria-expanded", "true");
    if (hostPanel) hostPanel.hidden = false;
    if (giftOpening) {
        giftOpening.hidden = true;
        giftOpening.classList.remove("is-bouncing", "is-exploding");
    }
    if (giftResult) giftResult.hidden = true;
}

async function playGiftAnimation() {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reducedMotion && giftReveal) giftReveal.classList.add("is-opening");
    await delay(reducedMotion ? 100 : 2250);
    if (giftOpening) {
        giftOpening.classList.remove("is-bouncing");
        giftOpening.classList.add("is-exploding");
    }
    if (!reducedMotion && giftReveal) giftReveal.classList.add("is-blasting");
    await delay(reducedMotion ? 100 : 1050);
    if (giftReveal) giftReveal.classList.remove("is-blasting");
}

function displayResult(title, details, status, prizeId = null, recipientName = "") {
    if (hostPanel) hostPanel.hidden = true;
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
            if (prizeCaption) prizeCaption.textContent = "Foto hadiah tidak dapat dimuat.";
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

    if (giftTitle) giftTitle.textContent = prizeId ? "Live Gift Draw" : "Draw perlu diperiksa";
    if (resultIntro) {
        resultIntro.textContent = recipientName
            ? `${recipientName} terpilih sebagai penerima hadiah STELLARS!`
            : "Periksa pesan sistem sebelum melanjutkan undian.";
    }
    if (prizeName) prizeName.textContent = title;
    if (prizeDetails) prizeDetails.textContent = details;
    if (giftStatus) giftStatus.textContent = status;
    if (hostDrawNameButton) hostDrawNameButton.addEventListener("click", drawNextStar);
if (hostOpenGiftButton) hostOpenGiftButton.addEventListener("click", openSelectedGift);
if (closeGiftButton) closeGiftButton.addEventListener("click", advanceHostDraw);
window.addEventListener("keydown", event => {
    if (event.key === "Escape" && giftReveal && !giftReveal.hidden) {
        closeGiftReveal();
    }
});
window.addEventListener("stellars:christmas-gift-open", openChristmasGift);
