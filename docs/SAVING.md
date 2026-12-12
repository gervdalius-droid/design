# Projects and saving

Saving works as in any desktop program, and the same as in the offer app (Pasiūlymai, `/offer/`, "Failas"). The code is
`src/ui/15-file.js` (+ `15-file.css`), with four corrections to the live app in `file_patches.py`. The test is
`test/ui/file_test.py`.

## What the person sees

The top bar of a project, left to right:

| | |
|---|---|
| ⌂ | the start screen (all projects). It never asks: the open project stays as it is, with its unsaved changes. |
| **Failas** | the File menu (below) |
| 💾 | Išsaugoti — Ctrl+S (⌘S on a Mac) |
| ↶ ↷ | undo / redo — Ctrl+Z, Ctrl+Shift+Z / Ctrl+Y |
| the name | the project's name, typed in place. A **dot** after it while there are unsaved changes; the page title then starts with "•". |

**Failas** (on the start screen too; what needs an open project is greyed out there):

- **Naujas projektas** — the start screen's "new project" card (the name comes first: the CNC files are named after it)
- **Atidaryti…** — Ctrl+O. A search field and every saved project, newest first; "Iš failo…" imports a `.json`
- **Naujausi** — the six newest; ✓ on the open one, "neišsaugota" when it has unsaved changes
- **Išsaugoti** — Ctrl+S · **Išsaugoti kaip…** — Ctrl+Shift+S
- **Importuoti iš failo (.json)…** · **Eksportuoti į failą (.json)** (what is on the screen)
- **Atkurti ankstesnę būseną…** — the version history (it was the 🕘 button)
- **Debesis: prisijungti… / atsijungti…** — the workshop sign-in (the cloud chip at the bottom left does the same)

The menu: arrows, Home / End, Esc; Tab leaves it. The dialogs keep the focus inside, Esc closes them, Enter confirms.

## Two copies of the open project

- **The working copy** — what is on the screen. Every change is kept in this browser at once (`dbKurejas.current`), so
  a reload, a crash or a closed tab loses nothing: the project opens again, still with its dot.
- **The saved project** — the project list (`dbKurejas.lib`) and, when signed in, the cloud (`cloud.js` pushes whatever
  is written to the list). Other computers, Nesting and the project cards read this one. It changes only on:
  - Išsaugoti / Išsaugoti kaip…;
  - the commands that make a project: create (with the materials of the creation card), the example, import, a copy
    (the card's ⋯, the view-only lock's "copy"), a version copied out of the history;
  - marking a project as produced, taking the mark off, and its new version (`65-produced.js`).

"Unsaved changes" means the working copy is not the saved project. Both are compared as the app fills them in by
itself — the cabinets as `openProject()` reads them (`normCab`) and the layout the Layout stage makes the first time it is
shown (`room.js` `ensure`) — so looking at a project is never a change to it. Undo back to the saved state takes the dot
away. A project the list does not have (deleted on another computer) has the dot as soon as it has anything; Save then goes
through Save as.

Save with nothing changed writes nothing (the list's order and times stay). If the browser storage is full, the dot turns
red and Save does not say "saved" (`saveFailed()` is overridden).

## Leaving a project with unsaved changes

Opening another project (a card, the menu, Ctrl+O, Back), creating one, the example and import ask first:

> **Išsaugoti pakeitimus?** — Projekte „…“ yra neišsaugotų pakeitimų. Jei neišsaugosite, pakeitimai nedings — juos
> rasite: Failas → Atkurti ankstesnę būseną.
> [Atšaukti] … [Neišsaugoti] [**Išsaugoti**]

- **Išsaugoti** saves (a project never saved goes through Save as first), then goes on.
- **Neišsaugoti** keeps the changes as a version ("neišsaugoti pakeitimai"), puts the working copy back to the saved
  project, then goes on.
- **Atšaukti** stays.

The start screen does not ask: the open project's card shows the working copy (its cabinets, its pictures),
says "atidarytas" and "neišsaugota", and opens it again. Its ⋯ → Kopijuoti / Atsarginė kopija take the working copy too —
what the card shows.

## Save as

The name field is filled in with the project's name. No name is refused under the field; a name another project has
(the same file names — `nvhKey`) is said once, and a second press saves anyway, as on the start screen.

- the same name (or a project never saved): saves this project;
- another name: a new project (a new id, without a production mark) with everything on the screen is saved and stays
  open; the project it came from stays as it was saved.

While someone else edits the project (view only, `locks.js`), Save offers Save as: the copy is a project of its own.
While the lock is still being checked, Save waits ("po akimirkos").

## Versions

The history (`VER` in the live app) still keeps a version a minute after editing stops and when leaving a project, plus
the named ones. Restoring a version into the open project now puts it on the screen as unsaved changes (the dot); Save
writes it. Versions are written one at a time — two at once read the same list, and the second one's write took the first
one away (`file_patches.py`).

## The live app's corrections (`file_patches.py`)

| | live | builder2 |
|---|---|---|
| `home`, Back to the start screen | wrote the open project to the list | nothing |
| `pnew` | wrote the list | only the version flush |
| `popen`, Back to another project | wrote the list, then opened | `15-file.js` asks first; Back asks here |
| a version restored into the open project | wrote the list | the working copy only |
| `VER.snap` | two at once could lose one | one at a time |

`save()` (`00-core.js`) keeps only the working copy and repaints the dot. Every write of the list — by this file, the live
commands, the cloud's pull or another tab — makes the saved copy be read again: `window.__dbkOnStore` is wrapped (the cloud's
own hook is kept and called).

The quantities for the offer app (`67-offerfeed.js`) are still published from what is on the screen, as you design.

## Limits

- The working copy has one place in the browser (`dbKurejas.current`, as in the live app): two tabs with different
  projects take turns in it. A tab closed with unsaved changes is still recoverable — a version is kept when a page is
  hidden or closed (`VER.flush` on `pagehide`) — under Failas → Atkurti ankstesnę būseną of that project.
- Back to another project that asks, then "Atšaukti": the browser's history has already moved one step; the screen stays
  on what was open.
