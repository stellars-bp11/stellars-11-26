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

const STOCK_REF = doc(db, "christmasGiftStock", "main");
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
        details: "Satu hadiah bricks/LEGO untukmu. Saatnya membangun sesuatu yang seru!",
        image: "assets/christmas/prize-bricks.webp",
        alt: "Foto hadiah bricks berwarna-warni",
        caption: "Building Bricks / LEGO"
    },
    snack: {
        name: "Snack Bingkisan",
        details: "Satu bingkisan snack untuk Star yang beruntung. Selamat menikmati!",
        image: "assets/christmas/prize-snack.webp",
        alt: "Foto bingkisan snack Natal",
        caption: "Snack Bingkisan"
    },
    indomie: {
        name: "Indomie Bundle — 5 Pcs",
        details: "Satu paket berisi lima bungkus Indomie. Lima kali kesenangan!",
        image: "assets/christmas/prize-indomie.webp",
        alt: "Foto paket lima bungkus Indomie",
        caption: "Indomie · 5 pcs"
    },
    storage: {
        name: "Storage Box",
        details: "Satu storage box untuk menyimpan barang-barangmu. Selamat!",
        image: "assets/christmas/prize-storage.webp",
        alt: "Foto storage box",
        caption: "Storage Box"
    },
    pencil: {
        name: "Jumbo Pencil",
        details: "Kamu mendapatkan pensil jumbo yang paling langka di undian ini!",
        image: "assets/christmas/prize-pencil.webp",
        alt: "Foto pensil jumbo",
        caption: "Jumbo Pencil"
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

function randomInteger(max) {
    if (!Number.isInteger(max) || max <= 0) {
        throw new Error("Tidak ada nama atau hadiah yang tersisa untuk diundi.");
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
    throw new Error("Inventaris hadiah tidak konsisten. Hubungi SuperAdmin.");
}

function displayResult(prizeId, recipientName, alreadyAssigned) {
    const prize = PRIZES[prizeId];
    if (!prize) throw new Error("Kategori hadiah tidak dikenali.");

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
    if (giftPhoto) {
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
    }
    if (prizeCaption) prizeCaption.textContent = prize.caption;
    if (giftTitle) giftTitle.textContent = "Live Gift Draw";
    if (resultIntro) resultIntro.textContent = `${recipientName} terpilih dan mendapatkan hadiah!`;
    if (prizeName) prizeName.textContent = prize.name;
    if (prizeDetails) prizeDetails.textContent = alreadyAssigned
        ? "Hadiah ini sudah tersimpan untuk akun penerima. Stok tidak dikurangi lagi."
        : prize.details;
    if (giftStatus) giftStatus.textContent = `${recipientName} mendapatkan ${prize.name}.`;
    if (closeGiftButton) closeGiftButton.textContent = "Draw Next Star";
    if (giftButton) giftButton.classList.add("is-open");
}

function renderHostStats() {
    const drawn = assignedMemberIds.size;
    const remaining = currentStock ? Number(currentStock.total) : 45 - drawn;
    if (hostProgress) hostProgress.textContent = `${drawn} / 45 Stars`;
    if (hostStock) {
        const stock = currentStock?.remaining || INITIAL_STOCK;
        hostStock.textContent =
            `Bricks ${stock.lego} · Snack ${stock.snack} · Indomie ${stock.indomie} · Storage ${stock.storage} · Jumbo Pencil ${stock.pencil}`;
    }
    if (hostStatus && drawn >= 45) {
        hostStatus.textContent = "Semua 45 Star sudah mendapatkan hadiah. Selamat Natal!";
    } else if (hostStatus && !selectedMember) {
        hostStatus.textContent = `${remaining} hadiah masih tersedia. Klik untuk mengundi nama Star berikutnya.`;
    }
    if (hostDrawNameButton) hostDrawNameButton.hidden = drawn >= 45 || Boolean(selectedMember);
    if (hostOpenGiftButton) hostOpenGiftButton.hidden = !selectedMember || drawn >= 45;
    if (hostMemberName && drawn >= 45) hostMemberName.textContent = "Semua hadiah sudah dibagikan!";
}

function showGiftError(error) {
    console.error("STELLARS Christmas Live Draw:", error);
    if (giftReveal) giftReveal.hidden = false;
    if (hostPanel) hostPanel.hidden = false;
    if (giftOpening) giftOpening.hidden = true;
    if (giftResult) giftResult.hidden = true;
    if (giftButton) giftButton.disabled = false;

    let message = error?.message || "Terjadi kendala saat memuat undian.";
    if (error?.code === "permission-denied") {
        message = "Akses ditolak. Pastikan akun host adalah SuperAdmin dan Firestore Rules live draw terbaru sudah di-deploy.";
    } else if (error?.code === "unavailable" || error?.code === "network-request-failed") {
        message = "Koneksi ke Firebase terputus. Periksa internet lalu coba lagi.";
    } else if (error?.code === "aborted" || error?.code === "deadline-exceeded") {
        message = "Server sedang sibuk. Data hadiah aman; coba ulangi langkah ini.";
    }
    if (hostStatus) hostStatus.textContent = message;
    if (hostMemberName && !selectedMember) hostMemberName.textContent = "Live draw belum siap";
    if (hostMemberRole && !selectedMember) hostMemberRole.textContent = "";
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

async function ensureGiftStock() {
    await runTransaction(db, async transaction => {
        const snapshot = await transaction.get(STOCK_REF);
        if (snapshot.exists()) return;
        transaction.set(STOCK_REF, {
            remaining: { ...INITIAL_STOCK },
            total: 45,
            initializedAt: serverTimestamp(),
            updatedAt: serverTimestamp()
        });
    }, { maxAttempts: 50 });
}

async function refreshHostData() {
    const [membersSnapshot, assignmentsSnapshot] = await Promise.all([
        getDocs(query(collection(db, "users"), where("isActive", "==", true))),
        getDocs(collection(db, "christmasGiftAssignments"))
    ]);

    activeMembers = membersSnapshot.docs.map(snapshot => {
        const profile = snapshot.data();
        return {
            ...profile,
            uid: snapshot.id,
            fullName: profile.fullName || profile.name || profile.username || profile.nim || "STELLARS Star"
        };
    });

    if (activeMembers.length !== 45) {
        throw new Error(`Roster aktif harus berisi tepat 45 akun termasuk Admin dan SuperAdmin. Saat ini ditemukan ${activeMembers.length} akun aktif. Periksa users.isActive sebelum memulai.`);
    }

    const rosterIds = new Set(activeMembers.map(member => member.uid));
    assignedMemberIds = new Set(
        assignmentsSnapshot.docs
            .map(snapshot => snapshot.id)
            .filter(uid => rosterIds.has(uid))
    );

    let stockSnapshot = await getDoc(STOCK_REF);
    if (!stockSnapshot.exists()) {
        await ensureGiftStock();
        stockSnapshot = await getDoc(STOCK_REF);
    }
    if (!stockSnapshot.exists()) throw new Error("Dokumen inventaris hadiah belum berhasil dibuat.");

    currentStock = stockSnapshot.data();
    const remaining = {};
    let calculatedTotal = 0;
    for (const prizeId of Object.keys(INITIAL_STOCK)) {
        const amount = Number(currentStock.remaining?.[prizeId]);
        if (!Number.isInteger(amount) || amount < 0 || amount > INITIAL_STOCK[prizeId]) {
            throw new Error("Jumlah stok hadiah tidak sesuai. Hentikan undian dan hubungi SuperAdmin.");
        }
        remaining[prizeId] = amount;
        calculatedTotal += amount;
    }

    if (Number(currentStock.total) !== calculatedTotal) {
        throw new Error("Total inventaris dan rincian stok tidak cocok. Undian dihentikan agar hadiah tidak terbagi ganda.");
    }

    const unassignedMembers = activeMembers.length - assignedMemberIds.size;
    if (unassignedMembers !== calculatedTotal) {
        throw new Error(`Data belum sinkron: ${unassignedMembers} akun belum mendapat hadiah, tetapi stok mencatat ${calculatedTotal}. Jangan mulai undian sebelum diperiksa.`);
    }

    currentStock.remaining = remaining;
    currentStock.total = calculatedTotal;
    renderHostStats();
}

function roleLabel(role) {
    if (["superAdmin", "super_admin"].includes(role)) return "SuperAdmin";
    if (role === "admin") return "Admin";
    return "Member";
}

async function loadHostDraw() {
    await authReady;
    if (!currentUser) throw new Error("Host harus login ke akun STELLARS terlebih dahulu.");

    const profileSnapshot = await getDoc(doc(db, "users", currentUser.uid));
    if (!profileSnapshot.exists() || profileSnapshot.data().isActive !== true) {
        throw new Error("Profil akun host tidak aktif atau tidak ditemukan.");
    }
    const profile = profileSnapshot.data();
    if (!["superAdmin", "super_admin"].includes(profile.role)) {
        throw new Error("Live Gift Draw hanya dapat dijalankan dari akun SuperAdmin.");
    }
    currentHostProfile = { ...profile, uid: currentUser.uid };

    await ensureGiftStock();
    await refreshHostData();
}

async function drawNextStar() {
    if (giftBusy || !hostPanel) return;
    giftBusy = true;
    if (hostDrawNameButton) hostDrawNameButton.disabled = true;
    if (hostOpenGiftButton) hostOpenGiftButton.hidden = true;

    try {
        await refreshHostData();
        const eligible = activeMembers.filter(member => !assignedMemberIds.has(member.uid));
        if (!eligible.length) {
            if (hostMemberName) hostMemberName.textContent = "Semua hadiah sudah dibagikan!";
            if (hostMemberRole) hostMemberRole.textContent = "45 / 45 Stars";
            renderHostStats();
            return;
        }

        selectedMember = eligible[randomInteger(eligible.length)];
        if (hostPanel) hostPanel.classList.remove("is-name-revealed");
        if (hostMemberName) {
            for (let i = 0; i < 12; i += 1) {
                hostMemberName.textContent = eligible[randomInteger(eligible.length)].fullName;
                await delay(65);
            }
            hostMemberName.textContent = selectedMember.fullName;
        }
        if (hostMemberRole) hostMemberRole.textContent = roleLabel(selectedMember.role);
        if (hostPanel) {
            void hostPanel.offsetWidth;
            hostPanel.classList.add("is-name-revealed");
        }
        if (hostStatus) hostStatus.textContent = "Nama sudah terpilih! Sekarang klik tombol untuk membuka kadonya.";
        if (hostOpenGiftButton) {
            hostOpenGiftButton.hidden = false;
            hostOpenGiftButton.disabled = false;
            hostOpenGiftButton.textContent = "OPEN THIS STAR'S GIFT";
        }
        if (hostDrawNameButton) hostDrawNameButton.hidden = true;
    } catch (error) {
        showGiftError(error);
    } finally {
        giftBusy = false;
        if (hostDrawNameButton) hostDrawNameButton.disabled = false;
    }
}

async function getOrAssignPrize(host, member) {
    const assignmentRef = doc(db, "christmasGiftAssignments", member.uid);
    return runTransaction(db, async transaction => {
        const assignmentSnapshot = await transaction.get(assignmentRef);
        if (assignmentSnapshot.exists()) {
            const savedPrizeId = assignmentSnapshot.data().prizeId;
            if (!PRIZES[savedPrizeId]) throw new Error("Hasil hadiah akun ini tidak dikenali. Hubungi SuperAdmin.");
            return { prizeId: savedPrizeId, alreadyAssigned: true };
        }

        const stockSnapshot = await transaction.get(STOCK_REF);
        if (!stockSnapshot.exists()) throw new Error("Inventaris hadiah belum siap. Muat ulang live draw dan coba lagi.");
        const stock = stockSnapshot.data();
        const remaining = {};
        let availableTotal = 0;
        for (const prizeId of Object.keys(INITIAL_STOCK)) {
            const amount = Number(stock.remaining?.[prizeId]);
            if (!Number.isInteger(amount) || amount < 0 || amount > INITIAL_STOCK[prizeId]) {
                throw new Error("Jumlah stok hadiah tidak valid. Undian dihentikan.");
            }
            remaining[prizeId] = amount;
            availableTotal += amount;
        }
        if (Number(stock.total) !== availableTotal || availableTotal <= 0) {
            throw new Error("Stok hadiah sudah habis atau tidak sinkron.");
        }

        const prizeId = pickPrize(remaining, availableTotal);
        remaining[prizeId] -= 1;
        transaction.update(STOCK_REF, {
            remaining,
            total: availableTotal - 1,
            updatedAt: serverTimestamp(),
            lastAssignmentUid: member.uid,
            lastPrizeId: prizeId,
            lastAssignedBy: host.uid
        });
        transaction.set(assignmentRef, {
            uid: member.uid,
            prizeId,
            createdAt: serverTimestamp(),
            assignedBy: host.uid
        });
        return { prizeId, alreadyAssigned: false };
    }, { maxAttempts: 50 });
}

async function openSelectedGift() {
    if (giftBusy || !selectedMember || !currentHostProfile) return;
    giftBusy = true;
    if (hostOpenGiftButton) hostOpenGiftButton.disabled = true;
    if (hostPanel) hostPanel.hidden = true;
    if (giftResult) giftResult.hidden = true;
    if (giftOpening) {
        giftOpening.hidden = false;
        giftOpening.classList.remove("is-bouncing", "is-exploding");
        void giftOpening.offsetWidth;
        giftOpening.classList.add("is-bouncing");
    }

    const member = selectedMember;
    const animation = playGiftAnimation();
    try {
        const assignment = await getOrAssignPrize(currentHostProfile, member);
        assignedMemberIds.add(member.uid);
        const stockSnapshot = await getDoc(STOCK_REF);
        if (stockSnapshot.exists()) currentStock = stockSnapshot.data();
        await animation;
        displayResult(assignment.prizeId, member.fullName, assignment.alreadyAssigned);
        renderHostStats();
    } catch (error) {
        await animation;
        showGiftError(error);
    } finally {
        giftBusy = false;
        if (hostOpenGiftButton) hostOpenGiftButton.disabled = false;
    }
}

async function advanceHostDraw() {
    if (giftBusy) return;
    if (giftResult) giftResult.hidden = true;
    if (giftOpening) giftOpening.hidden = true;
    if (hostPanel) hostPanel.hidden = false;
    selectedMember = null;
    if (hostMemberName) hostMemberName.textContent = "Siapa Star berikutnya?";
    if (hostMemberRole) hostMemberRole.textContent = "";
    if (hostOpenGiftButton) hostOpenGiftButton.hidden = true;
    if (hostDrawNameButton) {
        hostDrawNameButton.hidden = false;
        hostDrawNameButton.disabled = true;
    }
    if (hostStatus) hostStatus.textContent = "Memeriksa daftar penerima dan sisa hadiah...";
    try {
        await refreshHostData();
    } catch (error) {
        showGiftError(error);
    } finally {
        if (hostDrawNameButton) hostDrawNameButton.disabled = false;
    }
}

async function openChristmasGift() {
    if (giftBusy) return;
    giftBusy = true;
    if (giftButton) giftButton.disabled = true;
    showOverlay();
    if (hostMemberName) hostMemberName.textContent = "Menyiapkan daftar 45 Star...";
    if (hostStatus) hostStatus.textContent = "Memverifikasi roster, hasil undian, dan stok hadiah...";
    try {
        await loadHostDraw();
        const eventComplete = assignedMemberIds.size >= 45;
        if (hostStatus) hostStatus.textContent = eventComplete
            ? "Semua 45 Star sudah mendapatkan hadiah. Selamat Natal!"
            : "Semua siap. Undi nama Star pertama untuk memulai!";
        if (hostMemberName) hostMemberName.textContent = eventComplete
            ? "Semua hadiah sudah dibagikan!"
            : "Siapa Star pertama?";
        if (hostMemberRole) hostMemberRole.textContent = eventComplete
            ? "45 / 45 Stars"
            : "45 akun · termasuk Admin & SuperAdmin";
        if (hostDrawNameButton) {
            hostDrawNameButton.hidden = eventComplete;
            hostDrawNameButton.disabled = false;
        }
    } catch (error) {
        showGiftError(error);
    } finally {
        giftBusy = false;
        if (giftButton) giftButton.disabled = false;
    }
}

if (hostDrawNameButton) hostDrawNameButton.addEventListener("click", drawNextStar);
if (hostOpenGiftButton) hostOpenGiftButton.addEventListener("click", openSelectedGift);
if (closeGiftButton) closeGiftButton.addEventListener("click", advanceHostDraw);
window.addEventListener("keydown", event => {
    if (event.key === "Escape" && giftReveal && !giftReveal.hidden) closeGiftReveal();
});
window.addEventListener("stellars:christmas-gift-open", openChristmasGift);
