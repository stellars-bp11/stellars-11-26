import { getApp, getApps, initializeApp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, query, where, limit, doc, getDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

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
const $ = (id) => document.getElementById(id);

const CLOUDINARY_CLOUD = "b88nrr3l";
const CLOUDINARY_PRESET = "stellars-study-files";
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set([
  "pdf", "ppt", "pptx", "doc", "docx", "xls", "xlsx", "csv", "txt", "rtf",
  "png", "jpg", "jpeg", "webp", "gif"
]);
const IMAGE_EXTENSIONS = new Set(["png", "jpg", "jpeg", "webp", "gif"]);

let currentUser = null;
let currentProfile = null;
let isAdmin = false;
let folders = [];
let activeFolder = null;
let materials = [];

const gate = $("studyGate");
const content = $("studyContent");
const folderHome = $("studyFolderHome");
const workspace = $("studyFolderWorkspace");

function setStatus(element, message, type = "") {
  element.textContent = message || "";
  element.dataset.type = message ? type : "";
}
function showGate(message, title = "Your study space awaits.") {
  gate.hidden = false;
  gate.style.setProperty("display", "grid", "important");
  content.hidden = true;
  content.style.setProperty("display", "none", "important");
  $("studyGateTitle").textContent = title;
  $("studyGateMessage").textContent = message;
}
function emptyState(message) {
  const p = document.createElement("p");
  p.className = "study-empty";
  p.textContent = message;
  return p;
}
function makeButton(label, className, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.textContent = label;
  button.addEventListener("click", handler);
  return button;
}
function formatDate(value) {
  const date = value && typeof value.toDate === "function" ? value.toDate() : null;
  return date
    ? new Intl.DateTimeFormat("id-ID", {
        day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta"
      }).format(date)
    : "Recently";
}
function fileExtension(filename) {
  const parts = String(filename || "").toLowerCase().split(".");
  return parts.length > 1 ? parts.pop() : "";
}
function materialTypeLabel(filename) {
  const ext = fileExtension(filename);
  if (ext === "pdf") return "PDF";
  if (["ppt", "pptx"].includes(ext)) return "Presentation";
  if (["doc", "docx", "rtf", "txt"].includes(ext)) return "Document";
  if (["xls", "xlsx", "csv"].includes(ext)) return "Spreadsheet";
  if (IMAGE_EXTENSIONS.has(ext)) return "Photo / Image";
  return "File";
}

function uploadToCloudinary(file, resourceType, onProgress) {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_PRESET);
    formData.append("tags", "stellars-study");

    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      "https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD + "/" + resourceType + "/upload"
    );
    xhr.timeout = 120000;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };
    xhr.onerror = () => reject(new Error("Network error while uploading to Cloudinary."));
    xhr.ontimeout = () => reject(new Error("Upload timed out. Try a smaller file or a more stable connection."));
    xhr.onload = () => {
      let result;
      try {
        result = JSON.parse(xhr.responseText);
      } catch {
        reject(new Error("Cloudinary returned an unreadable response."));
        return;
      }
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new Error(result?.error?.message || "Cloudinary rejected this file. Check the Study Corner upload preset."));
        return;
      }
      if (!result?.secure_url) {
        reject(new Error("Cloudinary did not return a secure file URL."));
        return;
      }
      resolve(result);
    };
    xhr.send(formData);
  });
}

async function loadFolders() {
  const grid = $("folderGrid");
  grid.replaceChildren(emptyState("Loading shared folders..."));
  try {
    const snapshot = await getDocs(query(collection(db, "studyFolders"), limit(100)));
    folders = snapshot.docs
      .map((item) => ({ id: item.id, data: item.data() }))
      .sort((a, b) => (b.data.createdAt?.toMillis?.() || 0) - (a.data.createdAt?.toMillis?.() || 0));
    renderFolders();
  } catch (error) {
    console.error("Study Corner folder query failed:", error);
    const code = error?.code || "unknown";
    const message = code === "permission-denied"
      ? "Firestore Rules belum mengizinkan folder dibaca. Jalankan firebase deploy --only firestore:rules --project class-web-7241e dari folder repository."
      : "Folder gagal dimuat (" + code + "): " + (error?.message || "Unknown error");
    grid.replaceChildren(emptyState(message));
    $("folderCount").textContent = "Unable to load";
  }
}

function renderFolders() {
  const term = $("folderSearch").value.trim().toLocaleLowerCase("id");
  const filtered = folders.filter(({ data }) => {
    const searchable = [data.title, data.description, data.createdByName].join(" ").toLocaleLowerCase("id");
    return searchable.includes(term);
  });

  $("folderCount").textContent = filtered.length + " folder(s)";
  const grid = $("folderGrid");
  grid.replaceChildren();

  if (!filtered.length) {
    grid.appendChild(emptyState(
      term ? "No folders match your search." : "No folders yet. Create the first shared folder for the class!"
    ));
    return;
  }

  filtered.forEach(({ id, data }) => {
    const card = document.createElement("article");
    card.className = "study-folder-card";

    const head = document.createElement("div");
    head.className = "study-folder-card-head";
    const icon = document.createElement("i");
    icon.className = "bx bxs-folder";
    const date = document.createElement("span");
    date.className = "study-folder-meta";
    date.textContent = formatDate(data.createdAt);
    head.append(icon, date);

    const title = document.createElement("h3");
    title.textContent = data.title || "Untitled folder";
    const description = document.createElement("p");
    description.textContent = data.description || "A shared folder for learning materials.";
    const owner = document.createElement("div");
    owner.className = "study-folder-meta";
    owner.textContent = "Created by " + String(data.createdByName || "STELLARS member");
    const open = makeButton("Open folder  →", "study-open-folder", () => openFolder({ id, data }));

    card.append(head, title, description, owner, open);
    grid.appendChild(card);
  });
}

async function openFolder(folder) {
  activeFolder = folder;
  folderHome.hidden = true;
  workspace.hidden = false;

  $("activeFolderTitle").textContent = folder.data.title || "Shared folder";
  $("activeFolderDescription").textContent = folder.data.description || "Shared learning materials from the STELLARS crew.";
  $("activeFolderMeta").textContent =
    "Created by " + String(folder.data.createdByName || "STELLARS member") +
    " · " + formatDate(folder.data.createdAt);

  $("createNoteForm").reset();
  $("uploadStudyFileForm").reset();
  setStatus($("noteFormStatus"), "");
  setStatus($("fileFormStatus"), "");
  $("studyUploadProgress").hidden = true;
  await loadMaterials();
  history.replaceState(null, "", location.pathname + "#folder");
}

async function loadMaterials() {
  const list = $("studyMaterialList");
  list.replaceChildren(emptyState("Loading folder materials..."));
  const materialQuery = query(
    collection(db, "studyMaterials"),
    where("folderId", "==", activeFolder.id),
    limit(100)
  );
  const snapshot = await getDocs(materialQuery);
  materials = snapshot.docs
    .map((item) => ({ id: item.id, data: item.data() }))
    .sort((a, b) => (b.data.createdAt?.toMillis?.() || 0) - (a.data.createdAt?.toMillis?.() || 0));
  renderMaterials();
}

function renderMaterials() {
  const list = $("studyMaterialList");
  list.replaceChildren();
  $("materialCount").textContent = materials.length + " item(s)";

  if (!materials.length) {
    list.appendChild(emptyState("This folder is still empty. Share a note or upload the first material."));
    return;
  }

  materials.forEach(({ id, data }) => {
    const card = document.createElement("article");
    card.className = "study-material-card";

    const top = document.createElement("div");
    top.className = "study-material-top";
    const kind = document.createElement("span");
    kind.textContent = data.kind === "note" ? "Shared note" : materialTypeLabel(data.fileName);
    const date = document.createElement("span");
    date.textContent = formatDate(data.createdAt);
    top.append(kind, date);

    const title = document.createElement("h4");
    title.textContent = data.title || data.fileName || "Untitled material";
    const description = document.createElement("p");
    description.className = "study-material-description";
    description.textContent =
      (data.description ? data.description + " · " : "") +
      "Shared by " + String(data.createdByName || "STELLARS member");
    card.append(top, title, description);

    if (data.kind === "note") {
      const body = document.createElement("div");
      body.className = "study-note-body";
      body.textContent = data.noteText || "";
      card.appendChild(body);
    } else {
      if (data.fileResourceType === "image") {
        const image = document.createElement("img");
        image.className = "study-material-image";
        image.src = data.fileUrl;
        image.alt = data.fileName || "Shared class image";
        image.loading = "lazy";
        card.appendChild(image);
      }
      const openRow = document.createElement("div");
      openRow.className = "study-material-actions";
      const link = document.createElement("a");
      link.className = "study-material-open";
      link.href = data.fileUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open / download file ↗";
      openRow.appendChild(link);
      card.appendChild(openRow);
    }

    const canRemove = isAdmin ||
      data.createdByUid === currentUser.uid ||
      activeFolder.data.createdByUid === currentUser.uid;

    if (canRemove) {
      let actions = card.querySelector(".study-material-actions");
      if (!actions) {
        actions = document.createElement("div");
        actions.className = "study-material-actions";
        card.appendChild(actions);
      }
      const remove = makeButton("Remove from folder", "study-material-remove", async () => {
        const warning = data.kind === "file"
          ? "This removes the file listing from Study Corner. The original Cloudinary file remains stored and its direct URL may still work. Continue?"
          : "Delete this shared note permanently?";
        if (!confirm(warning)) return;
        remove.disabled = true;
        try {
          await deleteDoc(doc(db, "studyMaterials", id));
          await loadMaterials();
        } catch (error) {
          console.error("Study Corner item removal failed:", error);
          remove.disabled = false;
          alert("Could not remove this item. Check Firestore Rules.");
        }
      });
      actions.appendChild(remove);
    }

    list.appendChild(card);
  });
}

$("folderSearch").addEventListener("input", renderFolders);

$("createFolderForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser) return;
  const title = $("folderName").value.trim();
  const description = $("folderDescription").value.trim();

  if (title.length < 2) {
    setStatus($("folderFormStatus"), "Folder name must contain at least two characters.", "error");
    return;
  }

  const button = $("createFolderButton");
  button.disabled = true;
  setStatus($("folderFormStatus"), "Creating shared folder...");
  try {
    await addDoc(collection(db, "studyFolders"), {
      title,
      description,
      createdByUid: currentUser.uid,
      createdByName: currentProfile.fullName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    $("createFolderForm").reset();
    setStatus($("folderFormStatus"), "Folder created and shared with active STELLARS members.", "success");
    await loadFolders();
  } catch (error) {
    console.error("Study folder creation failed:", error);
    setStatus(
      $("folderFormStatus"),
      error.code === "permission-denied"
        ? "Firestore Rules do not allow this yet. Deploy the latest Rules."
        : "Could not create folder. Please try again.",
      "error"
    );
  } finally {
    button.disabled = false;
  }
});

$("backToFolders").addEventListener("click", () => {
  activeFolder = null;
  workspace.hidden = true;
  folderHome.hidden = false;
  history.replaceState(null, "", location.pathname);
});

$("createNoteForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser || !activeFolder) return;

  const title = $("noteTitle").value.trim();
  const description = $("noteDescription").value.trim();
  const noteText = $("noteBody").value.trim();
  if (title.length < 2 || !noteText) {
    setStatus($("noteFormStatus"), "Add a note title and some note content first.", "error");
    return;
  }

  const button = $("saveNoteButton");
  button.disabled = true;
  setStatus($("noteFormStatus"), "Sharing your note...");
  try {
    await addDoc(collection(db, "studyMaterials"), {
      folderId: activeFolder.id,
      kind: "note",
      title,
      description,
      noteText,
      createdByUid: currentUser.uid,
      createdByName: currentProfile.fullName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    $("createNoteForm").reset();
    setStatus($("noteFormStatus"), "Your note is now shared with active STELLARS members.", "success");
    await loadMaterials();
  } catch (error) {
    console.error("Study note creation failed:", error);
    setStatus(
      $("noteFormStatus"),
      error.code === "permission-denied"
        ? "Firestore Rules do not allow notes yet. Deploy the latest Rules."
        : "Could not share this note. Please try again.",
      "error"
    );
  } finally {
    button.disabled = false;
  }
});

$("uploadStudyFileForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser || !activeFolder) return;

  const file = $("studyFileInput").files?.[0];
  if (!file) {
    setStatus($("fileFormStatus"), "Choose a file first.", "error");
    return;
  }

  const extension = fileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.has(extension)) {
    setStatus($("fileFormStatus"), "This file format is not supported.", "error");
    return;
  }
  if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
    setStatus($("fileFormStatus"), "File must be between 1 byte and 15 MB.", "error");
    return;
  }

  const description = $("studyFileDescription").value.trim();
  const resourceType = IMAGE_EXTENSIONS.has(extension) ? "image" : "raw";
  const button = $("uploadStudyFileButton");
  button.disabled = true;
  $("studyUploadProgress").hidden = false;
  $("studyUploadProgressBar").style.width = "0%";
  $("studyUploadProgressText").textContent = "Uploading 0%";
  setStatus($("fileFormStatus"), "Uploading to shared storage...");

  try {
    const uploaded = await uploadToCloudinary(file, resourceType, (percent) => {
      $("studyUploadProgressBar").style.width = percent + "%";
      $("studyUploadProgressText").textContent = "Uploading " + percent + "%";
    });

    await addDoc(collection(db, "studyMaterials"), {
      folderId: activeFolder.id,
      kind: "file",
      title: file.name,
      description,
      fileUrl: uploaded.secure_url,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      fileSize: file.size,
      fileResourceType: resourceType,
      createdByUid: currentUser.uid,
      createdByName: currentProfile.fullName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    $("uploadStudyFileForm").reset();
    $("studyUploadProgressBar").style.width = "100%";
    $("studyUploadProgressText").textContent = "Upload complete";
    setStatus($("fileFormStatus"), "File uploaded and shared with active STELLARS members.", "success");
    await loadMaterials();
  } catch (error) {
    console.error("Study Corner file upload failed:", error);
    setStatus(
      $("fileFormStatus"),
      error.message || "Upload failed. Check the Cloudinary Study preset and try again.",
      "error"
    );
  } finally {
    button.disabled = false;
  }
});

$("studySignIn").addEventListener("click", () => $("siteAccountLoginButton")?.click());

onAuthStateChanged(auth, async (signedInUser) => {
  currentUser = signedInUser || null;
  currentProfile = null;
  isAdmin = false;

  if (!currentUser) {
    showGate("Sign in with an active STELLARS account to create folders and share materials.");
    return;
  }

  showGate("Checking your STELLARS membership...", "One moment, Star.");
  try {
    const profileSnapshot = await getDoc(doc(db, "users", currentUser.uid));
    if (!profileSnapshot.exists()) {
      showGate("Your STELLARS profile could not be found.", "Account not recognized");
      return;
    }

    currentProfile = profileSnapshot.data() || {};
    const role = String(currentProfile.role || "");
    const allowedRoles = ["student", "admin", "superAdmin", "super_admin"];
    if (currentProfile.isActive !== true || !allowedRoles.includes(role)) {
      showGate("This page is available to active STELLARS members only.", "Member access required");
      return;
    }

    isAdmin = ["admin", "superAdmin", "super_admin"].includes(role);
    gate.hidden = true;
    gate.style.setProperty("display", "none", "important");
    content.hidden = false;
    content.style.removeProperty("display");
    await loadFolders();
  } catch (error) {
    console.error("Study Corner access check failed:", error);
    const reason = error?.code ? error.code + (error.message ? ": " + error.message : "") : (error?.message || "Unknown error");
    showGate("Account verification failed (" + reason + "). Check your connection and Firestore Rules, then refresh.", "Access check unavailable");
  }
});
