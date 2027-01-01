# RemodelHQ

Plan, budget and document a home remodel: rooms, projects, photos, costs,
purchases and contractors in one private workspace.

A static single-page app with no build step and no server of its own. Data
lives in Firebase (free Spark plan), and every access decision is enforced by
Firestore security rules rather than by the interface.

**Status: v0.8.3 — Milestone 4 in progress, plus Inspirations and contractor links.** Sign-in, workspaces,
roles, invitations, rooms, projects with phases and tasks, and now photos and
an idea library. Budgets, the product registry and contractor sharing arrive
in later milestones (see the roadmap below).

---

## What it does today

- **Google sign-in.** Whoever creates a workspace owns it — no account is
  hard-coded anywhere, so anyone can run their own remodel in their own copy.
- **Workspaces.** One workspace holds one property. A person can belong to
  several and switch between them.
- **Roles.** Owner, Admin, Editor, Viewer and Accountant, each with a
  described set of powers. The owner cannot be demoted or removed, and no
  second owner can be created by accident.
- **Invitations.** Invite a collaborator by email address with a role and a
  14-day expiry. They sign in with that Google account and the invitation is
  waiting for them. Invitations can be revoked at any time.
- **Rooms.** Add the areas of the property, with type, dimensions, ceiling
  height and notes. A starter layout for a two-bedroom, two-bathroom condo is
  one click. Everything else is organized by room.
- **Projects.** Title, room, status, priority, planned dates, completion and
  tags. Twelve statuses from Idea through to Complete, in a **list** view with
  sortable, choosable columns or a **board** grouped into five lanes. Filter
  by room, status, priority or tag, or search across everything.
- **Phases and tasks.** Break a project into phases, add tasks with due dates
  and priorities, tick them off. Overdue tasks are called out.
- **Private notes.** Per project, stored in a separate collection that
  contractor access can never reach and the accountant role cannot read.
- **History.** An append-only activity log, shown per project and on the
  dashboard. Nobody can rewrite or delete it while the workspace exists,
  including the owner. It goes only when the owner deletes the whole workspace.
- **Dashboard.** Overall completion, active projects, blocked work needing
  attention, overdue tasks and recent activity.
- **Photos.** Multi-file upload (the camera, on a phone), sorted into before,
  in progress, after, inspiration, damage, receipts and plans. Grid, timeline
  by month, and a side-by-side before/after comparison per room. Filter by
  room, project or type.
- **Budget.** Each money event is recorded on its own: an estimate, a
  commitment, an invoice, a payment, an outright purchase, a refund or a
  credit. Approved budgets are set per project, and the totals show committed
  versus paid versus outstanding, per project and overall, with upcoming
  payments called out.
- **Inspirations.** Room by room: a photo of the room as it is, next to
  AI-made versions of how it could look, compared with a slider. The app writes
  the prompt from the room's size, a style and what you want changed. You make
  the picture in ChatGPT and upload it, so there is nothing extra to pay for.
  Each version has a status, a note on what to keep, and the prompt behind it.
- **Contractor links.** Share your favorite version of each room, with its note,
  through a private link that stops working on the date you pick. No sign-in for
  the contractor, no prices, and it can be turned off at any time.
- **Import.** Bring a project or idea list in from another tool as a CSV.
  Columns are matched automatically, you see exactly what will be created
  before anything is written, and re-running the same file is safe.
- **Ideas.** Products and materials you are considering, with vendor, model or
  SKU, estimated price, a link to where you found it, and a status from Saved
  through Shortlisted to Selected, Purchased or Rejected — so the options you
  turned down stay on record. Each idea can carry several photos — a product
  shot, a price tag, a label with serial numbers — which also file themselves
  under Photos as Inspiration.

## Roadmap

| Milestone | Scope |
|---|---|
| 1 (done) | Foundation: auth, workspaces, roles, invitations, rooms, security rules |
| 2 (done) | Projects, phases, tasks, tags, list and board views, activity log |
| 3 (done) | Photos and ideas: compressed uploads, galleries, before/after comparison |
| 4 (budget done) | Budget and expenses done; contractors, jobs and the product registry next |
| 5 | Scoped contractor sharing with start and expiry dates, contractor portal |
| 6 | PDF reports, CSV exports, full ZIP backup, import and restore |
| 7 | Bids, change orders, decision log, punch lists, permits, warranties |

## Design

Minimal and photo-forward: white, hairline borders, generous whitespace,
Inter throughout, solid-ink primary actions, and a single cobalt accent
reserved for links and progress. Fully responsive — a sidebar on desktop, a
bottom bar on phones, and tables that become cards rather than scrolling
sideways.

---

## Setup

Everything below is free and needs no payment method.

1. **Create a Firebase project** at console.firebase.google.com (Spark plan).
2. **Firestore:** Build > Firestore Database > Create database, production mode.
3. **Auth:** Build > Authentication > Sign-in method > enable **Google**.
4. **Web app:** Project settings > General > Your apps > Web. Copy the config
   object into `firebaseConfig` in `firebase-config.js`. Those values are
   public by design and safe to commit — the security boundary is
   `firestore.rules`.
5. **Authorized domains:** Authentication > Settings > Authorized domains —
   add the domain you serve from (`localhost` is already allowed).
6. **Deploy the rules** — the app is not safe to use until this is done:

   ```
   npx firebase login
   npx firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
   ```

7. **Analytics (optional):** replace the placeholder measurement id in
   `index.html`. Any device can opt out permanently with `?ga=off`, and back
   in with `?ga=on`. Analytics records section views only — never personal
   details, photos or amounts.

## About the API key in this repository

`firebase-config.js` contains a Firebase web config, including an API key.
**That is intentional and safe.** A Firebase web key is a public project
identifier, not a credential — it is served to every visitor's browser and
grants no access to data on its own. The security boundary is
`firestore.rules`.

GitHub's secret scanner flags it anyway, because it cannot tell a public
Firebase key from a billable Google API key. The alert can be dismissed as
"won't fix"; rotating the key would break the site and achieve nothing, since
its replacement would be equally public.

Two things do matter, and both are worth checking:

- **Sign-in providers.** Only Google sign-in is enabled, so the key cannot be
  used to create accounts. If email/password is ever enabled, turn on the
  Identity Platform abuse protections with it.
- **Key restrictions.** In Google Cloud Console the browser key should be
  restricted to the site's domains, and to the Identity Toolkit, Token
  Service and Cloud Firestore APIs. This costs nothing and means the key
  cannot be pointed at a billable Google API added to the project later.

## Security model

- Membership is a document, `workspaces/{id}/members/{uid}`. Its existence is
  what proves access; the interface never decides.
- `users/{uid}` is only a pointer index for "which workspaces am I in". It is
  writable by its own account and is deliberately not trusted — forging it
  grants nothing.
- A workspace and its owner row are written in one batch, and the rules verify
  the owner row against the workspace being created in that same commit, so a
  workspace can never exist without exactly one owner.
- Invitations are re-verified server-side at the moment they are redeemed:
  right email, right workspace, right role, still pending, not expired.
- Timestamps must come from the server, so records cannot be backdated.
- Later milestones keep private notes and financial amounts in physically
  separate collections, so a contractor's scoped access cannot select them
  even by guessing document ids.

### Contractor links

`shares/{id}` is the only data readable without signing in, so it is kept apart
from everything else:

- A link holds **copies** of the chosen pictures and notes, never a reference.
  Nothing on it leads back to a workspace, a budget or another room.
- The random id is the secret. It can be opened by whoever has it, but links
  cannot be listed or searched. It sits after the `#` in the address, so it is
  never sent to the web server.
- Expiry is checked by the rules on every read, 32 days at most. Turning a link
  off deletes it along with its copies.
- The contractor's page carries no analytics.

A link can be forwarded. That is the trade for not making a contractor create an
account, and the app says so when the link is made.

## Development

Serve the folder over http (module scripts do not work from `file://`):

```
python -m http.server 8745
```

Then open `http://localhost:8745/remodel/`.

### Running the app without a Firebase project

Start the emulators, then load the page with `?emu=1`. Add
`&as=someone@example.com` to choose which identity signs in, which is how the
role and invitation flows are exercised locally. This mode only engages on
localhost.

```
cd tests
npm install
npx firebase emulators:start --only firestore,auth --project demo-remodelhq --config ../firebase.json
```

### Budget math tests

The money arithmetic runs in a browser with no database and no sign-in — open
`http://localhost:8745/remodel/tests/budget-math.html` while serving the
folder. It checks that an invoice and its payment are not counted twice, that
estimates never register as spend, that refunds and credits reduce what was
paid, and that cents add up without floating-point drift.

### Security rules tests

The rules are the security boundary, so they have their own test suite. It
runs against the local emulator and needs Java installed.

```
cd tests
npm install
npm test
```

102 tests cover every role plus the adversarial cases: cross-workspace reads,
direct document-id probing, self-promotion, forging an owner row, backdated
timestamps, reusing expired, revoked, replayed or someone else's invitation,
reading private notes as the accountant role, and rewriting or deleting
activity history. They also check that an owner can clear every collection when
deleting a workspace. Rules changes ship with their tests in the same commit.

### Manual checklist

- Sign in, create a workspace, confirm you are its Owner.
- Add the starter rooms, edit one, delete one.
- Invite a second address as Editor; sign in as that identity and accept.
- As the Editor, confirm the People page offers no role controls.
- As the Owner, change that person's role, then remove them.
- Confirm a phone-width window has no horizontal scrollbar on any page.

## Changelog

### 0.8.3

Photos now line up. A caption used to make its tile taller, which stretched the
rest of the row and left grey bands around photos that had none.

Every tile is the same size now, with one line of text under the picture. Long
captions are cut short there and shown in full when you open the photo. A photo
without a caption shows its room instead, or its date.

### 0.8.2

Deleting one project now cleans up its money properly.

The project's approved budget used to stay behind and kept counting, so the
Approved total on the Budget page was too high. It is now deleted with the project.

Money entries are different. They record what was really spent, and that does not
change because a project was removed. They stay on the Budget page under "Not
assigned to a project". The delete message now says so. Leftovers from projects
deleted earlier are handled the same way, so the totals correct themselves.

Turning off a contractor link now removes its pictures a few at a time. The
database limits how much one step may delete, and a link with many rooms could go
over it. That would have left the link on, and stopped its workspace from being
deleted too.

### 0.8.1

Deleting a workspace now deletes everything in it.

Settings said the workspace was permanently removed, but only its rooms, people
and links were. Projects, tasks, photos, ideas, expenses, notes and history stayed
in the database. Nobody could open them, yet they still used up the free 1 GB.

The history log needed a decision. It is locked so that nobody can quietly rewrite
what happened, not even the owner. It stays locked for as long as the workspace
exists. Only after the owner has deleted the workspace can they clear what is left
of its log.

Budgets had a bug of their own: the database rules refused to delete one at all,
even for the owner. That is fixed too.

A large workspace is removed in many small steps. If the page closes partway
through, the workspace is still listed and can be deleted again. If only the last
step was missed, the app finishes it the next time you open it.

Workspaces deleted before this version may have left data behind. This update
cannot reach it, because the membership that gave access is gone.

### 0.8.0

Adds Inspirations, for the question that comes before any bid: what should this
room look like?

It keeps a real photo of each room next to AI-made versions of it, lined up under
a slider. A picture alone does not tell a contractor much, because it is not clear
which parts you care about. So every version has a note on what to keep, and one
version per room can be the favorite.

The pictures are made in ChatGPT and uploaded here. Making them inside the app
would need a paid service, and this app costs nothing to run. What it does instead
is write the prompt, telling ChatGPT to leave the walls, windows and camera angle
alone so the before and after line up.

AI pictures have their own photo type. Filing them as "After" would have put them
in the before and after comparison as if the work were finished.

Favorites can be sent to a contractor as a private link. It opens a separate copy
with no prices and stops working on the date you choose. Deleting a workspace now
turns off its links too.

A room can be photographed more than once, so a new version asks which photo it was
made from and starts on the newest. In Photos, an AI picture cannot be changed to
another type, and deleting one is done from Inspirations, so a version never loses
its picture.

### 0.7.0

An idea can now hold several photos instead of one. A sofa is a showroom
shot *and* the price tag *and* the label with the serial numbers — one
picture was never going to be enough.

Upload several at once. The first is the cover shown on the card, with a
"+2" badge for the rest; any photo can be promoted to cover, since which one
represents the idea is a judgement rather than an accident of upload order.
Removing a photo from an idea unlinks it and leaves it in Photos, because
deleting an image you took because you tidied a list is a nasty surprise.

Fixes an adjacent bug found while building this: editing an idea used to
blank its photo. The edit form has no photo fields, so saving wrote "no
photo" over whatever was attached. Photos are now managed entirely
separately from the idea's details, so the two cannot overwrite each other.

### 0.6.2

Fixes an idea with no price showing as **$0.00** instead of nothing.

The import was right — it produced "no price" for a blank cell — but the save
path then ran that through a number conversion, which turns nothing into zero.
So "I have not priced this yet" was recorded as "this is free". That is exactly
the distinction the importer was written to protect, undone one layer down.

Blank now survives as blank all the way to storage. Existing ideas already
saved as 0.00 need their price field cleared once by hand; new ones are fine.

### 0.6.1

Fixes the sidebar appearing to do nothing: clicking a section highlighted it
and changed the address, but the page kept showing whatever was there before.

The cause was two pieces of code racing to handle the same click. A leftover
click handler updated the current-section variable on a timer, and when it won
the race, the code that actually redraws the page looked at that variable,
concluded the section had not changed, and skipped the redraw. Whether it
happened came down to which fired first, which is why it was intermittent and
why it slipped through automated clicking.

The address bar is now the single source of truth for what is on screen. The
redundant handler is gone.

### 0.6.0

Ideas can now carry a photo. Choosing a sofa or a tile is a visual decision,
and an idea with a vendor and a price but no picture is missing the part you
actually judge it on.

**Add photo** on an idea card runs the image through the same pipeline as
everything else — resized, compressed, EXIF and GPS stripped — and the photo
lands in Photos as Inspiration too, tagged and captioned with the idea's
name. The idea stores a reference rather than its own copy, so there is one
image, counted once against storage, reachable from both places.

A note for anyone importing: CSV is text, so an import can never bring
pictures with it. Photos are attached afterwards, which is what this adds.

### 0.5.0

CSV import, in Settings. Built because a real project list already existed in
another tool, and retyping it would have been both tedious and lossy.

It reads a CSV exported from Notion (••• → Export → Markdown & CSV) or
anything shaped like one. Column names are matched on intent rather than
exact text, so "Name" or "Title", "Room" or "Area", "Finish Date" or "Due"
all land in the right place. A row listing several rooms keeps the first as
the room and the rest as tags, because a project belongs to one room but the
information is worth keeping. Rooms that do not exist yet are created.

The file decides where it goes: a sheet with vendors, prices and links is an
idea list, one with statuses and dates is a project list.

Three deliberate properties. Nothing is written until a preview has been
confirmed — an import that silently creates fifty records is impossible to
undo. Projects you already have are skipped rather than duplicated, so
re-running the same file is safe. And an empty price stays empty rather than
becoming zero, because "free" and "I don't know yet" are different facts.

### 0.4.0

The budget, and the first half of Milestone 4.

The design decision that shapes everything here: **an invoice and the payment
that settles it are two separate entries.** It would be simpler to record one
"expense" per cost, but then there is no way to answer "what do I still owe?"
— and it becomes very easy to count the same 4,200 twice, once when the
contractor bills it and again when you pay it. Keeping them apart means
*invoiced* and *paid* are independent figures, and only *paid* ever means the
money is gone.

Seven entry kinds — estimate, committed, invoice, payment, purchase, refund,
credit — each with a one-line explanation in the form, because the difference
between "committed" and "invoiced" is not obvious to anyone who has not run a
project before. Estimates deliberately never count toward spend.

Approved budgets are set per project, so remaining and variance are real
numbers rather than guesses. Nothing is invented for a project with no
approved budget: it shows a dash.

The arithmetic has its own test page at `tests/budget-math.html` — thirty
checks including the double-counting case, refunds, paying an invoice early,
and floating-point cents. It runs in a browser with no database or sign-in.

Money lives in its own collections, never as fields on a project. That is
what will let Milestone 5 show a contractor the scope and schedule of their
work while the budget stays unreachable.

### 0.3.1

Adds a storage meter in Settings. The whole point of this app is that it
costs nothing to run, which means the free plan's 1 GB is a real ceiling —
better to show it, with an estimate of how many more photos will fit at the
size yours are averaging, than to let someone discover it the hard way.

### 0.3.0

Photos and ideas — the two things people reach for first and regret not having
later.

Photos are processed entirely in the browser before they are stored: EXIF
orientation is applied and then all EXIF is discarded, which means **GPS
coordinates never reach the database** and cannot leak into a photo shared
with a contractor. Each image is resized and encoded to WebP, stepping quality
down until it fits, and a separate small thumbnail is produced. Galleries load
only thumbnails, so browsing a few hundred photos costs a few hundred small
reads rather than a few hundred full images — which matters on a free tier
with a daily read quota.

Images are stored as native bytes rather than base64. Base64 would inflate
every photo by a third against the 1 GiB the free plan allows, for no benefit.

The idea library records vendor, model or SKU, price and source link against a
status, and keeps rejected options rather than deleting them — the point is to
remember which of four shortlisted faucets you chose, and why the others lost.

The navigation outgrew a phone's bottom bar at seven sections, so the four most
used stay on the bar and the rest moved behind More.

### 0.2.0

Projects, which is what the rest of the app hangs off. A project carries a
room, a status, a priority, dates and tags; it breaks down into phases and
tasks; and it keeps its own history.

Two decisions worth recording. First, the board groups twelve statuses into
five lanes rather than showing a column per status — a twelve-column board
forces sideways scrolling on any normal screen, and sideways scrolling is
exactly what this project refuses to do. Second, there is deliberately no
money on a project yet: costs arrive in the next milestone in their own
collection, so that contractor sharing can later show someone the scope and
schedule of their work without showing them the budget.

Private notes and the activity log both went in now rather than later, for
the same reason: private notes live in a separate collection so contractor
access cannot reach them by guessing an id, and history is append-only so it
cannot be quietly rewritten. Both are far cheaper to build in at the start
than to retrofit.

Also fixed a caching trap: a deploy could previously pair a fresh `app.js`
with a browser-cached `store.js`. All modules now load through one versioned
entry point.

### 0.1.0

The foundation release. The goal was to get the parts that are painful to
change later right the first time: who owns a workspace, who can do what, and
how that is enforced.

Access is decided by security rules on the database rather than by the
interface, and the rules ship with a 44-test suite that actively tries to
break in — because an authorization mistake found after there are photos,
budgets and contractors in the system is a much more expensive mistake.

Ownership is deliberately not tied to any particular email address: the
account that creates a workspace owns it. That keeps the door open for other
people to use this for their own remodel later without a rewrite.
