# Clover

A private, single-user personal finance dashboard — income, expenses,
subscriptions & renewals, paychecks, dividends, interest, rewards, credit
scores, and savings rates — replacing a stack of spreadsheets with one clean
web app.

- **Live:** https://dev.rizzo.cc/clover (part of the `yada-yoda/dev` static host)
- **Stack:** vanilla HTML/CSS/JS, no build step; Firebase (Google Auth + Firestore)
- **Design:** light theme, white canvas with green accents; desktop-first, mobile-usable

## Privacy

This folder lives in a public repo, so it contains **no real financial data
and no personal account/institution names** — only a generic catalog of common
banks, brokers, cards, and reward programs to pick from. Your actual accounts,
amounts, and history live only in your private Firestore database, behind
Firestore rules that allowlist your Firebase account ID (never your email).

## Setup (one-time)

1. Create a **new, dedicated** Firebase project (suggested id: `clover-finance`).
   Do not reuse another app's project — this keeps finance data fully isolated.
2. Add a **Web App**; enable **Google** as a sign-in provider.
3. Paste the web config into `firebaseConfig` in `firebase-config.js`
   (these values are public by design; safe to commit).
4. **Authentication → Settings → Authorized domains** → add `dev.rizzo.cc`.
5. Open the app, sign in once, and copy the **account ID** from the setup banner
   into both `firestore.rules` (OWNERS) and `OWNER_UIDS` in `app.js`.
6. Deploy rules: `firebase deploy --only firestore:rules`.
7. *(Optional)* Google One Tap: paste the Web OAuth client ID into
   `ONE_TAP_CLIENT_ID` in `firebase-config.js` for one-tap sign-in.

## Data model

```
finance/{uid}                 meta doc — settings, persons, categories,
                              accounts, subscriptions, credit scores, APY history
finance/{uid}/years/{yyyy}    per-year doc — income, paychecks, expense payments,
                              import batches
```

All monthly/annual/average totals and normalized monthly-equivalents are
computed client-side; nothing derived is stored.

## Changelog

### v1.0.185: A price change can start on a set date

A bill had one price, and Clover used it for every month of the year. So when
a price rise that starts in January was entered in December, the whole current
year was redrawn at the new price. Unticking "Applies to 2026" did not help:
that box means the bill is not charged at all this year, so it took the bill
out of 2026 entirely.

Now a price change has a start date. Change a bill's Amount and a "New price
starts" date appears. Pick a future date and the old price stays until then;
Clover switches to the new one by itself on that day, and the expense grid
shows each month at the price it really had. Pick a past date to record when a
change actually happened. A bill with a change coming shows it under its amount,
and the dialog can cancel it before it starts. The dialog also lists every
dated price, so a wrong date or amount can be fixed or removed. The checkbox is
now called "Billed in 2026", and its hint says plainly that it is not for price
changes. Bills you already have need no changes.

### v1.0.184: Gift card rewards say which card

Redeeming points for a gift card did not record which card you got.
Now, when a reward's type is Gift card, a Gift card box appears. It
suggests cards you have used before (this program's first), then a few
common ones, and you can type a new name. The Income list shows it under
the source, like "Gift card - Amazon". Older entries are unchanged.

### v1.0.183: A link can open one account directly

The matured-CD email now has an Open button on each CD, and it needed
somewhere to land. Until now a link could only open a page, such as the CD
Ladder, and you then had to find the account yourself. Clover can now follow
a link straight to one account: it opens the CD Ladder with that account's
dialog already showing, where you can renew it, edit it or read its history.
If you are signed out, the account opens once you have signed in. If the
account has since been removed, Clover says so instead of opening nothing.

### v1.0.182: The matured-CD email no longer waits for you to open Clover

The email that tells you a CD has matured could only go out if you had opened
Clover after the maturity date, because the mail service only learned about a
CD once it was already past due. If you stayed away for two weeks, you heard
nothing for two weeks, which is exactly when a bank's grace period runs out.
Clover now tells the mail service about every open CD and its maturity date
ahead of time, so the email goes out the day after a CD matures whether or not
Clover has been opened.

The email itself was redesigned at the same time. It is easier to read, and
each CD now shows how many days ago it matured, its rate, its term and its
principal, with a total when there is more than one. To make that possible
Clover also sends each CD's rate and term. Nothing else about your accounts
is sent, and the email switch is still under Settings, Notifications.

### v1.0.181: The Estate runbook prints cleanly

The runbook was tested as a printed PDF for the first time, and three things
were wrong on paper. Words and numbers were being split in the middle, so a
type could read "Checkin g" and a phone number could break across two lines.
An account's note could land on the next page, away from its account. And the
Owner column said "Me (your name)", which means nothing to someone else
reading it. All three are fixed: words stay whole, a note stays with its
account, and the owner shows as a plain name. The contact boxes on the page
are also wider, so an email address fits without being cut off.

### v1.0.180: Roth dividend imports are not taxable, and bulk Taxable skips unchanged rows

Dividends inside a Roth account are not taxed, but an import still marked
every one of them Taxable, so you had to fix them by hand afterwards. Now,
when "Record dividends under" is a Roth account, the imported dividends are
saved as not taxable, and the preview says so. Fees and interest are not
affected. Also, setting Taxable on many ticked Income rows used to re-save
every row, even ones that already had that value. It now leaves those alone,
and the message says how many changed and how many already were.

### v1.0.179: Estate runbook

Whoever settles your estate has to find every account before they can do
anything with it. The new Estate runbook page puts that in one document you can
keep with your will and trust papers. It lists your open accounts by bank, with
who owns each one, how it passes on death, and the beneficiaries and contingent
beneficiaries. After that come your bills, income still to come, and closed
accounts.

You can add what to do first, where your papers are kept, the people to call,
and a phone number for each bank. A Needs attention list shows accounts with no
beneficiary, shares that don't add up to 100%, and accounts where How it passes
is blank or Not sure.

The button opens your browser's print dialog, and Save as PDF makes the file.
Nothing is uploaded and no new service is involved. Balances are left out
unless you ask for them, because they go out of date. The document never holds
passwords or full account numbers, and it says plainly that it is not a legal
document and does not replace a will, a trust, or a bank's beneficiary form.

### v1.0.178: Accounts record how they pass on death

Whoever settles your estate needs to know more than who the beneficiaries are.
Each account now has three more fields for that. Contingent beneficiaries are
the people who inherit if every primary beneficiary has died, with their own
percentages that add up to 100. How it passes says whether the account goes to
the named beneficiaries, a joint owner, a trust, or through the will. Held in a
trust is a tick box for accounts titled in a trust's name.

All three sit under Beneficiaries when you edit an account, and they show up in
the export file. The Accounts table can show them too: turn them on under
Columns. How it passes glows amber on savings, checking, CD, brokerage and
retirement accounts until you pick an answer. An upcoming Estate runbook page
will print all of this in one place for your will and trust papers. Accounts you
have not edited stay exactly as they were.

### v1.0.177: Income list can show the date each entry was added

After a bulk catch-up it helps to see which entries went in when, since that
can be very different from the income date. The Income list has a new
optional column, Date added. It is off by default, so the list looks the same
until you turn it on under Columns. Hover a date to see the exact time.
Older entries that came in through an import show the time of that import
instead, and say so in the hover. Entries with neither show a dash. You can
sort by it, and the dashes always sort last. Editing an old entry no longer
gives it a made-up added date, and imported entries always show the import time.

### v1.0.176: Roth accounts set Taxable to No, and M1 dates are right

Dividends inside a Roth account are not taxed. So when you pick a Roth
account on the Add income form, Taxable now switches to No for you. You can
still change it, and once you do, Clover leaves your choice alone. Opening a
saved entry does not change it.

To mark a Roth account's older entries too, the Income list can now be
filtered by account. Pick it in the new Account box, or click the account in
any row. The header checkbox then ticks only the rows you can see, and
changing Taxable on more than 10 rows asks first.

Dividends imported from M1 Finance were dated one day late. M1's activity
file has two date columns, and Clover used "Date", which runs a day after
the money arrived. Imports now use "Posted Date", the same day M1's website
and statements show. For imports you already made, the Import history has a
"Move back 1 day" button that shifts every entry from that import one day
earlier, into the previous month or year where needed. "Undo date move"
puts them back if you change your mind.

### v1.0.175: The account list really narrows now

Typing in an account picker now hides the accounts that do not match. Before,
only whole account types dropped out, so typing the last 4 digits could still
leave a handful of other accounts on screen.

If an account's name already includes its last 4 digits, they are no longer
shown a second time after the name. You can still search by them.

### v1.0.174: Type to find an account

Account pickers now let you type to narrow the list. If you know the last 4
digits of an account, type them and every other account drops out, so you no
longer scroll through a long list to find it. Part of the name, the bank or the
account type works too.

This applies everywhere you pick an account: income, expenses, bills, and the
dividend import. Arrow keys move through the list, Enter picks, and Esc puts
back what was there.

Also fixed: a timing bug could leave the page blank right after an update if
you were already signed in. The app now finishes loading before it draws.

### v1.0.173 — Income form: fields sit where you need them

Pick a category on the Add income form and the fields that go with it now show
up right underneath it. Before, a reward's program, type and order number sat at
the very bottom, a long scroll from the category you had just chosen.

The Source box only appears when the category has sources to pick. Before, it
showed up every time, even when all it offered was a dash.

For retirement distributions, the federal and state tax withheld fields now sit
directly under the Gross and Net amounts they work with. The last field in the
reward and retirement blocks also uses the full width instead of sitting alone
on half a row.

### v1.0.172 — Table headers stay put

Scroll a long list and the column headings now stay at the top, so you still
know which column you are reading three hundred rows down.

The headings were already meant to do this. They could not, because a table
sits in a card that scrolls sideways to keep wide tables off the page edge, and
a heading can only stick inside something that actually scrolls. The card grew
with its rows, so it never scrolled, so the heading had nothing to hold on to.
Long tables now scroll within the card instead of pushing the page down.

Tables short enough to fit are untouched, and on a short screen — a phone held
sideways — the card goes back to full height rather than becoming a letterbox.

Import previews inside dialogs got the same treatment, since those are the
rows most worth checking against a heading.

### v1.0.171 — Enter what landed, not what it started as

Clover assumed the amount you type for a retirement distribution is the gross,
and worked the net out by subtracting the withholding. But the figure you
normally have is the other one: the money that actually arrived, already short
the tax. Typing that into Gross understates the distribution and makes the
withholding look like it came out of nothing.

A retirement entry now asks which figure you have. **Net** is the default for a
new entry, because that is what is in front of you when you are logging money
that arrived — so type the amount that landed, give the withholding, and the
gross is worked out backwards. $700.17 after 10% federal means a $777.97
distribution, not a $700.17 one.

That is division, not addition: a withholding rate is a share of the gross, so
the gross has to be solved for rather than added up. Clover also settles the
rounding on the gross, so gross minus withholding is exactly the net you typed
instead of a penny off.

Pick **Gross** when you are reading a 1099-R, which prints the full
distribution. Either way the other figure is filled in and greyed out, so it is
always clear which number you own and which one Clover worked out.

Entries you have already saved keep the basis they were entered with, so
opening an old one never quietly rewrites its gross.

### v1.0.170 — Withholding takes a percentage

Tax withheld at the source gets quoted two ways. A 1099-R prints a dollar
figure; the election behind it was a rate, usually 10% on an IRA
distribution. Clover only took dollars, so one of those meant doing the
arithmetic yourself — in a number that Net is calculated from.

Both withholding fields now have a **$ / %** switch. Pick % and type the rate;
the dollar amount is worked out from the gross, and Net follows as before.

The line under the field spells out the conversion in whichever direction you
are not looking at: enter 10% and it reads $70.02 of $700.17, enter $70.02 and
it reads 10% of $700.17. So you can check either against the statement without
a calculator, and a fat-fingered rate is obvious before you save.

Switching the unit converts what you have already typed rather than wiping it,
the percentage is remembered so reopening the entry shows the rate you chose
rather than a dollar figure you did not type, and the income list shows the
rate in brackets next to the amount when that is how it was entered.

### v1.0.169 — Inheritance belongs under Retirement / IRA

An inherited IRA payout from an estate was easiest to log under Other, which
meant losing the fields built for it: who paid it, which account it came out
of, and the federal and state tax withheld at the source.

Retirement / IRA now offers **Inheritance** as a Source. The category keeps
its name — calling it Retirement / IRA / Inheritance would claim every
retirement payout was inherited, and would stretch every pill, filter and grid
row that shows it. Inheritance as a source says the same thing in the place
that already holds that kind of detail, and Distribution type still offers
Inherited IRA (Estate) for the specifics.

The annual grid also stops lumping retirement payouts together. One without a
Source used to land in a single “(no subcategory)” row, throwing away the only
label that said what it was; they now group by Distribution type.

**To move an entry you logged under Other:** open it, change Category to
Retirement / IRA, pick Inheritance as the Source, and fill in the withholding
if there was any — Net recalculates itself from the gross.

### v1.0.168 — Other income: Source and Type stop fighting

Logging an inheritance meant finding that “Inheritance” was offered in the Type
box but not in the Source dropdown, so it had to be added by hand — and then
it was unclear which of the two the app actually used.

Three changes. The Other category now ships with the sources it was already
suggesting as types: Inheritance, Refund, Stimulus and Winnings alongside the
existing ones. Picking a Source fills in Type for you when Type is empty, so
the two agree without extra typing — and the Description box stays right beside
Type, which is where the specifics belong (the case name, whose estate, what
the rebate was for).

And the annual grid now falls back to the Source name when Type is blank. It
used to group by the description instead, which put two inheritance payouts
described differently on two separate rows.

### v1.0.167 — A moved entry is never deleted before its copy lands

This fixes a data-loss bug I introduced in v1.0.166. When an entry changed to a
date in a different year, Clover deleted it from the old year straight away and
only then went to fetch the new year's records — a step that can take a moment,
or fail. If it failed, or you closed the tab in that moment, the entry was gone
from both years with no warning.

The order is now reversed: the new copy is written first, and the old one is only
dropped once that write is confirmed. If anything goes wrong, nothing is touched
and a message says so. The worst case is the same entry showing in two years,
which you can see and fix. A silent deletion you cannot.

**If something looks missing,** check the other year's tab first — v1.0.165
started filing entries by their own date, so an entry dated next year moved to
next year's tab on its own.

### v1.0.166 — Pay with cash

Every account picker now offers **Cash**, so money out of your pocket has
somewhere to go. It shows up in Paid from on an expense, on income, on a bill,
and in the CSV import.

The first time you pick it, Clover quietly adds a real Cash account (type
Cash / Sweep) and tells you it did. That matters: because it is a real account
rather than a special case, cash spending filters, sorts, colours and totals
exactly like every other account. After that, the Cash option disappears from
the list because the real account is already there, so you never see two.

If you already keep an account called Cash, that one is used and nothing new is
created.

## Changelog

### v1.0.165 — Entries are filed by their own date, not the year you are viewing

A bug: adding income while looking at the 2025 list saved it into 2025 even when
you dated it 2026. The entry kept its real date but lived in the wrong year, so
it showed up under the wrong tab and counted toward the wrong year totals.

Income, expenses and paychecks now go to the year of their own date. If that is
not the year on screen, the confirmation says where it went, so nothing appears
to vanish. Changing an entry date to a different year now moves it properly
instead of leaving a copy behind, and converting a bill to a one-off expense
files it under today, not the year you happened to be viewing.

**To fix an entry already filed wrong:** open it, change nothing, and press
Save. It moves itself to the correct year and clears out of the old one.

## Changelog

### v1.0.164 — What each bill has actually cost you

Bills & Subscriptions has two new columns: **Spent YTD** and **Spent lifetime**.
The first is what that bill cost in the year you are viewing, the second is
everything you have ever paid it, across every year.

Both read your real logged expenses, not the estimate. An expense counts when
its “Linked bill” field points at the bill, which the Budget check-in sets for
you automatically. Expenses logged without that link are not counted, so a dash
means nothing is linked yet rather than never paid. Hovering a figure tells you
how many payments it covers and the span they run across.

The lifetime figure has to read every year, and years load as you need them, so
on the first visit it may briefly show a ≈ while the earlier years arrive. It
settles on its own.

_If you have customised the columns on this page before, the two new ones will
not appear on their own: tick them under ⚙ Columns._

## Changelog

### v1.0.163 — An “Add to home screen” card in Settings

Getting Clover onto a phone home screen meant knowing where your browser hides
it. Settings now has a card that handles it, and it shows the right thing for
the device you are on:

- **Android, Windows, macOS (Chrome or Edge):** a single **Install Clover**
  button that opens the browser's own install dialog.
- **iPhone and iPad (Safari):** Apple gives websites no way to do this, so the
  card lists the three taps (Share, Add to Home Screen, Add) rather than
  showing a button that could not work.
- **Chrome or Firefox on iOS:** these cannot add to the home screen at all, so
  the card says to open Clover in Safari first.
- **Already installed:** it just tells you so, instead of offering again.

Also fixed from the same pass: the main buttons now take a finger-sized tap
area on touch screens, which the previous release had missed.

## Changelog

### v1.0.162 — Keyboard access, readable colors, finger-sized targets, and iOS home screen

An accessibility and mobile pass over the recent work, from the anti-slop audit
in `anti-slop/audit-001-2026-11-03.md`.

**Filter pills work without a mouse.** Every colored pill that filters a table
(category, owner, institution, source, status, paid-from) was a plain label with
a click handler, so the keyboard could never reach one. They are now real
buttons: Tab to them, press Enter or Space, and a focus ring shows where you
are.

**Colors that were hard to read are fixed.** Thirteen text-on-tint pairings sat
under the WCAG AA minimum. The worst was the amber "Unknown" tax pill at 2.83:1,
which is the one most meant to catch your eye. The generated pill colors were
worse the more values a column had: the 5th and 6th bank or owner fell below the
bar. Every pairing now clears it, verified by computing the ratios rather than
eyeballing them.

**Touch targets.** On a phone the pills, row buttons, month arrows and bulk
checkboxes now take a finger-sized area (about 44px) while looking the same
size, so table rows stay compact. Row buttons no longer sit flush against each
other.

**Add to Home Screen on iOS.** Clover now declares itself properly as a
home-screen app: it opens full-screen with the right icon and the label
"Clover" (previously the label could pick up the version number from the page
title), and the header, sidebar, toasts and modals hold clear of the notch, the
Dynamic Island and the home indicator.

_Known gap: sign-in still uses a popup, which iOS can block inside a home-screen
app. If signing in from the icon fails, that is why, and the fix is a redirect
flow._

## Changelog

### v1.0.161 — Owner pills on the CD timeline

Every row of the CD maturity timeline now shows a colored pill with the account
owner’s first name, sitting on the detail line next to the institution and status.
Each owner gets their own color, so whose money is where reads at a glance.

Click a pill to show only that owner’s CDs — the timeline, the principal chart
and the maturing-by-quarter ladder all narrow together. Click it again to clear.
The colors match the owner badges in the table below, so the two stay readable
as one set.

The names column is a little wider to fit, and the pill is placed first on the
line so a long institution name truncates instead of pushing the owner out of
view — including on a phone, where it is now the one detail kept.

## Changelog

### v1.0.160 — Bulk edits and a Taxable column on the Income list

Tagging income one row at a time was tedious, so the Income **List** now has a
checkbox on every row plus one in the header that takes everything currently
shown. Tick a few and an action bar appears:

- **Set taxable** to Yes, No or Unknown on all of them at once.
- **Remove selected** to delete them together.
- **Clear selection** to start over.

There is also a new optional **Taxable** column (turn it on with ⚙ Columns) showing
Yes, No, or an amber Unknown so the ones still needing a decision stand out.

Two deliberate guard rails: the selection only ever covers rows you can actually
see, so changing a filter can never leave something selected off-screen; and the
taxable change skips paychecks, since wages carry no taxable flag. Deleting asks
first, and says so when the selection includes paychecks (which also leave the
Paychecks page) or class-action payouts (which reappear on the next sync).

## Changelog

### v1.0.159 — Record where you heard about a class action

Each Class Action now has a **Found via** field — an email notice, a mailed
postcard, a news story, a friend. It offers a list of common sources plus
anything you’ve typed before, so entries stay consistent.

Turn on the **Found via** column (⚙ Columns) and it becomes a clickable pill like
the others: click a source to see every claim that came from it. Over time that
answers a useful question — which sources actually lead to payouts. Search finds
it too.

## Changelog

### v1.0.158 — Clickable Category pills on the Income list

On the Income **List** view the Category column is now a colored pill, matching
the other list pages. Click one to narrow the table to that category, and click
it again to clear — handy for answering “how much came in from this
category?” without reaching for the dropdown.

It drives the *same* Category filter as the dropdown above the table rather than
a second, competing filter, so the pill and the dropdown always agree.

### v1.0.157 — CD renewal: length and maturity date fill each other in

In the **Renew CD** form, **New CD length** and **New maturity date** now update
each other live, measured from the new start date — type `36` months and the
maturity date appears; pick a maturity date and the length appears. Enter
whichever you actually know and the other side works itself out.

Month-ends are handled correctly: a Jan 31 start plus one month lands on Feb 28
(Feb 29 in a leap year), and reading that back still counts as one month.

### v1.0.156 — “CD Ladder” in the sidebar

The CD maturity timeline / ladder was only reachable from inside the Accounts
page (the ⧗ tab or a CD badge), which made it easy to lose. It now has its own
**CD Ladder** entry in the sidebar, indented under **Accounts** to show it’s that
page’s view. Clicking it takes you straight to the timeline; the ⧗ tab and the
Accounts entry stay in step with it, so the highlighted menu item always matches
what you’re looking at.

### v1.0.155 — Duplicate an Income list row

The Income **List** view now has a **Duplicate** button on each income row — the
quick way to log something similar without retyping. It prefills a new entry from
that row with the date set to today; you just tweak what’s different and Save.
(Duplicating a settlement-linked payout entry makes a plain, unlinked copy.
Paychecks are duplicated from the Paychecks page.)

### v1.0.154 — Distinct colors for Expenses list badges

On the Expenses list, the **Category**, **Source**, and **Paid from** pills now
each have their own color (blue-gray, purple, and teal) instead of Source and
Paid from both being plain gray — so the columns are easier to tell apart at a
glance, matching how badges are colored on the other list pages.

### v1.0.153 — Duplicate a credit score or savings-rate row

Each row on **Credit & Rates** (both the credit-score and savings-APY tables)
now has a **Duplicate** button — the quick way to log the next reading for the
same provider or bank. It prefills a new entry from that row with the date set
to today, so you just update the number and Save.

### v1.0.152 — Quick Notes on each Class Action

Each Class Action row now has a **Notes** button — a fast way to jot or read a
note for that claim (deadlines, correlation IDs, follow-ups) without opening the
full Edit form. Rows that already have a note show a 📝 on the button. It’s the
same note that was always on the Edit form and can be shown as a “Notes” column
via ⚙ Columns — just far easier to find now.

### v1.0.151 — Class Action payouts post to Income automatically

Logging a payout on a settlement now records it in the Income grid on its own,
under **Other → Lawsuit**, dated to the payout — no more separate “+ Income”
step (that button is gone). The income entry stays **linked** to the payout:
edit the amount or date, or delete the payout, and the income entry follows.
Deleting the whole settlement removes its posted income too.

It’s safe on existing data: the first time you open Class Actions it back-fills
income for payouts logged before this change, and if you’d already added one by
hand it **adopts that entry instead of duplicating it**, so nothing is
double-counted. Opening a linked income entry shows a note pointing you back to
the Class Actions page to change the synced fields (amount/date); other fields
like taxable and notes stay yours to edit.

_If your “Other” income group doesn’t already have a class-action subcategory, a
“Lawsuit” one is created for it._

### v1.0.150 — Duplicate a Class Action row

Each row in **Class Actions** now has a **Duplicate** button, matching the one on
the Expenses list. It opens a new claim prefilled from that row — useful when a
new settlement shares most of the same details — with the filed date set to today
and the status, payouts, and edit history reset, so you only change what’s
different and save.

### v1.0.149 — Search the Expenses list (and the top-right box now works)

The Expenses **List** view has a live **Search** box — find a vendor, description,
note, category, account, person, or amount. Type “Supercuts” and you’ll see every
visit, newest first, so the top row is the last time you spent there. Search spans
the whole selected year (the month selector is set aside while searching), so a
purchase isn’t hidden by the current month.

The **top-right search box** was previously wired to nothing — now it drives the
list search on whichever searchable page you’re on (Expenses, Bills, Class
Actions), with a placeholder that names the page. Look in another year up top if
the purchase was earlier than the one shown.

### v1.0.148 — Two new built-in expense categories: Personal Care & Education

Added **Personal Care** (subs: Hair / Barber, Nails, Spa & Massage, Cosmetics) —
so a haircut has a real home instead of landing in “Other” — and **Education**
(subs: Tuition, Books & Supplies, Courses, Fees). Both are seeded for new setups
and added to existing data via a one-time migration that only fills in what’s
missing: if you’d already created your own “Personal Care” or “Education” group,
yours is left exactly as-is. Rename, remove, or add subs anytime under
Settings → Lists & categories.

### v1.0.147 — Step through past months on the Dashboard

The Dashboard header now has a month navigator — **‹ August 2026 ›** with a
**This month** reset — so you can flip back through previous months right there,
without hunting in the top-bar dropdown. Forward stops at the current month (the
Dashboard is an actuals snapshot), and the arrows stay in sync with the top-bar
Year/Month selectors, so the whole app follows along. The monthly snapshot figures
(income, spending, cashflow left) update to the month you’re viewing.

### v1.0.146 — A dedicated Notifications section in Settings

All the ways Clover can nudge you now live in one place — **Settings →
Notifications**:

- **Show the notification bell** — a new switch for the 🔔 at the top right (the
  one listing matured CDs). It had no off switch before; now you can hide it
  entirely if you’d rather rely on the Dashboard flag.
- **Email me when a CD has matured** — moved here from the Calendar section.
- **Email me 7 days before a CD matures** — moved here too (still rides Google
  Calendar).

The Calendar section keeps just what it’s about — showing FOMC dates and pushing
events to Google. All three notification toggles default on.

### v1.0.145 — Matured-CD email is on by default

The “Email me when a CD has matured” reminder (added in v1.0.144) now defaults
**on** for the owner, so a matured CD reaches you even if you never open Settings.
It’s still one tick away from off under **Settings → Calendar**. Nothing else
changed — same once-per-CD, re-arm-on-renewal behaviour.

### v1.0.144 — Email reminder when a CD has matured

Clover now sends its own email — from `notify.rizzo.cc`, the same mail service
PawPrints and Usage use — when one of your CDs passes its maturity date and is
still open. It complements the existing Google Calendar reminder, which fires
*seven days ahead*: this new one nags about CDs that have **already** matured and
are still waiting on you, since Clover never closes or renews a CD on its own.

Turn it on under **Settings → Calendar → “Email me when a CD has matured.”** It’s
off by default and needs no Google connection — the email is sent by a small
Cloudflare Worker (`clover-worker`), not by Google. You get one reminder per
matured CD; renewing a CD re-arms the reminder for its next maturity. The browser
only ever hands the Worker the CD’s label, maturity date, and principal — nothing
else leaves your account.

_Setup note (one-time, owner only): deploy `clover-worker` and set its Resend key
and daily trigger — see `clover-worker/README.md`. Until then the toggle is safe
to leave on or off; the app just no-ops the push if the Worker isn’t reachable._

### v1.0.143 — Click a quarter to see exactly which CDs are in it

On the CD timeline’s **Maturing principal by quarter** ladder, clicking a
quarter now opens a panel listing **every CD maturing in it, in full** —
institution, owner, term (with the years spelled out), start and maturity dates
(with days remaining), APY and principal with their as-of dates, estimated
interest for the term, beneficiaries, past renewals, and notes — each with an
**Open / renew** button. The matching timeline rows still highlight behind it;
click the quarter again to clear.

The ladder also looks tidier: every quarter tile is now **exactly the same
size** in an evenly-spaced grid (bars share a fixed-height well so their
heights stay comparable), each tile shows its CD count, and the whole strip
reflows properly on a phone.

### v1.0.142 — Interest rows expand to individual accounts

Building on the last release: click the **CDs** row (or **Checking & Savings**,
or **Other**) under Interest in the income grid and it now expands to show the
individual accounts inside it — e.g. each CD on its own row with its monthly
interest. Click again to collapse.

### v1.0.141 — Interest in the income grid, split by account type

Expand **Interest** on the Income annual grid and it now breaks out by the type
of account it came from: a **CDs** row and a **Checking & Savings** row (plus an
**Other** row for anything else, like brokerage cash or interest not linked to
an account). It was grouped by individual bank name before. Each interest entry
lands in the right row automatically based on the account it’s linked to — so
existing CD and savings interest is grouped correctly with no re-entry. (Any
interest entry not linked to an account shows under Other; link it to a bank in
its Edit form to file it.)

### v1.0.140 — Matured CDs: a notification bell + dashboard reminder

Clover has never auto-closed a CD, and it never will — a CD that passes its
maturity date **stays open until you renew or update it.** To make sure one
doesn’t slip by unnoticed, there’s now a **bell in the top-right** that counts
any CD past maturity; click it for the list, each with a **Renew / update**
button. Matured CDs also show in the dashboard’s **⚠ Attention** panel with a
link straight to the CD timeline. Both spell out that nothing is closed on your
behalf — the money just waits for your decision.

### v1.0.139 — CD term column alignment fix

The CD term column header was right-aligned (a leftover from making it sort by
duration) while the values were left-aligned, so they didn’t line up. The header
now left-aligns to match the values — and it still sorts by actual length.

### v1.0.138 — CD term field holds just the number, with a “months” label

The CD term field was showing “9 months” inside the editable box (because a
calculated term is stored that way), which is awkward to edit. Now the field
holds just the number and **“months” sits as a label to its right** — clearer
when entering or editing. Opening a calculated term and saving it unchanged no
longer strips its ≈ (estimated) marker.

### v1.0.137 — Consistent CD term column with a years breakdown

The CD term column was inconsistent — a term typed as “7” showed as bare “7”
while others read “6 months.” Now every term shows the same way (**“7 months”**,
**“13 months”**), and anything a year or longer gets a grey sub-line spelling it
out — **“1 year 1 month”**, **“1 year 6 months”**, **“5 years.”** The column
also sorts by actual duration now instead of alphabetically.

### v1.0.136 — Renewing a CD asks for the new term’s start date

The renew form no longer assumes the new term begins the day you click Renew.
It now has a **New start date** field, pre-filled with the old maturity date
(the usual case) but editable — so an **early renewal**, or a term that doesn’t
start until a week or two after maturity, lands in the right place on the
timeline. Everything else about the renewed CD (APY, maturity, length, account
number, principal) is still captured in the same form.

### v1.0.135 — Filter the CD timeline by institution, owner, or beneficiary

With the CD timeline open, clicking an **institution, owner, or beneficiary**
label in the table now narrows the **timeline and both charts** to just that
group — instead of (as before) replacing the CD view and hiding the timeline.
So you can see, say, only your Ally CDs, or only the ones in a joint owner’s
name, with the summary cards, maturing-ladder, growth chart, and estimated
interest all recomputed for that subset. The timeline is now a proper mode
(the ⧗ tab or clicking the CD badge toggles it) that a value filter narrows,
rather than being the filter itself. Clear the filter to go back to all CDs.

### v1.0.134 — Managed beneficiary list, % total, and clearer current-term bars

**Beneficiaries you can pick from.** Settings now has a **Beneficiaries** list
(under Lists & categories). On an account, each beneficiary’s name is a dropdown
of that list — pick a person and set their **%** next to it — and you can still
type a one-off name. A running **Total: N%** shows under the rows and turns
amber if it isn’t 100%, so splits are easy to get right.

**Current CD term stands out.** On the maturity timeline, a CD’s past (renewed)
terms are now drawn slightly faded, so the current term reads as the live one at
a glance.

### v1.0.133 — CD principal over time

A new **“CD principal over time”** chart appears under the CD maturity timeline
(when you’re viewing CDs). It’s the **total principal across all your CDs**,
drawn as a step line that jumps up each time you enter or update a principal —
so you can watch the pile grow. It reconstructs the history from three places:
the account History log (every principal change is dated), the renewal archive,
and the current value with its as-of date. With only one dated entry so far it
shows a short note instead; it fills in as you record principals on different
days.

### v1.0.132 — Account form tidy-up, CD term column, structured beneficiaries

**Account fields pair up sensibly.** In the CD section the fields were wrapping
so a rate sat apart from its “as of” date. They’re reordered now so related
fields share a row: term and principal, then start and maturity, then APY and
its as-of date.

**As-of dates fill in as you type.** Enter an APY (or a balance) and its “as
of” date now stamps to today immediately if it was blank — you can see the
freshness before saving, instead of only at save.

**CD term column.** “CD term” is now an available column in the accounts table
(⚙ Columns), and it shows automatically whenever the CD timeline is open,
alongside Principal. A calculated term carries the ≈ marker.

**Beneficiaries are now a proper list.** Instead of one free-text box,
beneficiaries are name + % rows you can add and remove — cleaner and
consistent. Anything you’d typed before is preserved as a first entry until you
tidy it.

### v1.0.131 — Principal shown in the bar, and estimated CD interest

**Principal moved into the bar.** It was showing next to the institution in the
left column, which was ambiguous — a lineage has several terms, each with its
own balance. The amount now lives **inside each timeline bar, for the term that
principal belonged to**, and shows even on fairly narrow bars (the balance is
what “which is heavier?” is really asking, so it leads the in-bar label). The
left column keeps the institution and status; the bar carries the money.

**Estimated CD interest.** Two new summary cards on the timeline: **Est.
interest / yr** (principal × APY across your open CDs) and **Est. interest
YTD** (accrued so far this year, computed per term — so a CD renewed mid-year
counts both the old and new term correctly). Hover any bar to see that term’s
estimated interest to the point under your cursor and for the full term. These
are **estimates only, shown solely on the CD timeline — nothing is ever added
to your Income page.** They need a CD’s Principal $ and APY to compute.

### v1.0.130 — Calculated CD terms, honest ≈ markers, weighted bars & wider fields

**Terms calculate themselves too.** The reverse of the start-date estimate: a
CD with both dates but no term gets one calculated (whole calendar months from
start to maturity, clamp-aware — Jan 31 → Feb 28 counts as one month). Both
directions now also happen immediately on save, not just at next load.

**The ≈ marker.** Anywhere Clover *calculated* a value instead of you typing
it — an estimated start date, a derived term — an **≈ symbol** now sits next
to the field, and its tooltip says exactly how the number was computed and
what to check if it looks wrong. Editing the value by hand clears the marker.
An automatic assumption can never pass as something you entered. The marker
also shows in the Renewals tab and the timeline tooltip.

**Principal on the timeline bars.** Bars are now **thicker for bigger CDs**
(scaled gently so one large CD doesn’t flatten the rest) and print the dollar
amount inside when there’s room — you can see at a glance which CD is the
heavyweight. CDs without a principal entered stay default thickness, implying
nothing.

**Fields fit their values now.** Date inputs were truncating (“12/23/202…”).
Field grids now wrap to fewer columns rather than squeezing any field below a
readable width, and date inputs got tighter padding so MM/DD/YYYY plus the
picker icon always fit. This is now a standing design rule for every future
form.

**The ⧗ CD timeline moved to the tab row** — it now sits right next to
Open/Closed where you switch views, so it can’t be missed.

### v1.0.129 — Principal column appears with the CD timeline

While the CD maturity timeline is open, the accounts table below it now shows
a **Principal** column automatically — each CD’s principal with the date it
was last entered or updated underneath. No need to add the Balance column by
hand for that view (though if you already have it in your layout, it isn’t
duplicated).

### v1.0.128 — A visible button for the CD maturity timeline

The timeline was only reachable by clicking a CD type badge in the table —
easy to never discover. The Accounts page header now has a **⧗ CD timeline**
button (shown whenever you have open CDs) that toggles it: click to filter to
CDs and open the timeline, click again to clear. It highlights while active,
and it brings you back to the Open tab if you were viewing Closed. The badge
click still works too.

### v1.0.127 — Balances with an as-of date, and history that names the account number

**Balance $ on any account.** Every non-CD account can now carry an optional
balance (what’s in it — or owed on a card), and it’s **stamped with an as-of
date** automatically whenever you change the amount, so a stale number can’t
pass as current. A CD’s balance is its Principal $, which now gets the same
automatic stamp. There’s a new optional **Balance** column in the accounts
table (⚙ Columns) showing the amount with its freshness date, and every
balance change lands in the account’s **History** tab like any other edit.

**History entries now name the account number.** Each entry in an account’s
History tab shows the **••last-4 that was in effect when that edit was made** —
so after a CD renews under a new number, the old entries still read correctly
under the old number.

**History across renewals and consolidations.** A renewal keeps the same
account record, so its full history simply continues — nothing to carry.
A consolidation is genuinely a different account, so instead of jumbling three
edit trails into one, the combined CD gets a **“Consolidated in: …”** history
entry naming each source and its number, the Renewals tab lists the merge with
amounts, and each source CD keeps its own complete history under Accounts →
Closed.

### v1.0.126 — CD terms entered as plain numbers now work everywhere

The timeline showed “no CD has enough dates to draw” and start dates weren’t
being estimated — because the CD terms were entered as plain numbers (“13”)
and the term parser insisted on a unit (“13 months”). A bare number now means
months, which is how CDs are quoted anyway. On your next load every CD gets
its estimated start date (maturity minus term, marked *estimated*) and the
timeline draws them all.

Also from the same feedback: the CD fields in the account form got wider
spacing so labels can’t crowd each other, the “Start / opened date” label
shortened to **Start date** (it was wrapping onto three lines and making the
columns read wrong), and the Renew section now spans the full width of the
form instead of being squeezed into one column.

### v1.0.125 — CD maturity timeline, consolidation, start dates & tidier filter rows

**Click the CD badge in the Accounts table** (the type column) and a timeline
opens above it: every CD on its own row, every term and renewal drawn as a bar
placed by its **real dates** — not a guessed width — with a Today line, purple
merge arrows for consolidated CDs, and a dashed edge wherever a start date is
estimated. It navigates like a trading chart: drag to pan, scroll to zoom at
the cursor, double-click to reset, arrow keys pan, `+`/`−` zoom. Presets (View
all, 1y/3y/5y, Today → last, center on Today), sort options, and toggles for
merge arrows and matured CDs. Above it: total CD principal, weighted-average
APY, next maturity, and principal maturing within 12 months. Below it: a
**maturing-by-quarter ladder** — click a quarter to highlight those CDs. A
term that already renewed, or a CD consolidated into another, is never counted
twice.

**Start dates.** CDs now carry a start/opened date. Existing CDs get one
estimated automatically (maturity minus term, real calendar months — May 31
minus 3 months is Feb 28, not a fake 90 days) and it’s clearly marked
*estimated* until you edit it to the real date. Renewals record the exact
start: the day the old term matured.

**Consolidation.** The renew flow can now merge CDs: tick the other CDs whose
money rolled into the renewal, and they’re closed (dated today) and linked to
the combined CD — the timeline draws the merge, and nothing is double-counted.
CDs also gained an optional **Principal $** (it powers the timeline’s totals
and ladder) and the renew flow takes the new principal.

**Layout fix:** when a table filter is active, the “Showing N where…” chip and
✕ Clear filter now share the row with the ⚙ Columns button instead of wasting
a row — on Accounts, Bills & Subscriptions, Class Actions, and the Expenses
list.

### v1.0.124 — Renew a CD without losing its past terms

When a CD matures, open it (Accounts → Edit) and hit **“↻ Renew CD…”** — the
button turns amber and counts down once maturity is within 14 days. Fields
appear for the renewed term: new APY, new maturity date, new length, and — only
if the bank issued one — a new account number (blank keeps the old; same for
length).

The term that just ended isn’t overwritten, it’s **archived**: the account gets
a **Renewals** tab showing every past term newest-first — its length, APY, the
maturity date that ended it, the account number it lived under, and when you
renewed. So “what was this CD paying two terms ago, and under what number?” is
always answerable. It stays the same account record throughout, so anything
linked to it (interest income, calendar events, the 7-day email reminder)
follows along to the new dates automatically.

### v1.0.123 — Savings rates: bank dropdown + high/low range cards

The same treatment the credit-score tab just got, now on **Savings rates**.
Adding a rate, the **bank** is a dropdown of the ones you’ve already logged
(plus your Settings institution list), defaulting to the one you used most
recently; pick **“Add new institution…”** to type a different one.

Above the chart there’s now an **all-time and current-year high/low** of your
APYs — the best and worst rate you’ve recorded — each **naming the bank** that
had it, since rates are tracked per institution and which bank is the whole
point.

### v1.0.122 — Credit scores: provider dropdown + high/low range cards

Adding a credit score, the **provider** is now a dropdown of the ones you’ve
already logged (plus common ones like Credit Karma and the bureaus), defaulting
to the one you used most recently. Need a different one? Pick **“Add new
provider…”** and a field appears to type it — no more retyping the same name.

Above the chart there’s now a **stock-ticker-style range**: all-time high and
low, plus this year’s high and low. Each one **names the provider that reported
it**, on purpose — a Credit Karma VantageScore and a FICO 8 aren’t the same
scale, so the source matters when you’re eyeing a record.

### v1.0.121 — FOMC dates now keep themselves current (no manual step)

The FOMC schedule used to be a built-in list that needed a hand-update each
year. Now it maintains itself: a scheduled GitHub Action reads the Fed’s
official calendar every month, writes the dates to a small `fomc.json`, and the
app loads that. Nothing to remember, and nothing runs on your machine — it’s
GitHub’s cron plus a static file the site already serves.

It’s deliberately can’t-break-your-data: the refresh script refuses to write
anything that doesn’t look like a valid schedule, so if the Fed ever redesigns
their page the updates just pause (and the Credit & Rates card will say so)
rather than corrupting anything. If the file is ever missing or unreadable, the
app falls back to the dates baked into the code. The Credit & Rates card now
shows when the schedule was last auto-updated.

The refresh script lives at `clover/scripts/refresh-fomc.mjs` and the workflow
at `.github/workflows/clover-fomc.yml`; both are safe to run by hand from the
Actions tab.

### v1.0.120 — FOMC meeting dates on the calendar (and Google Calendar)

The Fed’s rate-decision meetings are now built in — the backdrop for your
savings APYs, CDs, and loan rates. They show on the **Calendar** (a purple
marker on each decision day) and as an **Upcoming FOMC meetings** list on the
**Credit & Rates** page, and they push to your Google Calendar along with
everything else. Dates only — no meeting minutes. The projection (“dot plot”)
meetings are tagged. Hide the whole thing under **Settings → Calendar → Show
FOMC meeting dates**.

On keeping it current: the Fed doesn’t publish a machine-readable feed, only an
HTML calendar, and they post dates about 18 months out. So the schedule is
built in (loaded through **2027** right now) rather than fetched, which is more
reliable than scraping a web page. The Credit & Rates card shows how far it’s
loaded and puts up a reminder when it’s within a few months of running out, so
the once-a-year refresh from federalreserve.gov doesn’t get forgotten.

### v1.0.119 — Turn the CD email reminder on or off in Settings

The CD maturity email from v1.0.118 now has a switch: **Settings → Calendar
reminders → “Email me 7 days before a CD matures.”** It’s on by default, so
nothing changes unless you want it to. Untick it and the reminders come off
your Google Calendar the next time you sync — the maturity events stay, just
without the email nudge.

### v1.0.118 — Email reminder 7 days before a CD matures

CDs now email you a week before they mature — time to decide on rollover or
call the bank about new rates before the auto-renew window closes. It works
through the Google Calendar you already connect on the Calendar page: Clover
attaches an email reminder to each CD maturity event, and Google sends the
email. Nothing new gets access to your data — Clover still has no mail server
of its own, and the sync stays one-way.

Only CD maturities get the email; paychecks, bills, and the rest stay silent.
Your existing CDs pick up the reminder automatically on the next sync. Two
things worth knowing: the reminder is set while a maturity is within the
roughly three-month sync window, so sync now and then to keep it armed; and a
CD already inside 7 days won’t email (the reminder time has passed) but still
shows on the calendar.

### v1.0.117 — Gallons and price per gallon on fuel expenses

Pick **Auto → Fuel** on an expense and two fields appear: **Gallons** and
**Price / gallon**. Fill both and the Amount works itself out (12.4 gal ×
$3.499 = $43.39). If you’d already typed an Amount it’s left alone — the
receipt is the authority, and a fill-up often has a car wash or a discount on
it — but a note tells you when the two don’t agree, so a typo doesn’t pass
quietly.

Pump prices keep their third decimal. Every other money field in Clover rounds
to cents, but gas is quoted to a tenth of a cent, and rounding $3.499 up to
$3.50 would stop price × gallons from ever matching the receipt. The `$` still
sits in the field, so it’s clearly dollars.

The fields only show for fuel specifically — **Utility → Gas** is natural gas
and **Insurance → Auto** is a car policy, so neither one asks you for gallons.
Recategorize a fill-up into something else and the pump figures are dropped
rather than left behind on a grocery run.

Both are available as optional columns in List view (**⚙ Columns**), and the
Amount column shows “12.4 gal @ $3.499” under a fill-up’s total. If your CSV
has Gallons or Price per gallon columns, the importer now picks them up.

### v1.0.116 — “Expenses by category (YTD)” was overstating your biggest bills

The year-to-date donut was mixing two different time windows. Logged expenses
only exist for months that have actually happened, but a recurring bill was
counted for all twelve months of the year — so in July a yearly insurance
premium was being weighed against about seven months of real groceries. Any
category driven by bills (insurance, housing) looked far bigger than it really
was. Bill estimates are now capped at the months that have elapsed, so every
slice covers the same window. If insurance looked implausibly large before,
this is why — and the new number is the honest one.

The expense grid’s last column was part of the same confusion: it was labelled
**YTD** but adds up every month in the row, and with bills switched on the
months that haven’t happened yet are estimates. It’s now called **Year total**
and says so in its tooltip. It’s a full-year forecast; the dashboard donut is
the year-to-date view. The two are supposed to differ.

**New panel: “Where your take-home goes (YTD).”** The existing donut tells you
how your spending splits up. This one answers a more useful question — what
share of the money you actually brought home does each category use? The
unspent remainder is its own slice, so the shares add up to 100% of take-home
rather than 100% of spending. If you’ve spent more than you’ve earned so far
there’s no remainder to draw, so it lists the shares as a table instead of a
chart that would size the wedges wrong.

### v1.0.115 — Fixed the cut-off dot in the donut chart keys

With enough categories, the chart key ran out of room and silently spilled into
a second column that hung off the edge of the chart — you’d see a stray colored
dot and a sliver of text. The chart panel now grows to give every category its
own row in the key, so nothing gets clipped. Charts with only a few categories
are unchanged. Applies to the Dashboard and Reports donuts.

### v1.0.114 — “Paid for this year” was the wrong name for that checkbox

That checkbox never meant “I’ve paid this” — it means **“is there a charge for
this bill this year?”**, which is what makes the bill count toward your Total
monthly / annual and the expense grid. Ticked is correct for a normal bill, so
the ticked default was right but the label made it read like a claim you’d
already paid.

- Renamed to **“Applies to 2026”** (it shows the current year), with a hint
  that spells out when to untick it — only when *nothing at all* is due this
  calendar year, e.g. an annual bill whose next renewal is in 2027 — and states
  plainly that it isn’t a “have I paid it yet” flag.
- The matching table flag is now **“Not due this year”** instead of “Not paid
  this year”.

### v1.0.113 — History on *every* record, and no more modal jump

- **The History tab now covers every record type.** It was missing from
  Raises, Taxes, Selling, Credit scores, Savings rates, and Pay schedules —
  those six now record and show their edit history like the rest.
- **The modal no longer shrinks when you switch to History.** It holds the
  height the form was using, so the tab strip stays put under your cursor.

**On timestamps:** “added / last edited” only exists for records saved since
the feature shipped — that’s why some expense rows show a time and older ones
don’t. There’s no hidden record of when an older row was typed in, so rather
than invent one, older rows stay blank and fill in the first time you edit
them.

### v1.0.112 — The Expenses list is a standard table now

It was the last hand-built table in the app, so it was missing the treatment
every other table has. It now gets all of it:

- **Clickable bubbles** on Category, Source, Paid from, and Person — click one
  to narrow the list to just those rows, click again (or ✕ Clear filter) to
  clear.
- **Sortable headers** (click to sort, again to flip, a third time to reset).
- **⚙ Columns** manager with a saved layout, and four extra columns you can
  turn on: Applies to, Check #, Notes — plus the existing seven.

### v1.0.111 — The menu now reads like how you actually use it

The sidebar is grouped under four labels instead of one long list:

- **Money in** — Income, Paychecks, Selling, Class Actions
- **Money out** — Expenses, Bills & Subscriptions, Budget
- **Insights** — Reports, Calendar, Raises, Credit & Rates, Taxes
- **Setup** — Accounts, Import / Export, Settings, Help / Guide

Pages you touch daily sit above pages you visit now and then. **Raises** moved
down beside Credit & Rates (both are read-only analysis, not somewhere you log
money), and **Accounts** moved to Setup (you configure it once, then everything
else just references it). Nothing was removed and every page is still one click
away. The Help guide follows the same order automatically.

### v1.0.110 — Confirm your time zone in Settings

- New **Times & time zone** card in Settings showing the time zone Clover
  detected and your current local time, so you can check at a glance that
  “added / last edited” stamps are right.
- It’s read-only by design: timestamps are stored in universal time and shown
  in your device’s zone, so they’re correct on any device you sign in from. If
  the zone looks wrong, fix it in your computer or phone’s date & time
  settings — Clover follows it automatically.

### v1.0.109 — Every record keeps its own edit history

- Editing an **expense, income entry, paycheck, bill, account, or settlement**
  now shows a **Details | History** tab. History lists every edit with the date
  and exactly what changed — “Amount $42.80 → $51.25”, “Account Chase Checking
  → Amex Card”, “Subcategory Groceries → Dining Out” — plus when the record was
  first added.
- Changes are recorded automatically on save (no extra step), values read as
  names and dollars rather than raw ids, and each record keeps its most recent
  25 edits so a long-lived entry stays lean.

### v1.0.108 — When it was logged, and a tidier expense row

- The **Expenses list now shows when each row was logged** in small grey text
  under the date — “10:19 AM” if you logged it the same day, or “Jul 15,
  10:19 AM” if the entry’s date is a different day (so a bare time never sits
  misleadingly under another date). Edit a row and the stamp updates; hover it
  for the full “Added / Last edited …”.
- The **“for Aug 1, 2026” line moved next to the Description**, where it
  belongs — it describes the parking/toll, not the day the money left. Same
  small grey styling.

### v1.0.107 — Dollar fields look like dollars

- **Money fields always show two decimals.** A stored 21.2 now displays as
  **21.20**, and typing `21` becomes **21.00** when you leave the field — no
  more amounts that look like they’re missing a digit.
- **A `$` now sits inside every dollar field**, so it’s obvious the value is
  USD (percent fields like APY/APR correctly don’t get one). Applied to all
  ~25 money inputs — expenses, income, paychecks, bills, raises, taxes,
  selling, settlements — and paycheck deductions now read **−$**.
- **“Type of savings / investment” → “What it’s for”** — plainer English for
  the same question, with the same auto-fill and examples behind the ⓘ.

### v1.0.106 — Tooltips that show you an example

- Every field on the expense form now explains itself with a **concrete
  example** rather than a definition — e.g. Amount: “42.80 for a $42.80 grocery
  run”; Linked bill: “ComEd estimates $120/mo, the real July bill was $138.42”.
- **“Type of savings / investment”** now says what it’s *for*: it splits your
  Savings & Investments row into retirement vs taxable investing vs cash — e.g.
  $300 into a brokerage → Brokerage, $500 into a Roth → Retirement / IRA, $200
  into a rainy-day account → Emergency Fund. It follows the “Moved to” account
  automatically; you only change it when the purpose differs (a plain savings
  account you actually use as your Emergency Fund).
- Hints now rewrite themselves for transfers — “Amount” becomes “how much you
  moved”, “Paid from” becomes the account your paycheck landed in.

### v1.0.105 — A simpler expense form (especially for transfers)

- **“For which bill?” → “Linked bill (optional)”**, with a clearer hint: it’s
  only for when an expense *is* the payment for one of your recurring bills.
  It’s hidden entirely for savings/investment transfers.
- **“Source (subcategory)” → “Subcategory”** — it was never a “source” on an
  expense. For a transfer it reads **“Type of savings / investment”**.
- **Vendor is hidden for transfers** — moving your own money has no merchant.
- **Picking “Moved to” fills in the rest**: the subcategory follows the
  destination account’s type (a brokerage account → Brokerage, a retirement
  account → Retirement / IRA) and the description writes itself
  (“Transfer to Fidelity Brokerage”). Both stay editable, and anything you
  chose yourself is never overwritten.

### v1.0.104 — Log money moved into savings & investments

- New **Savings & Investments** expense category (added to existing accounts
  automatically) with subcategories for Brokerage, Retirement / IRA, 401(k),
  HSA, Emergency Fund, Crypto, College / 529, and Other savings.
- Pick it on an expense and a **Moved to** field appears for the destination
  account, while “Paid from” becomes **Moved from** — so a $300 move from
  checking into a brokerage is recorded as the transfer it is, with both ends
  traceable. The list shows it as `Checking → Brokerage`.
- It still counts toward the month (the money left your spendable pool, so your
  “left after everything” is right), but it’s labeled as moved, not spent.
- Note: a *pre-tax payroll deduction* (e.g. 401(k) taken before you’re paid)
  belongs on the paycheck as a deduction instead — this is for money you move
  yourself after being paid.

### v1.0.103 — APY column: just the date, and no missing dates

- The APY column now shows **only the date** under the rate (no “as of / recorded”
  word), so the column stays narrow — the full phrasing is in the hover tooltip.
- Accounts whose APY was entered before the date field existed now get a date
  automatically (stamped to today; editable per account), so every rate in the
  column shows one.

### v1.0.102 — One unified APY column for accounts

- The separate **APY**, **CD APY**, and **Savings APY (latest)** account
  columns are now a **single APY column** that shows the right rate for any
  account — a checking/savings/money-market account’s own APY, a CD’s APY, or
  (as a fallback) the latest rate you recorded on the Credit & Rates page.
- Each rate now shows its **date underneath** (“as of …” for a rate you entered
  on the account, or “recorded …” for one pulled from your rate history) — the
  way the old Savings column did. Add/Edit an account now has an **APY as of**
  date next to the APY (defaults to today when you set a rate).
- Fixes the APY you typed on a checking account not appearing — it lives in
  this one column now, which is shown by default. Existing custom column
  layouts are migrated automatically.

### v1.0.101 — Class Actions: durations, paid-by-year, and pay-range stats

- **Paid by year** — a breakdown card showing how much you were paid each
  calendar year (by payout date), with a bar for each year.
- **Duration insights** — new stat cards for **Avg time to pay**, **Fastest
  payout**, and **Slowest payout** (filed → first payout, in days), each naming
  the settlement, plus **Lowest paid** and **Highest paid** amounts.
- **Duration column** on the table: a *completed* duration (filed → first
  payout) for paid claims, or an *ongoing* day count for claims still awaiting
  payout.
- All of these respect the filter bubbles — click a Status/Method/Person to see
  the durations, ranges, and paid-by-year for just that slice.

### v1.0.100 — Clickable filter bubbles on the Class Actions table

- On the Class Actions table, the **Status**, **Method**, and **Person** values
  are now **clickable bubbles** — click one to narrow the list to just those
  entries, click it again (or ✕ Clear filter) to clear. The stat cards update
  to reflect what’s shown, matching how Bills & Subscriptions works.

### v1.0.99 — Class Action CSV import, APY on all accounts, fresh-JS on deploy

- **APY is now editable on (almost) every account.** The Current APY field
  shows for every account type except CDs (which have their own APY) and
  credit cards — so brokerage cash, retirement, sweep, and the rest can hold a
  rate. (If you didn’t see it before, a stale cached copy of the app was the
  culprit — see below.)
- **Class Action Settlements import moved into Import / Export**, working just
  like every other import: pick “Class Action Settlements”, upload a CSV, map
  the columns, preview, and import — with a downloadable **template**. The
  ⬆ Import button on the Class Actions page now takes you there.
- **Returning visitors always get the latest app.** The app’s scripts are now
  version-stamped, so a new release busts the browser cache instead of
  occasionally serving yesterday’s code.

### v1.0.98 — Help guide, fee categories, account APY & closing

- **New Help / Guide page** (left nav) explaining, in plain language, what
  every page and tab is for — a starting point for new users. It’s kept in
  step with the app as features change.
- **Bank Fees** and **Investment Fees** are now subcategories under the
  **Other** expense category (added to existing accounts automatically). A
  Chase-style checking monthly fee → Other → Bank Fees. If you had a separate
  “Investment Fees” category, its logged entries move into Other → Investment
  Fees automatically, and broker-fee imports default there too.
- **Current APY** field when adding/editing a checking, savings, money-market,
  or sweep account (plus an optional APY column).
- **Close an account** right from its Edit form: you get a warning of what’s
  tied to it — auto-pay bills, other bills paid from it, and bills that list it
  as a backup — and the close date is recorded. Closed accounts move to a new
  **Closed** tab on the Accounts page and can be reopened anytime.

### v1.0.97 — Class Action Settlements tracker

- New **Class Actions** page (left nav) to track the settlement claims you’ve
  submitted to and their progress — its first job is letting you **search to
  see whether you already submitted** to one.
- Each claim records: name, full case name/number, status (Not submitted →
  Submitted → Approved → Paid, plus Denied/Excluded), date filed, claim
  deadline, claim/confirmation numbers, payout method, estimated payout,
  proof-required flag, URL, notes, and a **payouts** list (a single claim can
  pay out more than once). Stat cards summarize tracked / submitted / awaiting
  payout / paid / total received. Sortable, searchable, customizable columns.
- **+ Income** on any row prefills an income entry (Other → Class Action
  Settlement) from the latest payout — nothing is added to income
  automatically.
- **Class Action Settlement** is now a default subcategory under the **Other**
  income category (added for existing accounts too).
- Import your existing list from a JSON file via **⬆ Import** (adds to this tab
  only; duplicates by name + date are skipped).

### v1.0.96 — Convert between expenses, bills & budget placeholders

- Every expense, bill, and budget placeholder now has a **Convert** button
  that changes what it is and carries all its details over (amount, category,
  account, person, notes):
  - An **Expense** → a **budget placeholder** or a **recurring bill**.
  - A **Bill** → a **budget placeholder** (or back to a regular bill), or a
    **one-off expense**.
  - A **Budget placeholder** → a regular bill, or a one-off expense.
- Budget placeholders and bills are the same kind of record (a recurring item
  flagged as an estimate), so switching between them is instant; converting
  to/from an expense moves the record to the right page and removes the
  original. Available from the Expenses list, Bills & Subscriptions, and the
  Budget page.

### v1.0.95 — IRA / estate distributions as income

- New **Retirement / IRA** income category (added automatically for existing
  data). Pick it on an income entry and a dedicated section appears for
  recording a retirement distribution — including an **inherited IRA from an
  estate**.
- Fields: **Distribution type** (Inherited IRA (Estate), Traditional/Roth IRA,
  401(k), pension, RMD, lump-sum…), **Payer / plan**, **Distributed from**
  (the account the money came out of, e.g. the estate’s IRA), and separate
  **Federal** and **State tax withheld** amounts.
- Enter the gross distribution and the withholdings, and the **net is computed
  for you** (gross − federal − state) — so your take-home is right in both the
  grid and the list. The Account field relabels to **Deposited to** (where the
  money landed), and Taxable defaults to Yes. The income list shows the payer
  and distribution type at a glance.

### v1.0.94 — Budget page for placeholders + monthly reconciliation

- **New Budget page** (in the nav under Bills & Subscriptions) gathers every
  bill you’ve flagged as a **budget placeholder** — the expected/future costs
  you want reflected before they’re real bills. Stat cards up top show the
  count of placeholders, your net monthly income, their estimated monthly and
  annual cost (with share-of-income bars), and how many are reconciled for the
  chosen month.
- **Monthly check-in.** Each placeholder gets a per-month row: **Log actual**
  (opens a pre-filled expense linked to the bill, so its estimate is replaced
  by the real amount for that month) or **Not used** (marks it reconciled
  without an expense — undoable). A month picker lets you reconcile any month
  of the year.
- **New-month reminder.** A few days into a new month, a banner on the Budget
  page — and an item on the dashboard’s ⚠ Attention strip — prompts you to
  enter last month’s actuals for any placeholder you haven’t confirmed yet.
- Placeholders are fully **editable from this page** (Edit/Remove), and a
  **+ Add budget placeholder** button creates one with the flag already set.

### v1.0.93 — Paychecks in the Income list + a leaner rewards form

- **Wages finally show in Income → List.** The list only ever showed
  manually-entered income, so paychecks (the source of truth for wages)
  were invisible there. Now they appear as their own rows — with a
  Paycheck/Income "Kind" badge, pay period, employer, method, gross and
  net — and Edit opens the real paycheck editor. The category filter and
  month picker cover them too.
- **The Income list gets the standard table treatment** it was owed:
  sortable headers (asc → desc → reset) and a ⚙ Columns manager with a
  per-user saved layout (Date, Kind, Category, Source, Account, Received
  via, Gross, Net, Person, Status, Notes).
- **Rewards entries only ask what matters.** Picking the Rewards category
  hides "Received via" and the Reinvested/Paid-out flags (they don't
  apply), the program dropdown lists **your** Reward programs from
  Settings (plus Other to type a one-off — the built-in issuer list is
  gone), and Reward type is a real dropdown (Cash back, Statement credit,
  Deposit, Gift card, Points, Miles, Crypto, Referral bonus, Other).
  Choosing **Deposit** reveals a "Deposited to" account picker so you can
  say which account the money landed in.

### v1.0.92 — Account dropdowns grouped by type

Every account dropdown now separates accounts by type — Checking, then
Savings, then Credit Card, and so on (in the account-type order), with
each group alphabetical inside. No more hunting for a card among savings
accounts.

### v1.0.91 — Expenses grew up

- **Templates for every CSV import.** Income, Expenses, Paychecks, and
  Bills & Subscriptions each get a ⬇ Template download in the import
  chooser (the broker/Poshmark imports already had theirs).
- **Expenses can finally say what they were.** New Description and Vendor
  fields ("Parking — Main St Garage" via "SpotHero"), shown as their own
  column in the List view. The account field is now labeled **"Paid
  from"** and its help text says exactly what it means — the account or
  card the money came out of.
- **Parking day / Toll issued day.** Pick a parking- or toll-flavored
  category or subcategory and a date field appears for the day the charge
  was actually *for* — pay today for the 25th's parking, and the list
  shows "for Jul 25" under the paid date. The field name follows the
  category.
- **Duplicate button** in the expense list — starts a new expense
  prefilled from an existing one, dated today.
- **Stat cards on the Expenses page**: Net monthly income, logged expenses
  for the month, recurring bills for the month (with logged payments
  replacing their estimates), and **Left after everything** — your net
  income minus both — each with a share-of-income bar.
- The CSV importer maps all the new fields (Description, Vendor, Applies
  to day, Check #).

### v1.0.90 — Collapsible Settings + privacy/terms/disclaimer page

- **Settings is navigable now.** All nine customizable lists (People,
  Income/Expense categories, Institutions, Reward programs, Gift card
  types, Tax forms, Paycheck methods, Check types) live inside one
  "Lists & categories" section — click its header to collapse the whole
  thing, or any inner card's header to collapse just that list. Pay
  schedules, New account defaults, and Years collapse too. What's
  collapsed is remembered per browser.
- **New [privacy page](privacy.html)** covering the privacy policy, terms
  of use, and a disclaimer (Clover is record-keeping, not financial/tax
  advice; verify important figures with a professional). Linked from the
  sign-in screen and the Settings help card — and it satisfies Google's
  privacy-policy requirement if the OAuth app is ever verified.

### v1.0.89 — Click a calendar day for details

Clicking any day with events on the Calendar grid opens a detail popup —
the full date, an event count, and every event with its complete label and
a type tag (Paycheck / Expected paycheck / Bill / CD). No more squinting at
chips that truncate long bill names; the whole cell is clickable, chips
included.

### v1.0.88 — Name your Google calendar

The first Connect now asks what to call the Google calendar Clover pushes
to (default "Clover"), and once connected a ✎ button renames it any time —
both in your Google account and in Clover's settings.

### v1.0.87 — Google Calendar sync (one-way push)

The Calendar page gains **Connect Google Calendar**. One Google sign-in
(client-side Google Identity Services — no server, no secrets; the OAuth
client id is public by design), and Clover creates a dedicated **"Clover"**
calendar in your Google account and pushes this month plus the next two:
paychecks, expected pay dates, bill renewals/due dates, and CD maturities
with their 7-day reminders. Strictly one-way — Clover never reads your
calendar. Every event carries a hidden id, so re-syncing updates and
removes instead of duplicating, and deleting the Clover calendar is always
safe (the next sync recreates it). After connecting, the button becomes
"↻ Sync to Google" with the last-synced time in its tooltip.

First connect shows Google's "unverified app" notice — expected for a
personal app in Testing; click Advanced → continue once.

### v1.0.86 — Expected pay dates on the Calendar

The Calendar now shows your pay schedule's expected pay dates ("TestCo
expected · ~$2,000.00") alongside recorded paychecks, bills, and CD
maturities. An expected marker disappears as soon as a real paycheck is
recorded within 4 days of it — so past dates you've entered show the
actual check, and future ones show what's coming.

### v1.0.85 — Missing paychecks tab + projection sources named

- **New "Missing" tab on Paychecks** (next to Paychecks and Upcoming): one
  place listing every paycheck that's gone missing — expected pay dates
  from your schedule that were never entered, plus recorded paychecks
  still unreceived once their pay date is 3+ days past. Bounced checks are
  excluded (that's a known event, not a missing one), and nothing here
  counts toward totals.
- **The Projected annual income panel says what it counts.** A line under
  the gross/net cards lists the income streams feeding the projection
  ("Wages, Dividends, Interest…"), and explains that net uses each entry's
  recorded net — take-home for paychecks — falling back to gross where no
  net was recorded.

### v1.0.84 — Customizable paycheck Method and Check type lists

Settings gains two new managed lists: **Paycheck methods** (Direct deposit,
Check, Office pickup… plus whatever yours are) and **Paycheck check types**
(Regular, Bonus, Reimbursement…). Add, rename, or remove entries and the
paycheck form's Method and Check type dropdowns — and the bulk-edit bar —
follow along. One caution baked into the card's description: keep
"Regular", since any other check type is treated as a one-time check and
excluded from salary math and raise detection. Existing paychecks keep
whatever value they have even if it's later removed from the list.

### v1.0.83 — Check numbers

Paper checks are traceable now:

- **Paychecks** get a "Check #" field that appears when the method is
  Check, Office pickup, or Other (hidden for direct deposit), plus an
  optional Check # table column and CSV import mapping.
- **Expenses** get an always-available "Check #" field; the list shows it
  under the paying account.
- **One-time bills** get a "Check #" field too (recurring bills don't — a
  new check every cycle wouldn't fit one field), with an optional column
  in Bills & Subscriptions.

### v1.0.82 — Synchrony savings APY updates itself

Synchrony's website exposes a public rates feed (api.syf.com) that allows
browser access, so Clover now reads it directly — no server involved. When
you open Credit & Rates → Rates, it checks once a day whether Synchrony's
High Yield Savings APY changed and logs a new dated entry automatically
(tagged "(auto)" in the toast); there's also a "↻ Sync Synchrony APY"
button to check on demand. It only runs if you actually have Synchrony
(an account or past rate entries), and it logs under whatever institution
name you already use. Built as a registry, so other banks with similar
public feeds can be added the same way.

### v1.0.81 — Zero stat cards say $0.00

"Spending · Jul" showing just a line was the app's grid convention for
zero ("–") leaking onto a big stat card, where it reads like something's
broken. The dashboard Key numbers now show an explicit $0.00 when a value
is zero, and the Spending card explains its scope — logged expenses only;
recurring bills live in the "Recurring / mo" card and both feed the
"Net" math.

### v1.0.80 — Stat-card progress bars, raises panels, cancelable layout edits

- **Progress bars on the Bills & Subscriptions cards.** Total monthly,
  Total annual, Left after subs, and % of net income each get a slim bar
  showing their share of your net income (red for cost, green for what's
  left; hover for the exact figure). Overspending past 100% fills the bar
  red.
- **The raises page's top sections are panels now** — "Since last raise"
  and "Employer profiles" drag, resize (full/half/quarter, half height),
  collapse, and remove/re-add exactly like dashboard panels, with the same
  vertical packing.
- **"✕ Cancel changes" while editing layouts** — on the Dashboard, Reports,
  and Raises, entering Edit layout now snapshots the arrangement; Cancel
  puts everything back the way it was, while "Done editing" keeps it.

### v1.0.79 — Budget placeholders

New "Budget placeholder" checkbox on bills — for a future cost you know is
coming (the $27 utility that becomes $180 once you move in). It counts
toward Total monthly / annual and the expense grid so your budgeting and
income planning reflect reality-to-be, but it can't be mistaken for an
actual bill: its amounts render with a ~ prefix, and it carries a
clickable "Budget est." tag (filter to see all your placeholders at once,
with the stat cards following).

### v1.0.78 — Salary years fill the Year gross / Year net columns

For annual-salary raises and year records, the salary and its net are the
year figures — but the All Raises table's Year gross / Year net columns
only read the hourly-entry fields, so salary years showed "—" there while
the numbers sat under New gross / New net. Those columns now mirror the
salary figures (slightly muted, with a hover note), matching how the YoY
table and the Actual $/hr math already treated them.

### v1.0.77 — Actual $/hr, honest raise cards, and panels that pack tight

- **Actual $/hr columns on All Raises** (default): year gross ÷ hours
  worked and year net ÷ hours worked — for salary years it uses the salary
  itself, for hourly years the recorded totals, so you see what your time
  really earned either way (hover shows the math).
- **Employer profile adds "Reported year totals"** — gross and net summed
  from the Year gross/net figures entered on raises and year records.
- **"Since last raise" cards fixed** — they anchored to the most recent
  *entry*, so a "no new raise" year record reset the counter. They now use
  the most recent real raise.
- **Panels: quarter width, half height, and no more empty space.** The
  width button now cycles Full → Half → Quarter (half of a half). A new
  ⇕ height button caps a panel at half height (content scrolls inside).
  And the panel grid packs vertically — a short panel snaps up under the
  one above it instead of stretching to its tallest neighbor, killing the
  blank stretches in the screenshot. Works on Reports panels too; phones
  keep the single-column layout.

### v1.0.76 — Dashboard expenses donut matches the grid + % on every pie

- **Expenses by category (YTD) on the dashboard now uses the exact same
  numbers as the expense annual grid** — logged payments plus
  recurring-bill estimates, with all the grid's rules honored (linked
  payments overriding estimates, one-time bills in their due month,
  "not paid this year" exclusions). Previously it counted logged payments
  only, so it disagreed with the grid whenever bills were involved.
- **Every pie/doughnut states each slice's share.** The reports doughnuts
  (income by category, expenses by category, expenses by payment method)
  now append the percentage to each legend label — "Streaming · 70.6%" —
  like the dashboard donuts already did.

### v1.0.75 — Cross-basis previous + readable durations

- **Previous bridges bases via annual totals.** A raise whose prior record
  is on a different basis (e.g. a salary raise following an hourly year)
  no longer shows an empty Previous — when both sides have an annual
  figure (the salary itself, or the hourly year's recorded gross annual
  earned), the comparison runs on those totals: Previous shows the prior
  year's annual figure (/yr), and Change $/% is computed against your own
  annual figure, with a hover explaining it.
- **"At this pay" adds a human breakdown** under the day count —
  "797 days (2 yrs, 2 mo, 5 days)" — for both finished and still-counting
  pay levels.

### v1.0.74 — Flat-year records, orphaned-category rescue, inflation verdicts

- **"No new raise — year record only."** A new checkbox on the raise form
  logs a year where pay stayed flat: same gross/net, plus that year's
  hours and totals. These rows render in a lighter grey in both tables
  (data points, not raises), don't break the "At this pay" duration or the
  raise count, and show as +0% against that year's inflation in the YoY
  table — the honest picture of what a flat year cost you in real terms.
- **Bills with a deleted category are visible again.** A bill or logged
  expense pointing at a category that no longer exists (deleted or merged
  in Settings) used to vanish from the expense grid silently — the likely
  cause of streaming bills not showing. They now appear in a
  "⚠ No matching category" row, counted in totals, with a hover explaining
  to edit them and re-pick a category.
- **Verdict column** on the YoY table: a green "Beat inflation" or red
  "Didn't beat inflation" tag next to the Real figure.

### v1.0.73 — Real-vs-inflation now spans the whole stretch at the old pay

Spotted by use: a raise in 2022 after flat pay since 2018 was being
compared against 2022's inflation alone, making it look like it beat
inflation by a mile when prices had actually been climbing for four years.
The inflation column is now **"Inflation since prior raise"** — the CPI-U
annual averages compounded across every year since the previous raise
("16.5% over 4 yrs", hover for the exact span) — and Real uses the proper
ratio adjustment, (1 + raise) ÷ (1 + inflation) − 1. Raises in consecutive
years behave as before (single-year inflation).

### v1.0.72 — Clarify that inflation is already YoY

The YoY-raises footnote now says explicitly that the inflation column is
itself a year-over-year figure (CPI-U annual average % change vs the prior
year) — the same basis as your raise %, which is what makes the "Real"
column a fair comparison. The header stays as-is since inflation rates are
always quoted YoY; only the explanation needed to say so.

### v1.0.71 — Hours worked on any raise basis

The "Hours worked that year" field now shows for every raise basis — not
just Hourly rate. Salaried (and per-paycheck) folks who track their hours
get the same Hours (yr) and Hours-vs-prior-yr columns, and it shows what a
salary really earned per hour. The year's total-paid fields stay
hourly-only, since a salary already implies them.

### v1.0.70 — Bills search + "Paid for this year"

- **Live search** above the Bills & Subscriptions table — type and the
  table filters as you go (name, vendor, category, subcategory, account,
  frequency, priority, status, notes), with the stat cards following what's
  shown.
- **"Paid for this year" checkbox** next to the renewal date, on by
  default. The Total monthly / annual cards are normalized figures — an
  annual bill renewing next year still counts, assuming this year's charge
  happened. When it didn't (nothing due this calendar year), untick the
  box: the bill drops out of the stat cards and the expense grid until
  January, when the flag resets automatically. Skipped bills show an amber
  "Not paid this year" flag (clickable, like the others).

### v1.0.69 — YoY raises: basis & employment tags, hourly-vs-salary math, hours trend

- **New YoY columns**: "Amounts are" (Per paycheck / Annual salary / Hourly
  rate) and Employment (Full-time / Part-time / …) — both clickable tags.
  Click one to filter the YoY table to just those raises, and the raise-%
  chain **recomputes over what's shown** (a chip explains, ✕ clears).
- **Hourly years compare against salaries properly.** Year gross and Year
  net columns show each year's annual figure — the recorded total for an
  hourly year, the salary itself for a salary year — and when the chain
  crosses from hourly to salary (or back), the raise % is computed on
  those annual totals instead of comparing a $17/hr rate to a $52,000
  salary. The % gets a hover note when it's an annualized comparison.
- **Hours trend**: Hours (yr) shows in the table, with a "Hours vs prior
  yr" % column (+20.0% = worked a fifth more hours than the prior recorded
  year).

### v1.0.68 — Raises follow-ups: honest totals, hourly year figures, tidy tables

- **"Total paid (gross)" now says what it counts.** It always summed every
  recorded paycheck for that employer across all titles — but if older
  years were never entered into Clover, they aren't in the number. The
  line now spells that out ("from N recorded paychecks, all titles — years
  not entered in Clover aren't counted") so a low-looking total is
  explainable at a glance.
- **Hourly raises can record the year's reality.** When a raise's basis is
  Hourly rate, three extra fields appear: hours worked that year, and the
  year's total gross and net pay — things a salary implies but hourly work
  doesn't. Optional table columns (Hours (yr) / Year gross / Year net) and
  CSV columns carry them.
- **YoY table sorts newest-first** by default, matching the raises table
  below it — which now has a proper "All raises" title.

### v1.0.67 — Raises: sortable YoY table, inferred previous, duration that reads right

- **The YoY-vs-inflation table caught up to the table standards** — sortable
  headers with the 3-click cycle and its own ⚙ Columns manager.
- **Inflation data extended back to 2010** (2010–2014 CPI-U annual averages
  added), so raises from those years get their Real (vs inflation) figure.
- **Previous is inferred when left blank.** A raise without a Previous
  amount now assumes the same employer's prior recorded raise (same
  per-check/annual/hourly basis) was the previous pay — shown slightly
  muted with an explanation on hover — which also fills in the Change $/%.
  A new "Doesn't follow the prior raise" checkbox on the raise turns the
  inference off when the comparison doesn't apply, and rides along in the
  CSV as a "Standalone" column.
- **"Since prior raise" became "At this pay."** The duration column now
  reads the way you'd expect: how long each pay level lasted, measured to
  the employer's next raise — and the latest raise counts up to today
  ("1,644 days · counting") since nothing has replaced it yet.

### v1.0.66 — Clickable Priority / Status / Flags filters with live stat cards

- The Priority, Status, and Flags badges on Bills & Subscriptions are now
  clickable, like the colored Category/Frequency/Account tags — click
  "Essential", "Trial", or "Auto-pay" to show only those bills (click
  again or hit ✕ Clear filter to undo).
- The stat cards now follow whatever the table is showing: filter to
  Essential and Total monthly / Total annual / Left after subs / % of net
  income all recompute from just the displayed (active) bills, with a
  "filtered view" note so a narrowed total is never mistaken for the full
  picture.

### v1.0.65 — Employment type on raises

Each raise can now state the employment type as of that pay change —
Full-time, Part-time, Seasonal, Contract, Temporary, or Per diem. It shows
as a colored badge column on the Raises table, on the employer profile
(latest known type), and rides along in the CSV import/export/template.

### v1.0.64 — Hourly raises

The raise "Amounts are" choice gains **Hourly rate** alongside Per paycheck
and Annual salary — for hourly jobs, enter the new (and previous) rate
directly. Amounts show /hr in the table, change $ and % work the same, and
the CSV import/export/template carry it.

### v1.0.63 — Raises: position titles + salary-basis amounts + net

- **Position title on every raise.** Record the title that came with a pay
  change — promotions show up properly now. It's a default table column,
  the employer profile shows your current position, and the CSV
  import/export/template all carry it.
- **Per-paycheck or annual salary.** A new "Amounts are" choice on each
  raise: enter amounts per paycheck (as before) or as annual salary
  figures — the form relabels itself, the table shows /check or /yr next
  to amounts, and change $ / % work either way. Older rows keep meaning
  per-check.
- **New net (optional).** Track your take-home after the raise alongside
  gross, on whichever basis you picked.
- Old raise CSVs still import — the previous "New gross per check" header
  is recognized alongside the new one.

### v1.0.62 — Source drill-downs on Expenses (and Income's Other) + projected income panel

- **Expense categories now show where the money came from.** Expanding a
  category adds one row per source account under the existing subcategory
  rows — e.g. Investments → a row per brokerage the fees were charged to.
- **Drill-down rows are a shade lighter** (label and numbers) so it's clear
  they're detail that's already counted in the rows above — applied to the
  new expense source rows and the income grid's source breakdowns
  (Rewards / Interest / Dividends).
- **Income's "Other" category breaks down by source too** — one row per
  type/description (Lawsuit, Gift, Rebate, a case name…), like Rewards and
  Interest already did.
- **New dashboard panel: 📈 Projected annual income** — projected gross and
  net for the year, from the average of the months elapsed so far (avg / mo
  × 12). It appears at the end of your dashboard automatically; drag it
  where you want it.

### v1.0.61 — Broker-import fees on by default

"Import these fees as expenses" is now ticked by default (untick to leave
them out), and the Fee category dropdown gets the same amber attention
glow — it's pre-filled with your investment-fee category as a best guess,
and the glow stays until you've clicked or changed it, so the guess never
slips through unseen.

### v1.0.60 — Import decisions you can't miss + interest gets its own account

- **Unset decision dropdowns now glow.** Selects in the import flow that
  still sit on their empty default ("— no account —") get an amber
  border + soft glow until you make a choice, so they can't be scrolled
  past. The glow clears the moment you pick something.
- **Money-market interest asks for its own account.** The interest section
  of the broker import previously reused the dividends account silently.
  It now has its own "Record interest under" picker — the cash / sweep
  account is often a different Clover account than the brokerage — and
  the automatic already-recorded skip is judged against that account.

### v1.0.59 — One-time bills, smarter bill fields, links & masked account numbers

- **One-time bills.** The Frequency dropdown gains "One-time (not
  recurring)" — for a bill that happens once (a repair, a deposit, an
  annual event you won't repeat). The date field becomes a plain "Due
  date" that never rolls forward, the bill stays out of the monthly/annual
  recurring totals, shows on the Calendar as "due" (not "renews"), and
  lands in the expense grid only in its due month.
- **Category-aware fields.** The new account-number field renames itself to
  match the category — Policy # for Insurance, Member # for Memberships,
  Loan / account # for Loans & Credit Cards — and an "Interest rate
  (APR %)" field appears only for loan/credit categories (with an optional
  APR column in the table).
- **Vendor URL + Payment URL.** Alongside the existing vendor link there's
  now a Payment URL (where you actually go to pay). A new optional Links
  column shows "Site ↗ / Pay ↗", and a bill's vendor name under its title
  is now a clickable link.
- **Masked customer/account number.** The new Account / customer # field
  shows only •••• and the last 4 digits — in the table, click it to
  reveal/hide; in the edit form it unmasks only while you're clicked into
  the field.

### v1.0.58 — Money Market & Cash / Sweep account types + editable tax-forms list

- **Two new account types**: Money Market and Cash / Sweep — for things
  like a broker's insured money market that holds your uninvested cash.
- **Tax forms are now a managed list.** Settings → Tax forms holds the form
  names offered by every tax-history picker (federal form, state form, and
  itemized form costs). It ships seeded with common federal forms and you
  can add, rename, or remove entries if the IRS changes things — see
  irs.gov/forms-instructions-and-publications for the official catalog.

### v1.0.57 — Ameriprise activity import (dividends, money-market interest, fees)

The broker import now recognizes Ameriprise portfolio-activity CSVs
alongside M1 Finance and Schwab. To get the file: ameriprise.com →
Portfolio → Activity → All transactions, set your date range, download —
the import screen says this too, and has an Ameriprise template download.
What it does with the rows:

- **Dividend payments** import as Dividends income with their ticker, with
  the same duplicate review as other brokers.
- **Money-market interest** (the insured money market / cash sweep) gets
  its own section and imports as Interest income — payments already
  recorded under the chosen account are skipped automatically.
- **Charges** (e.g. quarterly maintenance fees) can come along as expenses,
  defaulting to your investment-fee category.
- **Journals** (transfers between accounts) are never imported.

PDF statements aren't supported — reliably reading numbers out of PDF
layouts isn't something a client-side app can do safely, and the activity
CSV covers the same data for any date range, including past years.

### v1.0.56 — CD maturity reminders a week ahead

CD maturity dates were already on the Calendar; now each CD also gets an
amber reminder event 7 days before it matures ("… matures in 7 days
(Jul 20, 2026)") — enough lead time to decide on rolling over vs.
withdrawing before the bank's auto-renew window closes. Reminders cross
month boundaries correctly (an Aug 3 maturity reminds on Jul 27).

### v1.0.55 — Account dropdowns are always alphabetical

Every account dropdown — Add income, Add expense, a bill's payment and
backup accounts, and the dividend import's "record under" picker — now
sorts accounts A→Z automatically, no matter what order they were added in.
(The institution picker has been alphabetical since v0.3.1; accounts had
been left in insertion order.)

### v1.0.54 — Deduction amounts obviously auto-subtract + Year overview wage deductions

- **Deduction amounts are entered as positive numbers** — Clover subtracts
  them from gross automatically. That was always true but nothing said so;
  now each deduction amount field has a − sign in front of it, an
  "e.g. 150.00" placeholder, and a tooltip spelling it out. If a minus was
  typed (or imported) anyway, it's normalized to positive so the math never
  doubles up.
- **Year overview gains a "Wage deductions" column** — what your paycheck
  jobs withheld each year (taxes, 401(k), insurance…), computed as gross −
  net across recorded paychecks where both amounts are known.

### v1.0.53 — Expense grid: subcategories, honest past years, and Housing for everyone

- **Recurring bills now land on their subcategory rows.** In the expense
  annual grid, a bill assigned to a subcategory (e.g. HOA dues under
  Housing → HOA) shows its monthly estimate on that subcategory's row
  instead of a lump "Recurring bills" line. Bills without a subcategory
  stay in a "↻ Recurring bills (no subcategory)" row. Every amount that
  includes a recurring estimate gets a small ↻ marker (hover it for the
  explanation), so estimates and logged actuals are distinguishable at a
  glance.
- **Year switching on Expenses actually changes the numbers now.** Bills
  have no start/end history, so their estimates were being projected into
  past years identically — switching from 2026 to 2023 looked like nothing
  happened. Recurring estimates now apply from the current year forward;
  past years show logged expenses only, with a note explaining why. Reports
  charts follow the same rule.
- **"Mortgage / Rent" is now "Housing" for existing data too.** v1.0.50's
  seed rename and default subcategories only applied to brand-new accounts.
  A one-time migration now renames your "Mortgage / Rent" group to Housing
  (skipped if you already made your own Housing group) and adds the missing
  default subcategories (HOA, Property Tax, etc.) to seed-named categories —
  purely additive, never touching or renaming anything you created.

### v1.0.52 — Columns button shares the filter row

On Paychecks and Bills & Subscriptions, the ⚙ Columns button sat alone on
its own row below the filters, wasting a strip of vertical space. It now
sits on the same row as the filter dropdowns, kept to the right. Pages
without a filter row (Accounts, Taxes, Selling, etc.) keep the button on
its own right-aligned row as before.

### v1.0.51 — Recovered items lost to a usage-limit cutoff

Three requests from earlier in the build got dropped when a session hit its
usage limit; this release closes them out.

- **New dashboard panels now actually show up.** Panels added in later
  releases (like "💳 Best card to use today" and "Taxes") never appeared if
  you had already customized your dashboard layout — the saved layout didn't
  know about them. Saved layouts now surface newly shipped panels at the end
  automatically, and removing a panel is remembered properly, so deliberate
  removals stay removed. Same fix applies to Reports panels. One-time note:
  any panel you removed before this release will reappear once — remove it
  again and it sticks.
- **Reward program is now a real dropdown.** When adding a Rewards income
  entry, the program field previously used a type-ahead suggestion box that
  hid your list too well. It's now a proper dropdown with your reward
  programs from Settings listed first, then common issuers, plus an "Other /
  type manually" option for one-offs.
- **Years, explained and extendable.** The top-bar year dropdown (and every
  year tab strip) always covers 2020 through next year and rolls forward
  automatically every January — nothing to maintain. New Settings → Years
  card lets you add older years (for back-filling pre-2020 history from old
  spreadsheets); added years appear everywhere years are offered, and
  removing one just hides it from the dropdowns without touching its data.

### v1.0.50 — Default subcategories (HOA gets a home) + missing Bills & Subs columns

- Fresh installs now seed useful default subcategories on the expense
  categories (Utility → Electric/Gas/Water/Sewer/Trash, Insurance →
  Auto/Home/Renters/Life/Health/Pet, Auto → Fuel/Maintenance/Registration/
  Parking & Tolls, and so on), so you don't have to build the obvious lists
  by hand. The old "Mortgage / Rent" seed group is now **Housing**, with
  Mortgage, Rent, **HOA**, Property Tax, and Home Maintenance subcategories —
  giving HOA dues a proper home. Existing data is untouched: seeds only apply
  the first time an account is set up, so add any of these you want from
  Settings → Categories (e.g. an "HOA" subcategory under your housing group).
- The Bills & Subscriptions ⚙ Columns manager was missing several fields the
  edit form already captures. Added **Subcategory** (colored clickable tag,
  filters the table like Category), **Vendor**, **Backup account**,
  **Priority**, and **Status** as optional columns — all sortable, all
  hidden by default so nothing shifts until you turn them on.

### v1.0.49 — Colored, clickable tags on Bills & Subscriptions
- The **Category, Frequency, and Account** columns on Bills & Subscriptions now use the
  same colored value tags as Accounts — each column its own color, each value its own
  shade — and **clicking a tag filters the table** to that value (e.g. click "Monthly" or
  "Streaming"), with a clear-filter chip.

### v1.0.48 — Gross / Net toggle on the income grid
- The income **Annual grid** now has a **Gross | Net** toggle: Net shows true take-home
  amounts — paycheck-backed categories (Wages, Acting) switch to their recorded net,
  while dividends, interest, rewards, and sales are already net so they stay put. The
  header total follows ("$X net received").

### v1.0.47 — Dividend import: accounts, specials; per-account grid rows; donut %
- Duplicate checks are now **account-aware**: importing to a *different* "Record under"
  account treats a matching date/stock/amount as a **new payout** (a note says how many
  such rows were recognized), and switching the account re-evaluates the review live.
- **Special dividends** are recognized (e.g. Schwab "Special Dividend"), labeled in the
  preview, and never collide with a regular dividend of the same amount on the same day —
  in the file or against what's already recorded.
- The income grid's **Dividends** row now expands **per account** (each M1 account and
  Schwab on its own row), falling back to the broker name when no account is linked.
- The dashboard **income/expense donuts show each slice's %** in the legend.

### v1.0.46 — Expected tax forms checklist
- The Taxes page now shows **"Expected tax forms"** for a chosen year, derived from what
  you've tracked: a **W-2 or 1099-NEC per employer** (set "Pay reported on" in each pay
  schedule — it also shows on the employer profile), **1099-INT** when banks paid $10+
  interest (banks named), **1099-DIV** per broker, a possible **1099-B** for investment
  sales, **1099-K** for marketplace sales (Poshmark), and **1099-MISC** for settlements
  of $600+. Hover any form for a plain-English explanation. A checklist, not tax advice.

### v1.0.45 — Panel resizing (snap)
- Dashboard and Reports panels can now be **resized** in ✎ Edit layout: a ⇤/⇥ button on
  each panel header snaps it between **half** and **full** width (no freestyle dragging —
  it always stays on the grid). Saved with your layout.

### v1.0.44 — Paycheck-count bubbles
- In the income grid, the Paychecks rows (and each employer row) now show a small **×N
  bubble** next to each month — so 3-paycheck months stand out (highlighted amber at 3+),
  with a total-count bubble on YTD.

### v1.0.43 — Reports: year tabs + customizable panels
- Reports now has **year tabs** (like Paychecks) and the same **✎ Edit layout** panel
  system as the dashboard — drag to reorder, remove/add report panels, collapse by
  header. Layout saved per account.

### v1.0.42 — Raises: CSV, inflation comparison, employer profiles
- Raises can be **imported/exported via CSV** (template included).
- With 3+ raises at an employer, a **YoY vs inflation** table shows each raise's %,
  that year's US inflation (CPI-U annual average), and the **real** gain/loss after
  inflation.
- **Employer profiles** on the Raises page: days/years employed (from a new **hire
  date** on the pay schedule), total gross/net ever paid, estimated **total hours** and
  current **gross/net hourly** (from a new hours-per-check field), and the salary change
  since your first recorded raise.

### v1.0.41 — Tax returns know their state
- Tax returns now record the **state filed in**; picking a state fills the state-form
  suggestions with that state's actual forms (e.g. IL → IL-1040, IL-1040-X, Sch IL-WIT,
  Sch M, Sch ICR), with a heads-up for no-income-tax states. Optional "State filed in"
  column, included in the CSV export/import/template.

### v1.0.40 — Account columns, colored value filters
- Accounts gained **CD APY**, **CD maturity**, and **Savings APY (latest)** columns (the
  savings rate pulls the newest entry you've recorded under Credit & Rates for that
  institution, with its recorded date).
- **Type, Institution, Owner, and Beneficiaries are now colored value badges** — each
  column has its own color, each distinct value its own shade — and **clicking one
  filters the table** to that value (e.g. click "CD" to see all CDs), with a clear-filter
  bar.

### v1.0.39 — Selling page + Poshmark import
- New **Selling** page: import your Poshmark **My Sales Report** CSV (avatar → My Sales →
  My Sales Report → email it to yourself) and every completed sale lands in a detailed,
  customizable table — listing/order dates, SKU, order id, title, department/category,
  brand, color, size, bundle/offer/NWT flags, cost, order price, shipping/label/packaging
  fees, **your earnings**, a computed **Profit** column, buyer info, sales tax, and notes.
- Duplicates (same order id + title + price) are skipped automatically, sales route to
  the right **year**, imports are **undoable**, and a **template** + **CSV export** are
  built in.
- **Earnings roll into your Selling income automatically** (like paychecks → Wages), with
  a "↳ Sales" row in the income grid.

### v1.0.38 — Import fixes, best-card panel, reward polish
- **M1 duplicate fix**: same-day payouts with different **Posted Dates** (e.g. the same
  dividend hitting two of your M1 accounts) are no longer flagged as duplicates — the
  posted date now tells them apart, and review lines show both dates.
- The dividend import's account picker is now "**Record dividends under**" with an
  explanation: it tags the dividends to one of *your* Clover accounts (the broker file
  doesn't say which internal account paid).
- **💳 Best card to use today** is now a dashboard panel (add it via ✎ Edit layout if
  you've customized your dashboard).
- Rewards: the **program** field suggests your reward programs from Settings, a new
  **Order confirmation #** field, and **Gross is greyed out and mirrors Net** (rewards
  are always take-home).
- The income grid's "Avg" column is now labeled **"Avg / mo"** (with an explanation on
  hover), and the template-download row on Import/Export aligns properly.

### v1.0.37 — Paycheck deductions breakdown
- Pay schedules can hold a **pay-stub sample**: the per-check line items between gross and
  net (Federal Withholding, Social Security, Medicare + the additional Medicare tax, State
  Withholding, 401(k), insurance… plus your own custom items). A **"Where the gross goes"**
  card on Paychecks multiplies the sample by the regular checks received that year, so you
  can see what each deduction cost you per year — and it checks that gross − deductions
  matches your expected net.
- Paychecks now have a **Check type** (Regular / Bonus / Reimbursement / Adjustment /
  one-time) shown as a badge. This assumes a **salary** — every regular check about the
  same — and one-time checks are excluded from the deductions math and raise detection.

### v1.0.36 — Tax history CSV import / export
- The Taxes page can now **export your history to CSV**, **import from CSV** (duplicates
  skipped automatically), and download a **template** showing the exact format — including
  itemized form costs and the extended/amended fields.

### v1.0.35 — Employer rows in the income grid + clearer dividend review
- In the income **Annual grid**, the "↳ Paychecks" row under Wages/Acting now **expands
  to one row per employer**, showing what each employer paid you month by month.
- The dividend import review is much clearer: every flagged duplicate cites its **CSV row
  number** and, for in-file repeats, the row it matches ("open both rows in Excel to
  compare"); the summary says which **date column** is used (M1's "Date", not "Posted
  Date"); and **dividend-related fees are their own labeled section** — listed with row
  numbers and an explanation — so they can't be mistaken for the dividends preview below.

### v1.0.34 — Raises tracker
- New **Raises** page (under Paychecks): log each raise per employer — date, new gross
  per check, previous gross, change in $ and %, **days between raises**, and an ongoing
  **"days since last raise"** counter per employer while you're still employed there.
- **⛏ Detect from paychecks** scans your recorded paychecks for gross-per-check changes
  and proposes them as raises for review — increases pre-checked, decreases (usually a
  one-off bonus reverting) left unchecked.

### v1.0.33 — First-pay-of-year anchor + employer tags
- Pay schedules can record the **first pay date of this year**: period #1 anchors exactly
  there, so the whole year's expected checks, period numbers, and gross/net line up with
  your actual pay year even when the rhythm shifted from last year.
- The **Received** stat card on Paychecks now lists **which employers paid** during the
  selected year (e.g. "Main Job · Acting Gig").

### v1.0.32 — Toolbar, colored priorities, sort reset
- The **⚙ Columns** button now sits directly **above each table, on the right** — same
  spot on every page (Paychecks, Bills & Subscriptions, Accounts, Credit & Rates, Taxes).
  Layouts stay saved per account, and Reset to default is inside the manager.
- **Priority flags are color-coded** on Bills & Subscriptions: Essential red, High amber,
  Low green.
- **Sorting can be reset**: click a column a third time to return to the table's default
  sort (headers say so on hover).

### v1.0.31 — Schwab dividend import + broker templates
- The dividend importer now fully understands **Schwab (ex-TD Ameritrade) transaction
  exports**: all their dividend spellings (Qualified Dividend, Non-Qualified Div, Qual Div
  Reinvest, Pr Yr Cash Div, Special Qual Div…), reinvestment read straight from the action,
  qualified/non-qualified captured, ADR/foreign-tax fees offered as expenses — and interest
  rows deliberately skipped so they can't double-log against your interest history.
- **Template downloads**: the import screen offers sample M1 Finance and Schwab CSVs so
  the expected format is never a mystery.

### v1.0.30 — Taxes dashboard panel, per-form costs, form explanations
- New **Taxes** dashboard panel: your most recent tax year's **net outcome** (refunds
  minus payments, amendments included, with Extended/Amended badges) plus **lifetime
  refunded and paid** totals.
- Tax filings can now record **itemized per-form costs** (e.g. 1040 $150, Schedule C
  $75) when the CPA breaks out the bill — informational, kept separate from the total
  prep cost since they may already be included in it.
- **Every tax form now explains itself**: hover a form name (dotted underline) for a
  plain-English description of what it's for, and the add/edit form shows the meaning
  live as you type.

### v1.0.29 — Import dividends from your broker
- New **⬆ Import dividends** on the Income page: upload a broker **activity export**
  (M1 Finance now; Schwab format supported for when you have one) and Clover pulls out
  just the **dividends** — purchases are never imported, but they're used to tag payouts
  that were **↻ Reinvested** into the same stock.
- **Duplicate safety**: anything matching an existing entry's date + stock + amount (or
  repeated inside the file) goes to a review list where you choose **Merge (skip)** or
  **Add as separate** — so overlapping M1 exports can't double-log dividends.
- Optionally imports **dividend-related fees** (e.g. that $0.05 ADR debit) as expenses in
  a category you pick, in the same batch. Everything is one **undoable** import.
- Qualified / non-qualified is captured when the broker provides it (Schwab does); the
  symbol and reinvested tag now show in the income List.

### v1.0.28 — Tax history section
- New **Taxes** page: log each year's filing — the **federal and state forms** used, whether
  each came back as a **refund or owed** (and how much), **who prepared it** (your CPA) and
  **what they charged**, whether you **filed an extension**, and the filed date.
- **Amendments**: an **Amend** button on any year prefills a 1040-X / state-X amendment for
  that year with its own numbers; the original row gets an "Amended" badge.
- Summary cards total refunds, payments, and prep costs across all years; the table is
  sortable with customizable columns like the rest of the app.

### v1.0.27 — Customizable dashboard + Income mix panel
- The **Dashboard is now made of panels** you control: click **✎ Edit layout** to drag
  panels into a new order, remove ones you don't want (✕), and add them back (＋). Click
  any panel header to collapse/expand it. Your layout is saved to your account.
- New **Income mix (YTD)** panel: how much of this year's income comes from **interest,
  dividends, and investments** — in dollars and as a share of both **gross** and
  **take-home (net)** income.

### v1.0.26 — Customizable columns on Credit & Rates and Year overview
- **⚙ Columns** on the Credit scores and Savings rates tables (per-tab), and on the
  **Year overview** table in Reports (choose which yearly metrics to show).

### v1.0.25 — Customizable columns on Accounts
- **⚙ Columns** on the Accounts page too, with optional **Beneficiaries** and **Notes**
  columns.

### v1.0.24 — Customizable columns on Bills & Subscriptions
- The **⚙ Columns** manager (show/hide/reorder) now also works on **Bills & Subscriptions**,
  with optional **Person** and **Notes** columns. Column layouts are saved per table.

### v1.0.23 — Customizable paycheck columns
- New **⚙ Columns** button on Paychecks lets you **show/hide** columns and **reorder** them
  (↑ / ↓). Adds optional columns too: **Period start**, **Period end**, and **Notes**.
- Your column choice is saved to your account and applies everywhere the paychecks table
  shows (current, upcoming, all-years).

### v1.0.22 — Missing paychecks in the table + Upcoming tab
- Missing paychecks (expected but not recorded) now appear as **greyed rows right in the
  paychecks table**, each with a **Record** button — instead of a separate panel. They do
  **not** count toward Gross/Net/Received totals until you record them.
- A new **Upcoming** tab switches the table to your **future** scheduled paychecks (with a
  countdown), so you can see what's coming and record one early if needed.
- The ↻ Refresh moved up next to the tabs.

### v1.0.21 — Fix biweekly pay dates drifting a day
- Fixed a bug where biweekly/weekly pay dates (and weekly/biweekly bill renewals) could
  land a day early after a daylight-saving change — e.g. a Friday payday showing as
  Thursday in the second half of the year. Dates now step by whole calendar days and stay
  on the weekday of your first pay date, so entering that date is all it takes.

### v1.0.20 — Refresh button on missing paychecks
- The Missing-paychecks panel has a **↻ Refresh** button that re-pulls the year's data and
  recomputes against your pay schedule — handy if a change (like merging employers, or a
  paycheck added elsewhere) didn't show up automatically.

### v1.0.19 — Merge / rename employer
- New **⇄ Merge employers** button on Paychecks: relabel every paycheck (and any matching
  pay schedule) from one employer name to another — e.g. rename "Main Job" to "Director of
  Support", or merge two names into one. This fixes a schedule and its paychecks being
  filed under different names, so the missing-paycheck detection lines up.

### v1.0.18 — Bill price-change tracking
- Clover now remembers each bill/subscription's amount over time. When you change an
  amount, it records the new price with the date.
- Each bill row shows a small **trend arrow** — ▲ (up, red), ▼ (down, green), or – (no
  change) — with a tooltip of the last change.
- A **Price history** chart at the bottom of Bills & Subscriptions lets you pick a bill
  and see its amount over time, with a summary: how many times it rose, when it last
  rose, and the net change since the first recorded price.

### v1.0.17 — Pay-schedule employer picker + nicer missing section
- The pay-schedule **Employer** is now a **dropdown of your existing paycheck employers**
  (with counts), so a schedule pairs to the right job instead of every period showing as
  "missing" from a name mismatch. A schedule pointed at an employer with no paychecks is
  flagged ("no matching paychecks"); switch it to the real one to reconcile. New jobs can
  still add a fresh employer.
- The **Missing paychecks** section was redesigned as a clean card grid (period, date,
  amount, Record) instead of a cramped chip list.

### v1.0.16 — Pay schedules & missing-paycheck detection
- New **pay schedules** (Settings, and a "Pay schedule" button on Paychecks): tell Clover
  how a job pays — **weekly, biweekly (26/yr), semimonthly (24/yr), or monthly** — with a
  known pay date to anchor from.
- Paychecks then shows a **"Missing paychecks"** strip: expected pay dates you haven't
  recorded yet, each with its period number and expected amount and a one-click **Record**
  that prefills the paycheck form (date, period #, period start/end, gross, net, employer).
- **Period numbers are never blank** — if a paycheck has none, the number is derived from
  your pay schedule and shown (subtly) so periods stay consistent.

### v1.0.15 — Renewal dates auto-advance
- A recurring bill's **renewal/due date now rolls forward automatically**. Set the day
  once (e.g. the 8th) and an active monthly bill always shows next month's 8th, an annual
  one shows next year's date, etc. — so an active bill is never overdue or blank and you
  never have to reset it. (Inactive/canceled bills keep their last date, shown muted.)
- The **Calendar** now shows recurring bills on every month they land, not just the one
  month the stored date happened to fall in.

### v1.0.14 — Net monthly income is annualized
- The **Net monthly income** figure now sums your net pay over the trailing 12 months
  and divides by 12, so the occasional "extra" biweekly paycheck is spread evenly and
  the number doesn't jump around month to month. (With under a year of pay history it
  divides by the months you have.)

### v1.0.13 — Net monthly income = paychecks only
- The **Net monthly income** figure (Bills & Subscriptions, and the dashboard "Should
  be left" basis) now comes **only from paycheck take-home**, averaged over the months
  you were paid. Interest, rewards, and other one-off income no longer distort it, so it
  reflects your regular pay.

### v1.0.12 — Rewards net = gross
- Reward income has no tax withheld, so its **Net now auto-fills to equal the Gross**
  whenever net is left blank — on both CSV import and manual entry. Reward rows in the
  List now show a Net figure instead of a dash.

### v1.0.11 — Fix net-income average, add Received-via column
- Fixed the **Net monthly income** figure (Bills & Subscriptions, and the dashboard
  "Should be left"): it now averages over the months that actually had a **paycheck**,
  so a month with only a small reward or interest deposit no longer drags the average
  down. It reads as a normal month's take-home again.
- The income **List** now has a proper **Received via** column (Venmo, PayPal, check…),
  visible for every category including Other.

### v1.0.10 — Grid breakdowns, "via" in list, rewards Person, paychecks All view
- **Annual grid**: expanding **Interest** now breaks it down by bank/institution, and
  **Rewards** by reward source — one row per source with its monthly totals (instead of
  by subcategory).
- The income **List** now shows how money arrived ("via Venmo/PayPal/check…") under the
  account, so imported Received-via data is visible.
- The rewards import CSV now includes a **Person** column.
- **Paychecks** has an **All** tab next to the years that shows every year's paychecks
  together (sorted, with combined totals) for cross-year review.

### v1.0.9 — Auto net income, sortable paycheck timing, Period alignment
- **Bills & Subscriptions** no longer asks you to type your net monthly income — it's
  now computed automatically as your average take-home per month (averaged over the
  months that have income, falling back to the most recent prior year so a new month
  or new year never reads as $0). The dashboard "Should be left" uses the same basis.
- **Paychecks**: the days-early/on-time/late tag is now its own **Timing** column —
  cleaner than sharing the Received cell, and sortable (earliest to latest).
- Fixed the **Period** column so the number lines up under its header.

### v1.0.8 — Other-income detail, net-based "left over", fuller import preview, button polish
- **Other income** now has dedicated **Type** (Lawsuit, Gift, Stimulus, Rebate, Winnings…)
  and **Description** (e.g. the class-action case name) fields, shown in the add/edit form
  when the category is Other, and importable as their own CSV columns. Income import also
  gained a **Received via** column (Venmo, PayPal, check…).
- The dashboard **"Should be left / mo"** and monthly **"Net"** cards now calculate from
  **take-home (net) income**, not gross — so the number reflects money left after taxes.
- The **CSV import preview** now shows every column you mapped (up to 8 sample rows), not
  just date/amount/category, so you can sanity-check the whole row before importing.
- Buttons no longer wrap or vary in size — the **+ Add** buttons in Settings (and all
  primary/ghost buttons) are now uniform.

### v1.0.7 — Reward source & type
- Reward income entries now have dedicated **Reward source** (Chase, Amex, Coinbase,
  Fetch, Ebates, ReceiptPal, Microsoft…) and **Reward type** (cash back, statement
  credit, gift card, crypto…) fields, shown in the add/edit form when the category is
  Rewards. Both are importable as their own CSV columns and appear in the income List.

### v1.0.6 — Chart date range on Credit & Rates
- The credit-score and savings-rate charts now have a "Chart range" selector: view
  all time, a single year, or a custom From/To date window. The table below stays
  full so you can still edit any entry; only the chart narrows to the chosen range.

### v1.0.5 — Bulk-edit paychecks
- Paychecks table now has a checkbox column with select-all/clear, so you can pick
  several pay dates at once and apply a Method (Direct deposit, Office pickup, Other…)
  or Status to all of them in one action — handy for fixing a batch of pickup methods
  without editing each row.
- The selection bar updates in place as you check rows, so the table doesn't jump or
  lose your scroll position.

### v1.0.4 — Per-year tabs
- Income, Expenses, and Paychecks now show a row of year tabs when you have data in
  more than one year — click to jump between years (kept in sync with the top-bar
  year selector).
- Coalesced store change-notifications into one render, fixing a duplicate-render
  glitch when several years load at once.

### v1.0.3 — Fuller paycheck import + multi-year CSVs
- Paycheck CSV import now maps Person, Period #, Period start/end, Status, and
  payment Method (previously only date/gross/net/employer/notes).
- A CSV can span multiple years — each row is routed to the correct year
  automatically on import, and one Undo removes the whole multi-year batch.

### v1.0.2 — CSV import for Bills & Subscriptions
- The importer now supports Bills & Subscriptions as a target, and that page has
  its own "Import CSV" button. Frequency, priority, and status text are normalized;
  category text is matched to your categories; monthly/annual equivalents compute
  automatically. Imports are batched and undoable like the others.

### v1.0.1 — Per-page CSV import
- Added an "Import CSV" button to the Income, Expenses, and Paychecks pages that
  jumps straight into the importer pre-set to that dataset — no need to pick the
  target manually.

### v1.0.0 — Phase 9: polish & first stable release
- Added an in-app "How Clover works" guide (Settings) covering paycheck→income and
  bill→expense roll-ups, backups, and privacy.
- Security review: rules locked to the owner's account ID (anonymous access is
  denied), noindex, no secrets or financial amounts in client logs, no debug pages.
- All nine build phases complete — the app is feature-complete and stable.

### v0.9.2 — "Should be left / month" stat card
- Added a Dashboard card estimating the money that should be left over in a typical
  month: your take-home (or average income) minus recurring bills minus average
  spending — the "unallocated income" figure from the spreadsheets.

### v0.9.1 — Phase 8 (part 2): CSV import
- Import transaction CSVs (income, expenses, or paychecks) into the selected year:
  upload → columns auto-map to Clover fields (adjustable) → preview → import.
- Category/account/person text is matched to your existing records; unmatched rows
  fall back to a category you choose. Dates and amounts are parsed from common
  formats; likely duplicates are detected and skipped.
- Every import is a batch shown in an import history, with one-click **Undo**.
- CSV parsing via PapaParse (lazy-loaded from CDN).

_Why:_ completes import/export — your prior-year spreadsheets can now come in, and
any mistake is one Undo away.

### v0.9.0 — Phase 8 (part 1): Export & backup
- New Import / Export page. **Full backup**: download everything (settings,
  categories, accounts, bills, and every year of income/expenses/paychecks) as one
  JSON file, and **restore** it from that file.
- **CSV export** for income, expenses, and paychecks (selected year), plus your
  full bills and accounts lists.
- CSV *import* (mapping/preview/dedup for old spreadsheets) is the next piece.

_Why:_ data safety and portability first — your data is never trapped.

### v0.8.1 — Phase 7 (part 2): Calendar
- New Calendar view: a month grid plus an agenda list showing paychecks, bill/
  subscription renewals, and CD maturities, colour-coded, with month navigation
  and a "Today" jump. Today is highlighted; on mobile, days show compact dots.

### v0.8.0 — Phase 7 (part 1): Reports
- New Reports page with a chart gallery for the selected year: income vs expenses
  by month, net cashflow, wages gross vs net, and doughnuts for income by category,
  expenses by category, and expenses by payment method.
- Year-overview table: income, expenses, net, dividends, interest, and rewards
  per year across all your years (loads each year on demand).

_Why:_ turns the raw entries into the trends and year-over-year comparisons the
spreadsheets were really for. (Calendar view comes next.)

### v0.7.3 — Savings rates tracked by institution
- The Savings Rates tracker now records APY per **bank/institution** (Ally,
  Synchrony, …) instead of per individual account — matching how rates actually
  work. Pick from your institutions list (or type one); each bank is charted as
  its own line. Any older account-based entries are read via the account's
  institution.

### v0.7.2 — Bills roll into Expenses
- Renamed "Subscriptions" to **Bills & Subscriptions** (utility bills like ComEd
  belong here alongside streaming, etc.).
- Active recurring bills now roll into the **Expenses** annual grid automatically
  at their normalized monthly cost — no double entry — shown as a "↻ Recurring
  bills" row per category, with an **Include bills** toggle to hide them.
- Expenses can be **linked to a bill** (e.g. the actual ComEd amount for a month);
  the logged actual overrides that bill's estimate for that month, so nothing is
  double-counted.

_Why:_ recurring bills and one-off spending now live in one clear picture, mirroring
how paychecks roll into Income.

### v0.7.1 — "Last day" statement dates & field alignment
- Credit-card statement/due days can be set to "Last day" for cards that cut on
  the last day of the month (handles months without 31 days). The float estimate
  resolves it to each month's real last day.
- Fixed vertical misalignment of the account modal's day-field inputs (labels that
  wrapped to different line counts pushed their boxes out of line); inputs now line
  up consistently.

### v0.7.0 — Phase 6: Dashboard
- New Dashboard (the default view): KPI cards for this month's income, spending,
  recurring/month, net, and projected annual income & expenses (annualized from
  YTD + subscriptions).
- Attention strip: subscriptions renewing within your warning windows and
  late/missing paychecks.
- Two doughnut charts — income by category and expenses by category (YTD) — plus
  an upcoming-renewals list and a recent-activity feed across income, paychecks,
  and expenses.

_Why:_ pulls every section together into one at-a-glance snapshot of the month
and the year.

### v0.6.0 — Phase 5: Credit scores & savings rates (first charts)
- New Credit & Rates page with two tabs:
  - **Credit scores** — log date/score/provider; charted as a line per provider
    (Credit Karma, Chase, Amex, bureaus…) over time, plus a sortable table.
  - **Savings rates** — log date/account/APY; charted as a line per account so you
    can compare how each bank's rate moves, plus a sortable table.
- Introduces charts via Chart.js (lazy-loaded from CDN on first use); charts are
  responsive and fall back gracefully if the library can't load.

_Why:_ recreates the credit-score history and APY-tracking sheets, and adds the
charting foundation the Reports phase will build on.

### v0.5.0 — Phase 4: Paychecks
- New Paychecks page: expected vs. received dates with automatic days-early/late,
  gross/net, employer/source (main job and acting/side gigs), person, pay-period
  number and start/end, status (Received/Expected/Late/Missing/Bounced/Manual),
  and payment method. Sortable table, status filter, and an "upcoming / outstanding"
  strip highlighting unpaid checks.
- Summary cards: Gross YTD, Net YTD, received count, outstanding count.
- Paychecks are the source of truth for wages: each paycheck's gross rolls into
  its mapped income category (Wages, Acting, …) on the Income grid automatically —
  so wages are never entered twice. Received/Manual-deposit checks count; unpaid
  ones don't.

_Why:_ recreates the paycheck spreadsheet (expected-vs-received tracking) and ties
earnings into the income view without double entry.

### v0.4.1 — Phase 3 (part 2): Expenses annual grid
- New Expenses page with an Annual Grid (expense category × Jan–Dec + Total YTD +
  Average, collapsible to subcategories, grand-total row) plus a List view for
  one-off/actual expense payments, filterable by month and category.
- Add/edit expense modal (date, category → subcategory, account, person, amount,
  notes), all fields tooltip'd. Recurring bills stay on the Subscriptions page;
  this is the cash-basis actuals side.

_Why:_ completes the expense picture — normalized recurring costs on Subscriptions,
and actual month-by-month spending here, both in the spreadsheet-style grid.

### v0.4.0 — Phase 3 (part 1): Subscriptions & recurring bills
- New Subscriptions page for recurring bills and subscriptions, with a
  frequency→monthly-equivalent engine: weekly/biweekly/monthly/quarterly/
  semiannual/annual plus every-N-months and every-N-years (so a $120/yr sub shows
  as $10/mo, a bi-monthly $220 bill as $110/mo).
- Each row shows amount, frequency, monthly-equivalent, annual cost, % of net
  income, next-renewal with 7/14/30/60-day warning badges, payment account, and
  priority/status/auto-pay flags. Sortable columns; filter by status and category.
- Summary cards: editable net monthly income, total monthly, total annual, and
  "left after subs" — mirroring the expense spreadsheet's unallocated-income line.
- Add/edit modal with every field tooltip'd, including backup payment account.

_Why:_ this reproduces the recurring-expense spreadsheet as a live, sortable view
with normalized monthly costs and renewal alerts. (Part 2 — the expense annual
grid and one-off expense payments — comes next.)

### v0.3.6 — Account beneficiaries & credit-card float
- Accounts now capture beneficiaries; savings/CD/brokerage/retirement accounts
  without one are flagged "No beneficiary" so you can spot gaps.
- Credit cards can store static statement-open/close and due days. From these,
  Clover estimates each card's "float" — days until a purchase made today would
  be due — and highlights the best card to use today for the longest interest-free
  window.

### v0.3.5 — Field tooltips & personalized "Me" tag
- Added ⓘ tooltips to every field in the income and account forms explaining
  what each is for (e.g. why income asks which account: to see income by
  account, like dividends per broker).
- The default "you" person is now labeled "Me (<your first name>)", taken from
  your Google account. Rename it (or any person/institution/reward) by clicking
  its name in Settings; the label updates everywhere it's used.

### v0.3.4 — Sortable tables, flag tooltips & configurable defaults
- Account table columns are now sortable by clicking the header (toggles asc/desc,
  with a caret on the active column) — via a reusable sortable-table helper.
- Added tooltips (ⓘ) to the account flags explaining each one, especially the
  difference between "Used for income" (money in) and "Used for expenses" (money
  out).
- New Settings card "New account defaults" controls which flags start checked when
  adding an account; "Used for expenses" no longer defaults on.

### v0.3.3 — Account rollover linking
- Accounts can now link to the older account they replaced — for CDs that get a
  new account number each time they mature and roll over. Set "Continues account
  (rollover)" on the new account and it ties the history together.
- The predecessor is automatically marked inactive and badged "Rolled over"; the
  successor shows a "↳ rollover of …" note so the chain is clear.

### v0.3.2 — Fix modal horizontal scroll
- Fixed the account modal overflowing horizontally (scrollbar) when the CD type
  was selected. Form field rows now shrink to fit; modals never scroll sideways.

### v0.3.1 — Alphabetized institution picker
- The bank/broker list in the account form is now sorted alphabetically so it's
  easier to scan.

### v0.3.0 — Phase 2: Income tracker + Annual Grid
- Per-year data documents (`finance/{uid}/years/{yyyy}`) loaded on demand and
  persisted (debounced), with the year driven by the top-bar year selector.
- **Annual Grid** — the spreadsheet-style view: income category groups × Jan–Dec
  plus Total YTD and Average, collapsible to per-subcategory rows, with a grand
  total row. Averages divide by months that have data (matching the sheets).
- **List view** — sortable transaction table filtered by month (top-bar) and
  category, with gross/net, account, person, and status.
- **Add/edit income** modal: date, category → dependent subcategory, account,
  person, gross/net, status (received or pending/expected), expected date,
  received-via, taxable, reinvested/paid-out flags, notes, and optional
  symbol-level dividend detail (symbol/action/qty/price) shown for dividends.
- Pending/expected income is tracked but excluded from grid totals (actuals only).

_Why:_ this is the first section that directly replaces a spreadsheet — the
Annual Grid mirrors the income sheet while the entry form captures every field
the sheets tracked.

### v0.2.0 — Phase 1: data layer, Settings & Accounts
- Client data store with Firestore persistence (debounced) and forward-compatible
  seeding of sensible defaults on first run.
- **Settings**: manage people (you/joint/others), income & expense category groups
  with subcategories, and catalogs of institutions, reward programs, and gift-card
  types — all pre-seeded with generic options and fully user-extensible.
- **Accounts**: full add/edit/remove with institution (autocomplete from catalog),
  type (incl. CD/brokerage/retirement), last-4, owner, active/auto-pay/rewards
  flags, notes, and CD term/APY/maturity fields shown for CD accounts.
- Shared modal (no backdrop-close, top-right ✕) and top-center toast system.
- SemVer now shown in the browser tab title alongside the sidebar.

_Why:_ establishes the data foundation and the two setup screens every later phase
depends on (categories and accounts are referenced by income, expenses, and more).

### v0.1.2 — Owner lock
- Locked access to the owner's Firebase UID in both `firestore.rules` and the
  client gate. The setup banner clears once the signed-in user is the owner.

_Why:_ finishes the private single-user security boundary — only the owner can
read or write finance data; everyone else is denied at the rules layer.

### v0.1.1 — Branding assets & setup fix
- Added a Clover-branded 404 page (wired into the site-root 404 redirect map).
- Added full favicon set (SVG, 16/32 PNG, ICO), apple-touch and PWA icons, and a
  1200×630 social preview image with OpenGraph/Twitter meta.
- Fixed the account-ID banner: it now shows whenever the app isn't yet locked to
  an owner (with a copy button), instead of only when Firebase was unconfigured.
- Added a "not authorized" screen for non-owner sign-ins.

_Why:_ the account ID is needed to lock down access, and it stopped showing once
the real Firebase config was added; also gives Clover its own identity assets.

### v0.1.0 — Phase 0: auth & app shell
- Initial scaffold at `dev/clover/`.
- Light white + green theme with CSS design tokens (dark-theme-ready).
- Left sidebar navigation, top bar with year/month selectors and search.
- Google sign-in gate with One Tap hook (activates once configured).
- Firestore security rules with owner-UID allowlist; deploy config.
- Navigable placeholder pages for every planned section.

_Why:_ establishes a real, testable foundation and the auth boundary before
any financial data or features are built.

## Roadmap

| Phase | Focus |
|------:|-------|
| 0 | Auth & app shell ✅ |
| 1 | Data layer, Settings, categories, accounts ✅ |
| 2 | Income tracker + Annual Grid ✅ |
| 3 | Subscriptions & expenses ✅ |
| 4 | Paychecks ✅ |
| 5 | Credit scores & savings rates ✅ |
| 6 | Dashboard ✅ |
| 7 | Reports & calendar ✅ |
| 8 | Import / export ✅ |
| 9 | Polish, security review → v1.0.0 ✅ |

### Planned: Cost creep report (your own inflation rate)

A Reports panel that answers "what is this service doing to me over time, and
is it worse than inflation?". Netflix at $7.99 three years ago and $10.99 now is
a 11.2% a year rise; US inflation over the same stretch was not. Seeing those two
lines together is the point of the feature.

**Already in place**

- Every bill keeps a `priceHistory` of `{date, amount}`, each point being the
  price from that date on. A point is added whenever the amount changes (dated
  by the owner since v1.0.185; future points carry `sched: true` until their
  day), with a seeded baseline for bills that predate it.
- Bills & Subscriptions already charts **one** bill's price history, with a trend
  summary (number of increases, when it last rose, change since the first point).
- Reports is a panel system, so a new view drops in beside the existing ones.
- `clover-fomc.yml` is the working precedent for reference data that keeps itself
  current: a monthly GitHub Action parses the official source, commits only when
  the values actually change, refuses to write anything that fails validation, and
  the app falls back to the last good file. No server of ours, and no Claude.

**What this needs**

1. **Editable price history, first.** Since v1.0.185 a price change carries a
   start date (past or future), and the bill dialog lists every dated price with
   its date and amount editable. What is still missing is a way to add an
   older price that was never entered, such as "it was $7.99 in 2023". Until
   that exists, most charts start the day the bill was added, so the Netflix
   example cannot be drawn yet.
2. **A comparison view**, rather than one bill at a time: every service on one
   chart, indexed to its own starting price so a $9 service and a $200 one are
   comparable, with month and year views.
3. **A rate per service**, annualised from first to latest price (CAGR, not a
   naive total), so services can be ranked by how fast they climb.
4. **US CPI alongside**, as a reference line and a per-year figure.

**Open decisions**

- *Which inflation number.* Headline CPI-U (all items) is what people mean by
  "inflation" and is one series. CPI by category (streaming sits under cable and
  satellite service) is a far more honest comparison for a given bill, but it is
  several series and a mapping from each Clover category. Headline first is the
  smaller, clearer build.
- *Where the number comes from.* The BLS publishes CPI openly. Their v1 API needs
  no key, which matters: a keyless source keeps this a plain scheduled job with no
  secret to store or rotate. Parsing the published table, the way the FOMC job
  parses the Fed calendar, is the fallback.
- *How often.* CPI is monthly, but a yearly figure is what pairs with "this bill
  rose 11% in 2024". A monthly refresh matches the FOMC job and is more than
  enough; the data file carries both the annual averages and the latest month.

**Honest limit:** the quality of this report is the quality of the price history
behind it. Bills added recently will show a short line, and a service whose old
prices are never entered will show no trend at all. The report should say that
plainly on screen rather than implying a flat line means a frozen price.

