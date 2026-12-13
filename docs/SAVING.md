# Projects and saving

Saving works as in any desktop program, and the same as in the offer app (Pasiūlymai, `/offer/`, "Failas"). The code is
`src/ui/15-file.js` (+ `15-file.css`), with its corrections to the live app in `file_patches.py`. The tests are
`test/ui/file_test.py` (the everyday cases), `test/ui/file2_test.py` (two tabs, the cloud, view only, a full storage, undo) and
`test/ui/cloud_test.py` (two computers signed in to a stand-in for the workshop's database, `test/ui/cloudmock.py`).

## What the person sees

The top bar of a project, left to right:

| | |
|---|---|
| ⌂ | the start screen (all projects). It never asks: the open project stays as it is, with its unsaved changes. On the start screen ⌂ goes to all the workshop's apps (`/hub/shopfloor/`), as the offer app's ⌂ does. |
| **Failas** | the File menu (below) |
| 💾 | Išsaugoti — Ctrl+S (⌘S on a Mac). The shortcuts work in any keyboard layout (a Russian one too: the key's place). |
| ↶ ↷ | undo / redo — Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y. They follow typing at once; pressed while typing in a field, the field is left first and its value is the step undone. A number typed is kept as the number at once (not its text until the field is left), so Save, then leaving the field, is no change and one number is one step. |
| the name | the project's name, typed in place. A **dot** after it while there are unsaved changes; the page title then starts with "•". |

**Failas** (on the start screen too; what needs an open project is greyed out there):

- **Naujas projektas** — the start screen's "new project" card (the name comes first: the CNC files are named after it)
- **Atidaryti…** — Ctrl+O. A search field and every saved project, newest first (↑ ↓ move through them, Enter opens); "Iš failo…" imports a `.json`
- **Naujausi** — the six newest; ✓ on the open one, "neišsaugota" when it has unsaved changes
- **Išsaugoti** — Ctrl+S · **Išsaugoti kaip…** — Ctrl+Shift+S
- **Importuoti iš failo (.json)…** · **Eksportuoti į failą (.json)** (what is on the screen)
- **Atkurti ankstesnę būseną…** — the version history (it was the 🕘 button)
- **Debesis: prisijungti… / atsijungti…** — the workshop sign-in (the cloud chip at the bottom left does the same)

The menu: arrows, Home / End, Esc; Tab leaves it; Back closes it. The dialogs — the version history too — keep the focus
inside, Esc closes them, Enter confirms, and nothing behind them (undo, Save, Open) sees a key. Undo covers every change,
a material's photo or colour too (each look is kept once, a step names it by its fingerprint — `NV_LOOKS`); a project just
made has nothing to undo.

## Two copies of the open project

- **The working copy** — what is on the screen. Every change is kept in this browser at once (`dbKurejas.current`), and
  while it differs from the saved project also under the project's own name (`dbKurejas.wc.<id>`). A tab remembers its
  own project (`sessionStorage`), so a reload, a crash, a closed tab, or a second tab with another project loses nothing:
  the project opens again — in this tab after a reload, from the start screen or File → Open anywhere — with its dot. The
  start screen marks every project with kept unsaved changes "neišsaugota". Save, "Neišsaugoti" and deleting the project
  take the kept copy away — only the one this tab kept: the same project with unsaved changes in another tab keeps its own,
  and a tab whose copy another tab's Save took away writes it again. A kept copy carries the tab that kept it and the saved
  version it was changed from; a reload takes the tab's own copy, and a tab with no unsaved changes of its own the saved
  project — never `dbKurejas.current`, which another tab may have written since.
  Another tab's unsaved changes of the same project that this tab's take the place of are kept as a version first.
  Which tabs are open: each marks itself (`dbKurejas.alive.<tab>`, renewed every half minute, taken away when its page goes —
  a reload too). A duplicated tab (the browser copies `sessionStorage`) finds the other one's mark and takes a name of its
  own, so the two never count as one. A new tab opens the last project as saved, not another open tab's unsaved changes;
  the changes kept by a tab now closed it takes up as its own, as that project's card would. A reload on the start screen
  stays on the start screen.
- **The saved project** — the project list (`dbKurejas.lib`) and, when signed in, the cloud (`cloud.js` pushes whatever
  is written to the list). Other computers, Nesting and the project cards read this one. It changes only on:
  - Išsaugoti / Išsaugoti kaip…;
  - the commands that make a project: create (with the materials of the creation card), the example, import, a copy
    (the card's ⋯, the view-only lock's "copy"), a version copied out of the history;
  - marking a project as produced, taking the mark off, and its new version (`65-produced.js`).

"Unsaved changes" means the working copy is not the saved project and was changed since the saved version it was opened
as. A newer save from elsewhere — another tab, the cloud's pull, another computer — is not a change of this screen: a
screen not changed since it was opened (or saved) takes the newer save at once, as a program reloads a file changed
elsewhere (no dot, nothing to undo into). A screen once changed keeps what it shows — even undone back to how it was
opened, it is then compared with the newer save, so the dot stays and Save writes it — and its Save keeps the other save
as a named version first ("Išsaugota kitur", "išsaugota kitur — pakeista vėlesniu išsaugojimu") and says where it is. So
neither Save nor the question's default ever writes an older copy over a newer one unrecoverably, and nothing says
"saved" that is not. The copies are compared as the app fills them in by itself — the cabinets as `openProject()` reads
them (`normCab`; a cabinet saved without an id is compared by its place, as it gets a new id each time it is read), a
material look as `openProject()` keeps it, cutouts drawn in an earlier builder2 converted alike (`nvCutsConv`), and the
layout the Layout stage makes the first time it is shown (`room.js` `ensure`) — so opening or looking at a project is
never a change to it. Undo back to the saved state takes the dot away. A project the list does not have (deleted in
another tab or on another computer) is a change only once it is changed here (then Save goes through Save as); untouched,
it is not kept back, so a deleted project does not return.

Save with nothing changed writes nothing (the list's order and times stay). Save reads the list back: only a project
really in it is "saved" — its kept copy dropped, the offer app told. Renamed in the bar to the name another project has,
Save says so first (their files would be named the same) and saves on the second Save, as Save as does. If the browser
storage is full, the dot turns red, each Save says so and not "saved", and the unsaved changes stay kept
(`saveFailed()` is overridden); the red dot is that project's — another project opened is not marked. When even the kept
copy does not fit (`nvfKeepFailed`), the dot is red, a message says the changes are only in this window, and closing the
page asks as the browser does. Signed in, the cloud follows the list a moment later (`cloud.js`), so Save says "Išsaugota
šiame kompiuteryje — siunčiama į debesį…" and, once a sync that started after it has come back, "Išsaugota ir debesyje" —
or that sending failed (`nvfCloudSt`, called by `cloud.js`). "In the cloud" means the cloud has that very save
(`BuilderCloud.has`: the time it was sent with); a failure is said only of a sync that started after the Save (an earlier one
did not carry it); no answer in 70 seconds is said too ("dar nenusiųsta … bus bandoma vėl"). The dot's words say "išsaugota
debesyje" only then; while it is on its way "siunčiama į debesį"; offline or after a failed sync "šiame kompiuteryje (debesis
nepasiekiamas)"; when the cloud refused the session, "debesiui reikia prisijungti iš naujo" — and the chip and File → Debesis
then sign in again (not "sign out?"). A Save's time is its own and after the save it replaces (even with this computer's
clock behind the other's), so the cloud's newest is always the last save.

View only (someone else edits the project, `locks.js`): the live `save()` keeps the change only on this screen, so a
change has the dot, the title's "•", the question when leaving and the browser's question when the page closes; it can be
undone. It is a change only if the project differs from the saved one — opening the Layout or Drawings stage is not, and
the screen keeps following the editor's saves. Losing the lock with unsaved changes keeps the dot; leaving the project
(⌂) keeps them as the project's unsaved changes ("neišsaugota"). Getting the lock with unsaved changes kept from before
keeps them (a newer save in the cloud is kept as a version by Save, as above), and their Save goes to the cloud like any
other. The screen follows the editor's saves as it follows another tab's (`nvfFollow`), so the saved version it is compared
with and undo start from the newest. When the one editing leaves (the lock is free — asked every 20 seconds while viewing),
this window edits: "… baigė redaguoti — dabar redaguojate jūs", changes made while viewing kept. A duplicated browser tab is
an editor of its own (the lock's device, `hub.lockdev.v1`, is renewed while the tab it was copied from is open).

### Two computers (the cloud, `cloud.js`)

The cloud is written as a careful program writes a shared file: a project goes up only if the cloud still has the save this
browser last had of it (a PATCH conditional on `updated_at`; a new one is added only if it is not there). Otherwise the two
saves met, and the later one is the project:
- this computer's save is later: the other computer's save is kept here as a named version ("Išsaugota kitur") and said,
  then this one goes up;
- the other's is later: it is the project here too, and this computer's save becomes a named version ("Išsaugota šiame
  kompiuteryje") — said; an untouched screen shows the newer one, a changed one keeps its changes.
A save made offline is the same when it goes up. The versions go to the cloud merged with the other computers' (not replaced),
so either version can be restored on either computer. A delete does not remove a save it could not have seen (made after
what the deleting computer had) — the project comes back, said; a project deleted elsewhere goes from this list, the open one
too: its screen stays, untouched it is not kept, changed its Save goes through Save as. A newer save of the open project
pulled from the cloud is taken as another tab's: an untouched screen follows it ("Atnaujinta: rodomas naujausias
išsaugojimas iš kito kompiuterio", what it showed kept as a version), a changed one keeps its changes. A request that does not
answer in 30 seconds counts as failed, so one that hangs does not stop the saves after it.

"Later" is the order of the saves, not of the computers' clocks, with one rule above it: **the one editing wins.** A save made
by the window that holds the project's lock is the project even when another computer's save has a later time (its clock
ahead, or a window that lost the editing and did not know yet); that other save is kept as a version. Before counting on it,
the push asks the lock itself (`lock_beat` with the editing window's device): a window that has lost the lock without knowing
it yet is not the editor, and its late save becomes a version of the editor's. `locks.js` marks which window of this browser
edits which project (`dbKurejas.editing.<id>`, refreshed every 2 s); `cloud.js` reads that mark.

What a sync decides is checked again against the list as it is when the data has come: a Save made while a sync was bringing
something stays (it goes up next, compared there), a project deleted here meanwhile is not brought back, and a delete made
while this browser's save was still going up does not delete a later save from another computer (the project comes back,
said). Two saves with the same time are the same save only with the same content. The record of what this browser sent
(`dbKurejas.cloud`) is shared by its tabs: every change to it is read-modify-write, and every decision reads it as it is then,
so a tab never takes another tab's sent save for one of its own.

A project deleted elsewhere while open here untouched is forgotten as the last open project too, so a reload or a new tab opens
the start screen, not the deleted project as unsaved. On the start screen a save pulled from the cloud is not announced (no
screen shows it).

Messages about something that happened by itself — two saves met, a project came back, the editing was handed over — stay
long enough to be read (6–12 s, by their length); the automatic ones that follow ("Išsaugota ir debesyje", "Atnaujinta…") wait
their turn instead of replacing them; a message about what the person just did shows at once, and a held one it replaced
within 3 s comes back after it (`15-file.js` `toast`). "Išsaugota ir debesyje" is said whenever the cloud has the save, even if
another part of that sync (the library, the settings) failed — the chip says that part.

The lock: a window that only views, or that lost the editing, gets it when the one editing leaves (asked every 20 s) and is
told so; while someone else edits, its bar names who edits now (handed on meanwhile: the bar follows), and "Perimti" asks the
lock who has it before the question — free, it edits without one (`shared/project-lock.js` `update`, the bar's take).

## Leaving a project with unsaved changes

Opening another project (a card, the menu, Ctrl+O, Back), creating one, the example and import (once a project file is
chosen: cancelling the file chooser, or a file that is not a project, changes nothing and asks nothing) ask first:

> **Išsaugoti pakeitimus?** — Projekte „…“ yra neišsaugotų pakeitimų. Jei neišsaugosite, pakeitimai nedings — juos
> rasite: Failas → Atkurti ankstesnę būseną.
> [Atšaukti] … [Neišsaugoti] [**Išsaugoti**]

A project not in the list (never saved, or deleted elsewhere) is said to be thrown away by "Neišsaugoti" — it is. A
project someone else edits says its changes can only be saved under another name. A saved project whose name was cleared
is named by its saved name, one with no name at all "Šiame projekte…". While the question (or any dialog, or the File menu) is open, keys act on it only — Ctrl+Z
and the page's own keys do not reach the project behind it.

- **Išsaugoti** saves (a project never saved goes through Save as first), then goes on. Saved as a copy under another
  name from the start screen (create, open another), the start screen stays and the command goes on from it.
- **Neišsaugoti** keeps the changes as a version ("neišsaugoti pakeitimai"; a project with no cabinets as a named one, which
  the history keeps), puts the working copy back to the saved
  project (nothing left to undo into), then goes on. The command held back runs even if the start screen was drawn again
  meanwhile.
- **Atšaukti** stays (a project the held-back "create" would have made is not made, nor are its materials kept for
  another).

Back to another project asks as well, and the browser's history goes on as in a browser (`nvfBackView` in 15-file.js, the
view in `file_patches.py`): while the question is open the view tells `shared/back.js` the screen Back went to, so the step
is neither re-labelled nor a new one added. Išsaugoti / Neišsaugoti: that project opens; the next Back goes on to the step
before it, Forward comes back to the project left. Atšaukti (or Esc): Forward takes the browser back to the project's own
step, as if Back had not been pressed — Back asks again; after Forward it goes back the same way, and Forward asks again
(the browser's step numbers, which `back.js` keeps in each step, tell Back from Forward). Back or Forward again with the question open: the question goes,
the browser goes where it was sent (the unsaved changes stay kept). The Save as that Išsaugoti may lead to adds no step
either (the layer is `data-back-ignore` while a Back is held), so Forward still comes back after it. Before, `back.js` labelled the step with the screen that
stayed and pushed a new one when the screen changed: Back then went back to the project just left, Forward was lost, and
after Atšaukti a Forward press did nothing.

The start screen does not ask: the open project's card shows the working copy (its cabinets, its pictures),
says "atidarytas" and "neišsaugota", and opens it again. Its ⋯ → Kopijuoti / Atsarginė kopija take the working copy too —
what the card shows; so do those of any card that says "neišsaugota" (its kept unsaved changes).

## Save as

The name field is filled in with the project's name. No name is refused under the field; a name another project has
(the same file names — `nvhKey`) is said once, and a second press saves anyway, as on the start screen. Save (Ctrl+S)
after renaming the project in the bar to such a name says it the same way, once for that project and name; Išsaugoti in the
question before leaving saves and goes on, and says it after.

- the same name (or a project never saved, or one saved without a name): saves this project, with the name;
- another name, or a produced project, or one someone else edits: a new project (a new id, without a production mark)
  with everything on the screen is saved and stays open; the project it came from stays as it was saved. The open
  project's own saved name then counts as taken. The undo steps go on in the new project, as in any program.

If the list cannot be written (the browser's storage full), the project before stays open as it was, with its unsaved
changes, and the dialog stays with the reason under the field.

While someone else edits the project (view only, `locks.js`), Save offers Save as: the copy is a project of its own.
While the lock is still being checked, Save and Save as wait ("po akimirkos") — nothing is claimed saved.

## Versions

The history (`VER` in the live app) still keeps a version a minute after editing stops and when leaving a project, plus
the named ones. Restoring a version into the open project now puts it on the screen as unsaved changes (the dot), one
undo step (Undo: what was there, Redo: the version); Save writes it. Restoring a version of a project that is not open
writes the list as before; that project's kept unsaved changes become a version first, so the restored one shows. Versions are written one at a time — two at once read the same list, and the second one's write took the first
one away (`file_patches.py`).

The versions window merges a version's own copy with the cloud's copy of it — only those: the same second and the same content
(it merged any two kept in the same second, and "Neišsaugoti" keeps the changes and then the project left a millisecond
apart, so the changes the question promised were not shown). "Neišsaugoti" also takes the place of the version kept on
leaving, so the saved project is not kept once more on top of it.

The versions' database (IndexedDB) is opened as the page starts (`15-file.js`). Leaving the page keeps a version; if the
database were opened only then, a page the browser keeps for Back (the back/forward cache) was frozen half-way through
making it, and every other page of the app waited for it — no history, no versions kept — until the browser dropped it.

## The live app's corrections (`file_patches.py`)

| | live | builder2 |
|---|---|---|
| `home`, Back to the start screen | wrote the open project to the list | nothing |
| `pnew` | wrote the list | only the version flush |
| `popen`, Back to another project | wrote the list, then opened | `15-file.js` asks first; Back asks here; the project's kept unsaved changes open |
| a version restored into the open project | wrote the list | the working copy only, one undo step |
| a version restored into a project not open | wrote the list | the same, its kept unsaved changes a version first |
| `VER.snap` | two at once could lose one | one at a time |

`save()` (`00-core.js`) keeps only the working copy and repaints the dot. Every write of the list — by this file, the live
commands, the cloud's pull or another tab — makes the saved copy be read again: `window.__dbkOnStore` is wrapped (the cloud's
own hook is kept and called).

The quantities for the offer app (`67-offerfeed.js`) are the saved project's: published at the moment of saving (from the
engine at once, so opening the next project right after does not cancel it) and after a redraw while the screen shows the
saved project — never while there are unsaved changes, which would price what may be thrown away.

When the edit lock is granted, the cloud is synced at once (`locks.js`): a newer save there replaces an untouched screen, what
was on it kept as a version ("prieš atnaujinant iš debesies"), through `nvfFollow` — the live `locks.js` compared the times
of a project the example had made without one, and said "updated" for nothing.
