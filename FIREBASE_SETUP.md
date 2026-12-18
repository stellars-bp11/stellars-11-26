# STELLARS Firebase Setup — Academic Portal

This guide documents the shared sign-in flow and the separation between the
existing STELLARS Library administrator and the Academic Portal accounts.

## Firebase Authentication

1. Open Firebase Console and select project `class-web-7241e`.
2. Confirm Authentication > Sign-in method has Email/Password enabled.
3. The Academic Portal accounts are provisioned through a trusted local
   Firebase Admin SDK process. Do not commit the service-account JSON file,
   private key, roster, or password list to this repository.
4. The visible login username is the user's full name. The site maps it to an
   internal Firebase email alias:
   - Normalize to lowercase.
   - Remove accents.
   - Replace runs of non-alphanumeric characters with a dot.
   - Append `@class-web-7241e.firebaseapp.com`.

For example, `Student Example` becomes
`student.example@class-web-7241e.firebaseapp.com`.

The shared sign-in dialog is available from the account menu on the main
STELLARS pages. After signing in, Firebase's local browser persistence keeps
the session available when navigating between pages. The Academics page reads
the same signed-in session; it does not have a separate login form.

When a visitor opens Academics while signed out, the page shows an access
prompt. Its sign-in link opens the main STELLARS sign-in dialog and returns to
Academics after successful sign-in.

## Library deletion access

The Library uses the same Firebase Authentication session as the main STELLARS
website. There is no separate Library Admin login.

Delete controls are shown only when the signed-in account has an active
`users/{uid}` profile with:

- `role: "superAdmin"`
- `isActive: true`

The `/memories/{memoryId}` Firestore delete rule independently checks that
same active superAdmin role. This allows the provisioned STELLARS superAdmin
accounts to delete memories without relying on the former Library-only UID.

After changing `firestore.rules`, publish the complete rules in Firebase
Console (Firestore Database > Rules). A GitHub commit alone does not deploy
Firestore Rules.

## Academic Results importer

The Academic admin workspace reads `.xlsx`, `.xls`, and `.csv` files with
SheetJS 0.20.3. It can also extract selectable text from PDF files using
Mozilla PDF.js 6.5.438. Scanned/image-only PDFs are not OCR-processed.

The administrator chooses the worksheet and header row, maps the student name
and NIM columns, and reviews dynamically detected assessment columns. Each
selected worksheet is treated as one subject. The importer matches NIMs against
the protected `nimIndex` collection and requires unmatched or invalid rows to
be corrected or excluded before saving.

The uploaded source file stays in the browser. Import metadata is stored under
`uploads`, while subjects, draft assessments, and draft scores are stored in
their respective collections. A saved draft is not visible to students.
Publishing is available to `superAdmin` accounts and admins whose profile has
`canPublish: true`.

This importer uses the existing Academic collections plus a minimal
`publishedImports/{uploadId}` manifest for student visibility. The manifest is
created only after all score and assessment batches are published, and it is
moved to `withdrawing` before a published import is deleted. The updated
`firestore.rules` must be deployed so student queries can read published
manifests and only their own scores scoped to each source import.

## Firestore data schema

The trusted provisioning process creates:

- `users/{firebaseUid}` — profile with `fullName`, `username`, `nim`,
  `role`, and `isActive`.
- `nimIndex/{nim}` — private mapping containing `uid`, `fullName`, and
  `isActive`.

The document ID in `users` must match the Firebase Authentication UID.

See `ACADEMIC_DATA_SCHEMA.md` for the full schema of subjects, assessments,
scores, uploads, and activity logs.

## Publish Firestore rules

1. Open Firestore Database > Rules in Firebase Console.
2. Confirm the project is `class-web-7241e`.
3. Copy the complete contents of `firestore.rules` from this branch.
4. Review it, especially the retained `/memories` rule, then publish.
5. Test the existing Library public memory list and upload flow.
6. Do not add permissive catch-all rules such as `allow read, write: if true`.

Committing `firestore.rules` to GitHub does not publish rules to Firebase.

## Smoke test

1. Open the main STELLARS website.
2. Open the account menu and use **Sign In**.
3. Sign in using the full-name username and password provided by the
   administrator.
4. Navigate to Academics. Confirm that the page recognizes the existing
   session and displays only the signed-in user's own academic view.
5. Sign out, then open Academics again. Confirm it shows the sign-in prompt
   rather than private results.
6. Use the Academics sign-in link. Confirm it opens the main site's sign-in
   dialog and returns to Academics after successful authentication.
7. Confirm students can only read their own published score records.

Use strong, unique passwords where possible. Initial passwords based on
student identifiers are easier to guess and should be replaced with private
passwords before broad distribution.


## STELLARS Radio — Daily Music Diary

The Radio page uses the same Firebase Authentication session and the existing
`users/{uid}` member profile. Active members can read today's song wall.
Each member's submission is stored at:

`radioDays/{YYYY-MM-DD}/songs/{firebaseUid}`

The Firebase UID is the document ID, which limits each member to one current
entry per Jakarta calendar day. Members can edit their own entry until reset.
Artwork lookup uses the public Apple/iTunes Search API; a member may replace
the result with an uploaded image using the existing Cloudinary
`stellar-library` unsigned upload preset (maximum 5 MB). Members may also add
an optional Spotify track or album URL. Song cards load the official Spotify
Embed player only after a visitor chooses **Play here**; playback remains
inside the Radio page, subject to Spotify's availability and account rules.

### Required Firebase deployment

A GitHub Pages publish does not deploy Firestore Rules or Cloud Functions.
The Radio UI may show a permission error until the updated rules are published.

1. In a terminal at the repository root, install the Firebase CLI if it is not
   already installed, then sign in to the Firebase account that owns
   `class-web-7241e`.
2. Run `npm install` inside `functions/`.
3. Publish the complete Firestore rules with `firebase deploy --only firestore:rules`.
4. Deploy the scheduled cleanup with `firebase deploy --only functions:clearExpiredRadioSongs`.

The scheduled function runs at 00:05 Asia/Jakarta and permanently deletes
Radio song documents whose date is earlier than the current Jakarta date.
The page switches to a new, empty date-keyed song wall at 00:00 WIB. The
scheduled function is what physically deletes yesterday's documents; without
deploying it, old submissions stay hidden from the page but remain in
Firestore.

Scheduled Cloud Functions use Cloud Scheduler and may require the Firebase
project to be on the Blaze (pay-as-you-go) plan. Review the billing setup in
Firebase Console before deploying the scheduled cleanup.

## STELLARS Pulse — Daily Random Poll

STELLARS Pulse selects one question and four nominees per Jakarta calendar
day. The daily selection is generated deterministically from the date and
stored once at `pulseDays/{YYYY-MM-DD}`, so every member sees the same
question and A–D candidates. The roster is read from the 45 names shown on
the Crewmates page.

Active members can read today's poll and votes. Each member can create only
one vote document at `pulseDays/{dayKey}/votes/{firebaseUid}`. Poll creation
and vote submission are restricted by Firestore Rules to 09:30–13:00
Asia/Jakarta server time. Votes cannot be changed or deleted after submission.
The Home page reveals the highest-vote nominee(s) after 13:00 WIB; ties are
shown as shared winners.

The poll document is initialized by the first active member who loads Home
during the voting window. Firestore Rules enforce the server-side voting
window even if a browser clock is changed.

After updating `firestore.rules`, deploy the full rules file from the repository
root with:

```bash
firebase deploy --only firestore:rules --project class-web-7241e
```


## Correct a student's NIM after account registration (Spark-compatible)

If a student's NIM was corrected manually in `users/{uid}.nim`, the profile
field alone is not enough: the login email alias, `users.username`,
`nimIndex`, and redeemed activation record must also be synchronized.

Cloud Functions deployment requires the Blaze plan. For a one-time correction
while keeping the project on Spark, use the local Admin SDK script
`functions/repair-student-nim-local.js`. It checks the corrected profile,
the current Auth alias, NIM-index ownership, and the redeemed activation
record before making changes. It then updates the Authentication email alias,
`users.username`, `nimIndex`, and the redeemed activation record. The
Firebase UID and academic score ownership remain unchanged.

A trusted project owner or adult administrator should run this maintenance
script on a secured computer. The service-account JSON key is highly
sensitive: keep it outside the repository, never commit or share it, and
revoke/delete the temporary key after the repair.

1. In Firebase Console, open Project settings > Service accounts and create
   a private key for the Firebase Admin SDK. Save it outside the repository.
2. Open a terminal in the repository's `functions/` directory.
3. Set `GOOGLE_APPLICATION_CREDENTIALS` to the full path of that private key.
   In Git Bash, for example:

   ```bash
   export GOOGLE_APPLICATION_CREDENTIALS="/c/secure-folder/stellars-admin-key.json"
   ```

4. Run the script with the corrected NIM and exact registered student name:

   ```bash
   node repair-student-nim-local.js 202612010118 "Carmella Wibowo Widhianto"
   ```

5. Check the student name, NIM, and detected old NIM values shown by the
   script. Continue only by typing the exact confirmation phrase it requests.
6. After the script reports success, the student signs in using the corrected
   NIM and their existing password.

If a profile, alias, index, or activation-code conflict is reported, stop.
Do not delete or recreate the account, and do not manually alter additional
records until the conflict has been reviewed.


## STELLARS World — Realtime multiplayer setup

STELLARS World uses Firebase Realtime Database for live player presence, not
Firestore movement writes. The page checks the signed-in Firebase profile,
while Realtime Database Rules also require each UID to exist in the
read-only `worldMembers` allowlist. Visitors cannot add their own UID.

### One-time database setup

1. In Firebase Console, open project `class-web-7241e` → **Realtime Database**
   → **Create Database**. Create the default database in **Singapore
   (asia-southeast1)** and choose locked/production rules, not test mode.
2. The expected URL is
   `https://class-web-7241e-default-rtdb.asia-southeast1.firebasedatabase.app`.
   If the console shows a different URL, update `databaseURL` in `world.js`
   to the exact URL shown.
3. Sign in to STELLARS using the active Super Admin account and open
   `world-members-export.html`. Click **Generate member list**, then download
   `stellars-world-members.json`. The file contains only UIDs for active
   class accounts, not names, NIMs, or email addresses.
4. In Realtime Database → **Data**, create/select the top-level
   `worldMembers` node and import the downloaded JSON into that node. Do not
   import the JSON at the database root after World is in use.
5. Pull the latest repository changes in the local clone, then publish the
   Realtime Database Rules:

   ```bash
   firebase deploy --only database --project class-web-7241e
   ```

6. Open `world.html` using two active STELLARS class accounts in separate
   browsers/devices. The header should show **WORLD LIVE** and online player
   count. Walk around and enter the same building to confirm both characters
   appear together.

The rules keep `worldMembers` read-only to clients and let each allowlisted
member write only their own live presence. Regenerate and re-import the
allowlist when membership or activation status changes. A GitHub Pages
publish does not create a Firebase database or publish its Rules. Multiplayer
stays in setup mode until the database exists, the allowlist is imported, and
the deploy command succeeds.

For this first networking stage, live character positions, first names,
profession labels, and building/area are shared. Inventory, crops, coins, and
profession progress remain local to each browser and are not yet a shared
economy.


## STELLARS World — live town chat

The World chat uses the same Realtime Database and active-member allowlist as
multiplayer presence. It stores only the sender UID, first name, message text,
and server timestamp. Messages are limited to 180 characters; the client shows
the latest 40 messages. Members can create messages but cannot edit or delete
messages from the client.

After pulling the latest repository changes, publish the updated database rules:

```bash
firebase deploy --only database --project class-web-7241e
```

The chat becomes available after the member is allowlisted and the Realtime
Database Rules deployment succeeds. GitHub Pages deployment alone does not
publish these rules.


## STELLARS Birthday — homepage wishes

The homepage's featured birthday card can collect short wishes for the
celebration happening today. Wishes are stored in
`birthdayWishes/{MM-DD}/comments`, so the same celebration thread is reused
each year. Active STELLARS members can read and post; comments are limited to
280 characters and cannot be edited or deleted from the client.

After pulling the latest changes, publish the updated Firestore Rules:

```bash
firebase deploy --only firestore:rules --project class-web-7241e
```

The homepage feature is published by GitHub Pages, but posting and reading
wishes requires the new Firestore Rules to be deployed separately.




## STELLARS Study Corner — shared folders, notes, and files

The separate page is `study-corner.html`. Every active STELLARS member can create shared folders, write notes, and add learning materials inside any folder. Active members can read all folders and materials. A member can remove their own material listing; folder deletion is disabled to prevent orphaned content.

Folder metadata and note text are stored in Firestore (`studyFolders` and `studyMaterials`). Photos and document files are uploaded to Cloudinary; Firestore stores their metadata and secure URL. The page accepts PDF, PPT/PPTX, DOC/DOCX, XLS/XLSX, CSV, TXT, RTF, PNG, JPG/JPEG, WEBP, and GIF files up to 15 MB.

### One-time Cloudinary preset setup

Create a separate unsigned upload preset:

1. Cloudinary Console → Settings → Upload → Upload presets.
2. Create a preset named `stellars-study-files`.
3. Set signing mode to **Unsigned**.
4. Restrict allowed formats to `pdf,ppt,pptx,doc,docx,xls,xlsx,csv,txt,rtf,png,jpg,jpeg,webp,gif`.
5. Enable **Disallow public ID** if available.
6. Save and test one image plus one PDF/PPT file.

The code uses cloud name `b88nrr3l`. Never put the Cloudinary API Secret in website code. Unsigned preset names are visible in client-side code and can be invoked outside the website; restrict allowed formats and monitor Cloudinary usage. The 15 MB limit is checked in the browser. Cloudinary upload presets do not provide a per-preset file-size limit, so set account-level usage limits too. Study files use public delivery URLs: anyone who obtains a link may open it. Do not upload grades, personal IDs, or confidential documents. Proper authenticated/signed uploads and private downloads require a trusted backend.

After pulling the latest changes, deploy Firestore Rules from the repository root:

```bash
firebase deploy --only firestore:rules --project class-web-7241e
```

## STELLARS Suggestion Box

The separate page is `suggestion-box.html`. Active members can send private suggestions and track their own status and admin response. Admins can review the inbox, change status, reply, and delete submissions. The anonymous display option hides the sender's name in the admin interface while the authenticated UID remains stored for moderation; it is pseudonymous, not fully untraceable.

## Christmas Gift Draw — one-device live event

The Home page contains the Christmas gift that unlocks on **18 December 2026
at 12:00 WIB**. The event is designed to run from one signed-in SuperAdmin
device, with the browser mirrored to the room's screen.

The host flow is sequential:

1. The host opens **Start Live Gift Draw**.
2. The website loads all 45 active account profiles from `users`, including
   student, Admin, and SuperAdmin accounts. It stops if the active roster is
   not exactly 45 accounts.
3. The host clicks **Undi Nama Star**. One account that has not received a
   gift is selected randomly.
4. The selected name appears on the shared screen. The host clicks
   **Open This Star's Gift**.
5. The gift animation plays, a random remaining prize is assigned, and the
   recipient's name plus the matching prize photo appears.
6. The host clicks **Draw Next Star** and repeats until all 45 accounts have
   a saved result.

The inventory starts with exactly 45 prizes:

- 20 building-brick / LEGO gifts
- 20 snack hampers
- 2 Indomie bundles (5 packs per bundle)
- 2 storage boxes
- 1 jumbo pencil

Each result is saved in
`christmasGiftAssignments/{recipientUid}`, with the recipient UID, prize ID,
timestamp, and the SuperAdmin host UID. The inventory decrement and assignment
are written in the same Firestore transaction. A recipient cannot be selected
again after receiving a gift. The host can refresh the page and continue:
completed assignments remain saved and are removed from the remaining name
pool.

**Required before the live event:** publish the updated complete
`firestore.rules` file to Firebase Console > Firestore Database > Rules, or
run the following from the repository root using the authorised Firebase CLI
session:

```bash
firebase deploy --only firestore:rules --project class-web-7241e
```

A successful GitHub Pages deployment does not publish Firestore Rules. The
live draw is intended to be operated by a signed-in `superAdmin` or
`super_admin` account. Student and Admin accounts are included as recipients
when their `users/{uid}` profiles have `isActive: true`.

## Local Christmas Live Draw testing (safe preview)

The Home page unlocks immediately on `localhost`. Localhost uses the
`demo-stellars-gifts` Firebase Emulator project only; it does not connect to
the production account or prize inventory.

For a full local rehearsal, the emulator needs:
- one test Authentication user whose `users/{UID}` profile has role
  `superAdmin` (or `super_admin`) and `isActive: true`;
- 45 active test `users/{UID}` profile documents in total, including the
  host profile, so the roster check matches the live event.

Do not change a production user's role for local testing. Create the test
profiles only in the emulator. The current one-account test setup is enough to
check that Authentication works, but it is not enough to pass the 45-member
live-draw roster check.

From the repository root:

1. Start the local Auth and Firestore emulators:
   `firebase emulators:start --only auth,firestore --project demo-stellars-gifts`
2. In another terminal, start a local static web server:
   `python -m http.server 5500`
3. Open `http://127.0.0.1:5500/` and the Emulator Suite UI at
   `http://127.0.0.1:4000`.
4. Create a test Authentication account and an active `users/{UID}` profile
   with role `superAdmin`.
5. Create 44 additional active mock `users/{UID}` profiles in the emulator.
   They do not need Authentication accounts because the host assigns the
   prizes to their profile UIDs.
6. Run the live draw from the local Home page. All test data remains in the
   emulator.

Restarting the emulators clears their in-memory data unless import/export is
configured. Never remove the localhost emulator connections or test the draw
against the real 45-prize inventory.
