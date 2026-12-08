import { initializeApp, getApp, getApps } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, getDocs, limit, where, query } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD3ptwKTkLqFCmvrTVJFooFiVLE63mh83c",
  authDomain: "class-web-7241e.firebaseapp.com",
  projectId: "class-web-7241e",
  storageBucket: "class-web-7241e.firebasestorage.app",
  messagingSenderId: "167560389153",
  appId: "1:167560389153:web:f61f4f821275c48373f960",
  measurementId: "G-DTHTZNT135"
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

const statusElement = document.getElementById("testingStatus");
const countElement = document.getElementById("activeStudentCount");
const searchInput = document.getElementById("studentSearch");
const directoryElement = document.getElementById("studentDirectory");

let activeStudents = [];
let accountDirectoryLoaded = false;
const retryButton = document.getElementById("retryDirectory");

function roleKey(value) {
  return String(value || "").trim().toLowerCase();
}

function setStatus(message, type = "") {
  statusElement.textContent = message;
  statusElement.dataset.type = type;
}

function renderDirectory() {
  const term = String(searchInput.value || "").trim().toLocaleLowerCase("id");
  const filtered = activeStudents.filter(student => {
    const name = String(student.fullName || "").toLocaleLowerCase("id");
    const nim = String(student.nim || "").toLocaleLowerCase("id");
    return !term || name.includes(term) || nim.includes(term);
  });

  directoryElement.replaceChildren();
  if (!filtered.length) {
    const empty = document.createElement("p");
    empty.className = "testing-empty";
    if (!accountDirectoryLoaded) {
      empty.textContent = "Daftar akun belum tersedia. Kolom pencarian bisa digunakan, tetapi hasil akan muncul setelah koneksi Firestore pulih.";
    } else {
      empty.textContent = term ? "Tidak ada akun yang cocok dengan pencarian." : "Belum ada akun mahasiswa aktif.";
    }
    directoryElement.append(empty);
    return;
  }

  filtered.forEach(student => {
    const card = document.createElement("article");
    card.className = "testing-student-card";

    const info = document.createElement("div");
    info.className = "testing-student-info";

    const name = document.createElement("strong");
    name.textContent = student.fullName || "Nama belum tersedia";

    const meta = document.createElement("span");
    meta.textContent = "NIM " + (student.nim || "—");

    info.append(name, meta);

    const action = document.createElement("button");
    action.type = "button";
    action.className = "testing-student-action";
    action.textContent = "Test messages";
    action.addEventListener("click", () => {
      const url = new URL("letters.html", window.location.href);
      url.searchParams.set("testingUid", student.uid);
      window.location.assign(url.toString());
    });

    card.append(info, action);
    directoryElement.append(card);
  });
}

searchInput.disabled = false;
searchInput.addEventListener("input", renderDirectory);

async function loadStudentDirectory(user) {
  accountDirectoryLoaded = false;
  activeStudents = [];
  directoryElement.replaceChildren();
  countElement.textContent = "—";
  if (retryButton) retryButton.hidden = true;

  if (!user) {
    setStatus("Silakan sign in menggunakan akun superadmin untuk memuat daftar akun.", "error");
    const login = document.createElement("a");
    login.href = "index.html?login=1&return=superadmin-testing.html";
    login.className = "testing-student-action";
    login.textContent = "Sign in";
    renderDirectory();
    directoryElement.append(login);
    return;
  }

  try {
    setStatus("Memverifikasi hak akses…");
    const ownProfileSnapshot = await getDoc(doc(db, "users", user.uid));
    const ownProfile = ownProfileSnapshot.exists() ? ownProfileSnapshot.data() || {} : {};
    const ownRole = roleKey(ownProfile.role);
    const isSuperAdmin = ownProfile.isActive === true && ["superadmin", "super_admin"].includes(ownRole);

    if (!isSuperAdmin) {
      setStatus("Akses ditolak. Halaman ini hanya tersedia untuk akun Super Admin yang aktif.", "error");
      return;
    }

    setStatus("Memuat daftar mahasiswa aktif…");
    const rosterSnapshot = await getDocs(query(
      collection(db, "nimIndex"),
      where("isActive", "==", true),
      limit(100)
    ));

    const rosterEntries = rosterSnapshot.docs
      .map(profileDoc => ({
        uid: String(profileDoc.data().uid || ""),
        fullName: String(profileDoc.data().fullName || ""),
        nim: profileDoc.id
      }))
      .filter(member => member.uid && member.nim);

    // nimIndex is the minimal directory. Verify the role before showing an account.
    const verifiedStudents = await Promise.all(rosterEntries.map(async member => {
      const profileSnapshot = await getDoc(doc(db, "users", member.uid));
      if (!profileSnapshot.exists()) return null;
      const profile = profileSnapshot.data() || {};
      if (profile.isActive !== true || roleKey(profile.role) !== "student") return null;
      return {
        uid: member.uid,
        nim: member.nim,
        fullName: String(profile.fullName || member.fullName || "")
      };
    }));

    activeStudents = verifiedStudents
      .filter(member => member && member.fullName)
      .sort((a, b) => a.fullName.localeCompare(b.fullName, "id"));

    accountDirectoryLoaded = true;
    countElement.textContent = String(activeStudents.length);
    renderDirectory();
    setStatus(activeStudents.length + " akun mahasiswa aktif tersedia untuk preview.", "success");
  } catch (error) {
    console.error("Unable to load active STELLARS student accounts:", error);
    setStatus(
      error.code === "permission-denied"
        ? "Firestore menolak daftar akun. Pastikan Rules mengizinkan Super Admin aktif membaca collection users."
        : "Daftar akun belum berhasil dimuat: " + (error.message || "Periksa koneksi lalu coba lagi."),
      "error"
    );
    if (retryButton) retryButton.hidden = false;
    renderDirectory();
  }
}

retryButton?.addEventListener("click", () => loadStudentDirectory(auth.currentUser));
window.addEventListener("online", () => {
  if (auth.currentUser && !accountDirectoryLoaded) loadStudentDirectory(auth.currentUser);
});

onAuthStateChanged(auth, user => loadStudentDirectory(user));
