/* Show the Delfina birthday spotlight only on her celebration date in Jakarta time. */
(() => {
    const spotlight = document.getElementById("delfinaBirthdaySpotlight");
    if (!spotlight) return;

    const parts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    const today = values.year + "-" + values.month + "-" + values.day;

    if (today === spotlight.dataset.showOn) {
        spotlight.hidden = false;
    }
})();
