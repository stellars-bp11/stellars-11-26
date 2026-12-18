import { initializeApp, getApp, getApps } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js";
import {
    getFirestore, collection, getDocs, doc, getDoc,
    addDoc, deleteDoc, onSnapshot, query, orderBy, limit, serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js";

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

(function () {
    const FALLBACK = "images/placeholder.jpg";
    const WISHES_LIMIT = 20;
    const WISHES_MAX_LENGTH = 280;
    let currentMember = null;
    let unsubscribeBirthdayWishes = null;

    const PHOTO_ALIASES = {
        "anita lestari elisabet siregar": "anita lestari elisabet",
        "nicke mega amelia truono": "nicke mega amelia trijono",
        "chairine aretha nathania chung": "chairine aretha nathania",
        "mareshah majesty wales": "maresha majesty wales",
        "kim danniel": "danniel"
    };

    function normalizeName(value) {
        return String(value || "").toLocaleLowerCase("id-ID").replace(/[^a-z0-9]+/g, " ").trim();
    }

    function parseMonthDay(value) {
        const parts = String(value || "").split("-");
        if (parts.length !== 2 || parts.some(part => !/^\d{2}$/.test(part))) return null;
        const month = Number(parts[0]) - 1;
        const day = Number(parts[1]);
        const check = new Date(2000, month, day);
        if (check.getMonth() !== month || check.getDate() !== day) return null;
        return { month, day };
    }

    function isLeapYear(year) {
        return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    }

    function birthdayDateForYear(birthday, year) {
        if (birthday.month === 1 && birthday.day === 29 && !isLeapYear(year)) return new Date(year, 2, 1);
        return new Date(year, birthday.month, birthday.day);
    }

    function nextBirthday(birthday, now) {
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        let date = birthdayDateForYear(birthday, today.getFullYear());
        if (date < today) date = birthdayDateForYear(birthday, today.getFullYear() + 1);
        return {
            date,
            days: Math.round((date - today) / 86400000),
            observedLeapDay: birthday.month === 1 && birthday.day === 29 && !isLeapYear(date.getFullYear())
        };
    }

    function dateLabel(next) {
        const label = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long" }).format(next.date);
        return next.observedLeapDay ? label + " (29 Februari)" : label;
    }

    function resolveAssetPath(path, baseUrl) {
        try { return new URL(path || FALLBACK, baseUrl).href; }
        catch (error) { console.warn("STELLARS Birthday: Could not resolve image path:", error); return FALLBACK; }
    }

    async function loadCrewPhotos() {
        const primaryCrewUrl = new URL("crewmates.html", document.baseURI).href;
        const archiveCrewUrl = new URL("crewmates-cawu-1.html", document.baseURI).href;
        const photos = new Map();
        let fallbackBaseUrl = primaryCrewUrl;

        // Cawu 2 is a Coming Soon page; Cawu 1 holds the published member portraits.
        // Read both pages so birthday cards can still resolve archive-member photos.
        const pages = [primaryCrewUrl, archiveCrewUrl];
        const results = await Promise.allSettled(pages.map(url =>
            fetch(url, { cache: "force-cache" })
        ));

        results.forEach((result, index) => {
            if (result.status !== "fulfilled" || !result.value.ok) return;
            const response = result.value;
            const pageUrl = response.url || pages[index];
            if (index === 0) fallbackBaseUrl = pageUrl;

            // Fetch body text asynchronously below; failures remain non-fatal.
            result.value.text().then(markup => {
                const parsed = new DOMParser().parseFromString(markup, "text/html");
                parsed.querySelectorAll(".crew-card, .crewmate-card").forEach(card => {
                    const name = card.querySelector(".crew-info h3, .crewmate-info h3")?.textContent?.trim();
                    const image = card.querySelector(".crew-photo img, .crewmate-photo img")?.getAttribute("src");
                    if (name && image) photos.set(normalizeName(name), resolveAssetPath(image, pageUrl));
                });
            }).catch(error => {
                console.warn("STELLARS Birthday: Could not read a crew photo page.", error);
            });
        });

        // Wait for each page's markup to populate the map before returning.
        await Promise.all(results.map(async (result) => {
            if (result.status !== "fulfilled" || !result.value.ok) return;
            try {
                const pageUrl = result.value.url || (result.value.url === archiveCrewUrl ? archiveCrewUrl : primaryCrewUrl);
                const markup = await result.value.clone().text();
                const parsed = new DOMParser().parseFromString(markup, "text/html");
                parsed.querySelectorAll(".crew-card, .crewmate-card").forEach(card => {
                    const name = card.querySelector(".crew-info h3, .crewmate-info h3")?.textContent?.trim();
                    const image = card.querySelector(".crew-photo img, .crewmate-photo img")?.getAttribute("src");
                    if (name && image) photos.set(normalizeName(name), resolveAssetPath(image, pageUrl));
                });
            } catch (error) {
                console.warn("STELLARS Birthday: Crew photos unavailable; using fallback portraits.", error);
            }
        }));

        return { photos, fallbackImage: resolveAssetPath(FALLBACK, fallbackBaseUrl) };
    }

    function makePerson(record, photos, fallbackImage) {
        const name = String(record.fullName || "").trim();
        const birthday = parseMonthDay(record.birthMonthDay);
        if (!name || !birthday) return null;
        const key = normalizeName(name);
        return {
            name,
            birthday,
            memberId: String(record.id || ""),
            image: photos.get(key) || photos.get(PHOTO_ALIASES[key] || key) || fallbackImage,
            fallbackImage
        };
    }

    function makeUpcoming(records, photos, fallbackImage, now = new Date()) {
        return records.map(record => {
            const person = makePerson(record, photos, fallbackImage);
            return person ? { person, next: nextBirthday(person.birthday, now) } : null;
        }).filter(Boolean).sort((a, b) =>
            a.next.date - b.next.date || a.person.name.localeCompare(b.person.name)
        );
    }

    function showEmpty(container, message) {
        if (!container) return;
        const empty = document.createElement("div");
        empty.className = "birthday-directory-state";
        empty.textContent = message;
        container.replaceChildren(empty);
    }

    function makeCountdownUnit(units, key, label) {
        const unit = document.createElement("div");
        unit.className = "birthday-countdown-unit";
        const value = document.createElement("strong");
        value.dataset.countdownUnit = key;
        value.textContent = "00";
        const caption = document.createElement("small");
        caption.textContent = label;
        unit.append(value, caption);
        units.append(unit);
    }

    function setHomeBirthdayPresentation(isToday, count = 1) {
        const section = document.getElementById("birthdayHomeSection");
        if (!section) return;
        section.classList.toggle("has-birthday-today", isToday);

        const kicker = section.querySelector(".birthday-home-heading .home-section-kicker");
        const title = section.querySelector("#birthday-home-title");
        const description = section.querySelector(".birthday-home-heading p");
        const link = section.querySelector(".birthday-home-link");

        if (kicker) kicker.textContent = isToday ? "TODAY'S CELEBRATION" : "A LITTLE CELEBRATION AHEAD";
        if (title) {
            const emphasis = document.createElement("em");
            emphasis.textContent = isToday
                ? (count > 1 ? "Birthday Stars!" : "Birthday Star!")
                : "Birthday";
            title.replaceChildren(
                document.createTextNode(isToday ? "Today's " : "Upcoming "),
                emphasis
            );
        }
        if (description) {
            description.textContent = isToday
                ? "Someone in our STELLARS crew is celebrating today. Let's make their day shine a little brighter!"
                : "Every star deserves a little moment in the spotlight.";
        }
        if (link) {
            link.href = isToday ? "#birthdayWishForm" : "birthday.html";
            link.innerHTML = isToday
                ? 'Write a birthday wish <i class="bx bx-right-arrow-alt" aria-hidden="true"></i>'
                : 'See all birthdays <i class="bx bx-right-arrow-alt" aria-hidden="true"></i>';
        }
    }

    function formatWishTime(timestamp) {
        const date = timestamp?.toDate ? timestamp.toDate() : timestamp instanceof Date ? timestamp : null;
        if (!date || Number.isNaN(date.getTime())) return "just now";
        return new Intl.DateTimeFormat("en-GB", {
            timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false
        }).format(date) + " WIB";
    }

    function renderBirthdayWishes(list, snapshot, monthDay) {
        list.replaceChildren();
        if (snapshot.empty) {
            const empty = document.createElement("p");
            empty.className = "birthday-wishes-empty";
            empty.textContent = "No wishes yet. Be the first to make their day! ✨";
            list.append(empty);
            return;
        }

        snapshot.docs.forEach(item => {
            const wish = item.data() || {};
            const message = document.createElement("article");
            message.className = "birthday-wish-message";
            const meta = document.createElement("div");
            meta.className = "birthday-wish-meta";
            const author = document.createElement("strong");
            author.textContent = String(wish.displayName || "STELLARS Member").slice(0, 100);
            const time = document.createElement("time");
            time.textContent = formatWishTime(wish.createdAt);
            meta.append(author, time);
            const text = document.createElement("p");
            text.textContent = String(wish.text || "").slice(0, WISHES_MAX_LENGTH);
            message.append(meta, text);

            // Members can remove only the wishes posted from their own account.
            if (currentMember?.uid && wish.uid === currentMember.uid) {
                const remove = document.createElement("button");
                remove.type = "button";
                remove.className = "birthday-wish-delete";
                remove.textContent = "Delete";
                remove.setAttribute("aria-label", "Delete your birthday wish");
                remove.addEventListener("click", async () => {
                    if (!currentMember?.uid || wish.uid !== currentMember.uid || remove.disabled) return;
                    if (!window.confirm("Delete your birthday wish? This cannot be undone.")) return;
                    remove.disabled = true;
                    remove.textContent = "Deleting…";
                    try {
                        await deleteDoc(doc(db, "birthdayWishes", monthDay, "comments", item.id));
                    } catch (error) {
                        console.error("STELLARS Birthday: Could not delete birthday wish.", error);
                        remove.disabled = false;
                        remove.textContent = "Delete";
                        statusForWishDelete(
                            list,
                            error?.code === "permission-denied"
                                ? "You can only delete wishes posted by your own account."
                                : "The wish could not be deleted. Please try again."
                        );
                    }
                });
                message.append(remove);
            }
            list.append(message);
        });
    }

    function statusForWishDelete(list, message) {
        const panel = list.closest(".birthday-wishes-panel");
        const status = panel?.querySelector(".birthday-wishes-status");
        if (status) status.textContent = message;
    }

    function stopBirthdayWishes() {
        if (unsubscribeBirthdayWishes) {
            unsubscribeBirthdayWishes();
            unsubscribeBirthdayWishes = null;
        }
    }

    function attachBirthdayWishes(monthDay, section) {
        stopBirthdayWishes();
        const list = section.querySelector(".birthday-wishes-list");
        const status = section.querySelector(".birthday-wishes-status");
        const input = section.querySelector("textarea");
        const form = section.querySelector("form");
        const submit = section.querySelector("button[type='submit']");
        const counter = section.querySelector(".birthday-wishes-counter");

        const updateAvailability = () => {
            const allowed = Boolean(currentMember?.uid && currentMember?.displayName);
            input.disabled = !allowed;
            submit.disabled = !allowed;
            if (!allowed) status.textContent = "Sign in with an active STELLARS account to leave a wish.";
        };
        updateAvailability();

        input.addEventListener("input", () => {
            counter.textContent = input.value.length + "/" + WISHES_MAX_LENGTH;
        });

        form.addEventListener("submit", async event => {
            event.preventDefault();
            const text = String(input.value || "").trim();
            if (!currentMember?.uid || !currentMember?.displayName || !text || text.length > WISHES_MAX_LENGTH || submit.disabled) return;

            submit.disabled = true;
            input.disabled = true;
            status.textContent = "Sending your wish…";
            try {
                await addDoc(collection(db, "birthdayWishes", monthDay, "comments"), {
                    uid: currentMember.uid,
                    displayName: currentMember.displayName,
                    text,
                    createdAt: serverTimestamp()
                });
                input.value = "";
                counter.textContent = "0/" + WISHES_MAX_LENGTH;
                status.textContent = "Your birthday wish has been shared. ✨";
            } catch (error) {
                console.error("STELLARS Birthday: Could not send birthday wish.", error);
                status.textContent = error?.code === "permission-denied"
                    ? "Could not send yet. The latest Firestore Rules need to be deployed."
                    : "Your wish couldn't be sent. Please try again.";
            } finally {
                input.disabled = !(currentMember?.uid && currentMember?.displayName);
                submit.disabled = input.disabled;
            }
        });

        status.textContent = "Loading wishes…";
        const wishesQuery = query(
            collection(db, "birthdayWishes", monthDay, "comments"),
            orderBy("createdAt", "desc"),
            limit(WISHES_LIMIT)
        );
        unsubscribeBirthdayWishes = onSnapshot(wishesQuery, snapshot => {
            renderBirthdayWishes(list, snapshot, monthDay);
            const total = snapshot.size;
            status.textContent = total
                ? total + (total === 1 ? " wish from the crew" : " wishes from the crew")
                : "Be the first to leave a wish";
        }, error => {
            console.error("STELLARS Birthday: Could not load birthday wishes.", error);
            list.replaceChildren();
            const notice = document.createElement("p");
            notice.className = "birthday-wishes-empty";
            notice.textContent = error?.code === "permission-denied"
                ? "Birthday wishes are waiting for the latest Firestore Rules to be deployed."
                : "Birthday wishes could not be loaded. Please refresh the page.";
            list.append(notice);
        });
    }

    function createPreviewCard(person, next, sameDayPeople) {
        const birthdayIsToday = next.days === 0;
        const article = document.createElement("article");
        article.className = "birthday-preview-card" + (birthdayIsToday ? " is-birthday-today" : "");
        const photoGroup = document.createElement("div");
        photoGroup.className = "birthday-preview-people " + (sameDayPeople.length > 1 ? "is-shared" : "is-single");

        sameDayPeople.forEach(member => {
            const figure = document.createElement("figure");
            figure.className = "birthday-preview-person";
            const img = document.createElement("img");
            img.src = member.image;
            img.alt = member.name;
            img.loading = "lazy";
            img.onerror = function () { this.onerror = null; this.src = member.fallbackImage || FALLBACK; };
            const caption = document.createElement("figcaption");
            caption.textContent = member.name;
            figure.append(img, caption);
            photoGroup.append(figure);
        });

        if (birthdayIsToday) {
            const photoBadge = document.createElement("span");
            photoBadge.className = "birthday-preview-photo-badge";
            photoBadge.textContent = "✦ TODAY'S STAR ✦";
            photoGroup.append(photoBadge);
        }

        const copy = document.createElement("div");
        copy.className = "birthday-preview-copy";
        const celebration = document.createElement("div");
        celebration.className = "birthday-preview-celebration";
        celebration.textContent = birthdayIsToday ? "🎉 HAPPY BIRTHDAY! 🎂" : "";
        celebration.hidden = !birthdayIsToday;
        const kicker = document.createElement("span");
        kicker.className = "birthday-preview-kicker";
        kicker.textContent = sameDayPeople.length > 1
            ? "SHARED BIRTHDAY · " + sameDayPeople.length + " STARS"
            : "NEXT UP IN THE CONSTELLATION";
        const name = document.createElement("h3");
        name.className = "birthday-preview-name";
        name.textContent = sameDayPeople.length > 1 ? sameDayPeople.map(x => x.name).join(" & ") : person.name;
        const date = document.createElement("p");
        date.className = "birthday-preview-date";
        const cakeIcon = document.createElement("i");
        cakeIcon.className = "bx bx-cake";
        cakeIcon.setAttribute("aria-hidden", "true");
        date.append(cakeIcon, document.createTextNode(" " + dateLabel(next)));

        const countdown = document.createElement("div");
        countdown.className = "birthday-preview-countdown";
        const countdownLabel = document.createElement("span");
        countdownLabel.className = "birthday-countdown-label";
        countdownLabel.textContent = "COUNTDOWN TO THE BIG DAY";
        const units = document.createElement("div");
        units.className = "birthday-countdown-units";
        makeCountdownUnit(units, "days", "DAYS");
        makeCountdownUnit(units, "hours", "HOURS");
        makeCountdownUnit(units, "minutes", "MINUTES");
        makeCountdownUnit(units, "seconds", "SECONDS");
        countdown.append(countdownLabel, units);

        function updateCountdown() {
            const difference = next.date.getTime() - Date.now();
            if (next.days === 0 || difference <= 0) {
                countdownLabel.textContent = "TODAY, THE STARS CELEBRATE YOU!";
                units.hidden = true;
                article.classList.add("is-birthday-today");
                celebration.hidden = false;
                setHomeBirthdayPresentation(true, sameDayPeople.length);
                return false;
            }
            const totalSeconds = Math.floor(difference / 1000);
            const values = {
                days: Math.floor(totalSeconds / 86400),
                hours: Math.floor((totalSeconds % 86400) / 3600),
                minutes: Math.floor((totalSeconds % 3600) / 60),
                seconds: totalSeconds % 60
            };
            Object.entries(values).forEach(([key, value]) => {
                const target = units.querySelector('[data-countdown-unit="' + key + '"]');
                if (target) target.textContent = String(value).padStart(2, "0");
            });
            return true;
        }
        copy.append(celebration, kicker, name, date, countdown);
        article.append(photoGroup, copy);

        if (birthdayIsToday) {
            const birthdayMonthDay = String(next.date.getMonth() + 1).padStart(2, "0") +
                "-" + String(next.date.getDate()).padStart(2, "0");
            const wishes = document.createElement("section");
            wishes.className = "birthday-wishes-panel";
            wishes.setAttribute("aria-label", "Birthday wishes from the STELLARS crew");

            const wishesHeading = document.createElement("div");
            wishesHeading.className = "birthday-wishes-heading";
            const wishesTitle = document.createElement("h4");
            wishesTitle.textContent = "💌 Leave a little birthday wish";
            const wishesStatus = document.createElement("span");
            wishesStatus.className = "birthday-wishes-status";
            wishesHeading.append(wishesTitle, wishesStatus);

            const wishesForm = document.createElement("form");
            wishesForm.className = "birthday-wishes-form";
            wishesForm.id = "birthdayWishForm";
            const wishesInput = document.createElement("textarea");
            wishesInput.rows = 2;
            wishesInput.maxLength = WISHES_MAX_LENGTH;
            wishesInput.placeholder = "Write something kind for today's birthday star…";
            wishesInput.setAttribute("aria-label", "Your birthday wish");
            wishesInput.required = true;
            const formFooter = document.createElement("div");
            formFooter.className = "birthday-wishes-form-footer";
            const counter = document.createElement("small");
            counter.className = "birthday-wishes-counter";
            counter.textContent = "0/" + WISHES_MAX_LENGTH;
            const sendButton = document.createElement("button");
            sendButton.type = "submit";
            sendButton.textContent = "Send wish ↗";
            formFooter.append(counter, sendButton);
            wishesForm.append(wishesInput, formFooter);

            const wishesList = document.createElement("div");
            wishesList.className = "birthday-wishes-list";
            wishesList.setAttribute("aria-live", "polite");
            wishes.append(wishesHeading, wishesForm, wishesList);
            article.append(wishes);
            attachBirthdayWishes(birthdayMonthDay, wishes);
        }
        if (updateCountdown()) {
            const intervalId = window.setInterval(() => {
                if (!updateCountdown()) window.clearInterval(intervalId);
            }, 1000);
        }
        return article;
    }

    function personCard(person, next) {
        const article = document.createElement("article");
        article.className = "birthday-person-card";
        const img = document.createElement("img");
        img.src = person.image;
        img.alt = person.name;
        img.loading = "lazy";
        img.onerror = function () { this.onerror = null; this.src = person.fallbackImage || FALLBACK; };
        img.className = "birthday-person-photo";

        const copy = document.createElement("div");
        copy.className = "birthday-person-info";
        const date = document.createElement("span");
        date.className = "birthday-person-date";
        const cakeIcon = document.createElement("i");
        cakeIcon.className = "bx bx-cake";
        cakeIcon.setAttribute("aria-hidden", "true");
        date.append(cakeIcon, document.createTextNode(" " + dateLabel(next)));

        const name = document.createElement("h3");
        name.textContent = person.name;
        const countdown = document.createElement("p");
        countdown.textContent = next.days === 0 ? "Today is their day!"
            : next.days === 1 ? "Coming up tomorrow" : "In " + next.days + " days";
        copy.append(date, name, countdown);
        article.append(img, copy);
        return article;
    }

    function renderPreview(upcoming, container) {
        if (!container) return;
        if (!upcoming.length) {
            setHomeBirthdayPresentation(false);
            return showEmpty(container, "Upcoming birthday details are being updated.");
        }
        const soonestDate = upcoming[0].next.date.getTime();
        const sameDay = upcoming.filter(item => item.next.date.getTime() === soonestDate).map(item => item.person);
        setHomeBirthdayPresentation(upcoming[0].next.days === 0, sameDay.length);
        container.replaceChildren(createPreviewCard(upcoming[0].person, upcoming[0].next, sameDay));
    }

    function renderDirectory(upcoming, directory, count) {
        if (!directory) return;
        if (count) count.textContent = upcoming.length + " crew birthdays";
        if (!upcoming.length) return showEmpty(directory, "Birthday details are being prepared.");
        directory.replaceChildren(...upcoming.map(item => personCard(item.person, item.next)));
    }


    async function readPrivateDirectory(photos, fallbackImage) {
        const snapshot = await getDocs(collection(db, "birthdayDirectory"));
        return makeUpcoming(snapshot.docs.map(item => ({ id: item.id, ...(item.data() || {}) })), photos, fallbackImage);
    }

    async function isActiveMember(user) {
        if (!user) return null;
        try {
            const profile = await getDoc(doc(db, "users", user.uid));
            if (!profile.exists()) return null;
            const data = profile.data() || {};
            const active = data.isActive === true &&
                ["student", "member", "admin", "superAdmin", "super_admin"].includes(data.role);
            if (!active) return null;
            return {
                uid: user.uid,
                displayName: String(data.fullName || "").trim()
            };
        } catch (error) {
            console.warn("STELLARS Birthday: Could not verify member status.", error);
            return null;
        }
    }

    async function init() {
        const homeSection = document.getElementById("birthdayHomeSection");
        const homePreview = document.getElementById("birthdayPreview");
        const birthdayMain = document.getElementById("birthdayMain");
        const accessNotice = document.getElementById("birthdayAccessNotice");
        const directory = document.getElementById("birthdayDirectory");
        const count = document.getElementById("birthdayCount");
        if (!homeSection && !birthdayMain && !directory) return;

        // All Birthday content starts hidden. It is revealed only after the
        // signed-in profile is confirmed as an active class account.
        if (homeSection) homeSection.hidden = true;
        if (birthdayMain) birthdayMain.hidden = true;
        if (accessNotice) accessNotice.hidden = true;

        onAuthStateChanged(auth, async user => {
            stopBirthdayWishes();
            currentMember = await isActiveMember(user);

            if (!currentMember) {
                if (homeSection) homeSection.hidden = true;
                if (birthdayMain) birthdayMain.hidden = true;
                if (accessNotice) accessNotice.hidden = false;
                return;
            }

            if (accessNotice) accessNotice.hidden = true;
            if (homeSection) homeSection.hidden = false;
            if (birthdayMain) birthdayMain.hidden = false;

            const { photos, fallbackImage } = await loadCrewPhotos();
            try {
                const upcoming = await readPrivateDirectory(photos, fallbackImage);
                renderDirectory(upcoming, directory, count);
                renderPreview(upcoming, homePreview);
            } catch (error) {
                console.error("STELLARS Birthday: Could not load the private directory.", error);
                showEmpty(directory, "The birthday calendar could not be loaded. Please refresh the page.");
                showEmpty(homePreview, "Upcoming birthdays could not be loaded.");
            }
        });
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
    else init();
})();
