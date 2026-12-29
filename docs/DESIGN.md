# Room 4B — Slice Design

**Room 4B** is a small, hands-off office life sim. Two original characters share one room and two desks that face each other. A third desk, with a high-backed chair, sits empty. The player watches, changes the clock, pokes at the people, and starts over. The player never gives orders.

This slice is one room, eight shifts per day, two characters, and no boss. The empty chair is a visible promise: it matters later. Nothing in this slice fills it, scores it, or resolves it.

## 1. The slice's loop

One **tick** is one shift: one hour, from 09:00 to 17:00. A day has eight shifts.

1. **The room gets to them.** Needs drift down before anyone chooses:
   - Dex: attention -2, fun -4.
   - Vera: order -3, respect -2.
2. **Both choose at the same time.** Each person scores every action they can take using the same pre-action snapshot. Memory pulls some actions up and pushes others down. A seeded jitter (0–4) breaks near-ties.
   - Dex cannot pick a prank while a warmth layoff is active (see §4).
3. **Actions land in a fixed order.** Dex acts first, then Vera. Both chose from the same snapshot, but the second action is applied to the needs and memory left by the first. Every change is clamped and the *actual* change is logged.
4. **Memory cools.** Each person's grudge and warmth toward the other drop by 1 (not below 0). This is recorded in the day's memory ledger, together with the action changes.
5. **The clock moves.** After shift 8 (16:00–17:00), the day closes: one short highlight is written and logged, needs recover overnight, and the next day opens at 09:00. Decisions and action labels clear for the new day; the newest highlight stays on screen.

Controls:

- **Pause / Play:** stops or starts the automatic clock. A `tick` while paused is ignored.
- **Step:** advances one shift while staying paused. It is disabled while running.
- **Speed:** 1x, 2x, or 4x (1700 ms, 850 ms, or 425 ms per shift).
- **Reset:** returns to Day 1 09:00 of the current scenario and seed, running at 1x, with a clean log and no highlight.
- **New run:** opens the scenario and seed picker and starts a clean run at 1x, running.

Pausing, stepping, and speed changes never touch needs, memory, RNG state, or the log.

## 2. Cast and controls

| Id | Working name | Role | Needs | Dislikes |
|---|---|---|---|---|
| `dex` | Dex | Prankster | attention, fun | boredom (low fun) |
| `vera` | Vera | Rule-keeper | order, respect | chaos (low order, low respect) |

These are original characters with original silhouettes and faces. They are not based on, named after, or drawn as anyone from *The Office*.

Names, roles, pronouns, and accent colours live in `src/game/characters.ts`. All UI labels, log sentences, memory text, and highlights read from that file, so changing a name there changes the whole game.

## 3. Stats

### Needs (0–100 each)

A higher value means the need is **more filled**. A low value creates urgency.

- **Dex:** `attention`, `fun`. Fun below 30 shows the mood **Bored**. Attention below 30 shows **Restless**.
- **Vera:** `order`, `respect`. Order below 35 shows **Rattled**. Respect below 35 shows **Disrespected**.

All need changes clamp to 0–100. Starting values depend on the scenario. Overnight recovery: Dex attention +8, fun +12; Vera order +7, respect +5.

### Memory (0–5 each)

Each character keeps a **grudge** score and a **warmth** score **toward the other**. `memory.dex` is Dex's memory of Vera. `memory.vera` is Vera's memory of Dex.

- Both scores clamp to 0–5. A change that hits a cap still writes a memory event, because its timing and intent matter, but no `+0` appears in the log.
- Every action writes a memory event for the other person. One action also writes a self-memory event: Vera's complaint vents some of her own grudge.
- Each event stores the action sentence, when it happened, the actual grudge and warmth changes, and the intended changes. Events are capped at the newest 20 per person. The inspector shows the newest four.
- Memory cools by 1 for grudge and 1 for warmth at the end of every shift. Seeded memories start at their listed values.
- Memory is visible in four places: the "Why they chose it" chips, the inspector's meters and timeline, the log line, and the day highlight.

## 4. How memory changes the next choice

**Grudge pushes Vera to file complaints.**
Each point of Vera's grudge adds **+8** to the pull of *File complaint*. Each point of warmth takes **2** off. Filing also vents **2** of Vera's own grudge. Dex's grudge toward her still rises by 1, which can make him prank again. This is the main grudge loop.

**Warmth makes Dex lay off.**
A **warmth layoff** is active when both of these are true:

1. Dex's newest memory event was caused by a warm act from Vera (`warmthIntent > 0`; this covers *Check in* and *Biscuit run*).
2. That event happened 1 or 2 shifts ago.

While it is active, both prank actions (*Move mug*, *Swap label*) are removed from Dex's choices. This covers the next two shifts after the warm act. At the start of the third shift he is free to prank again. A cold act from Vera (ignore, glare, complaint) replaces the newest event and ends the layoff early. The inspector and the decision card both show the remaining shifts.

**Memory pulls on every action** are listed in the action tables (+ = more likely, - = less likely). Memory also changes how much the actor cares about the other person's needs:

`care = clamp(0.10 + 0.05 * warmth - 0.04 * grudge, 0, 0.3)`

The sum of the other person's need changes is multiplied by `care`. A warm Dex minds Vera's order loss more; a grumpy Dex minds it less. The care percentage is shown in the inspector.

## 5. Action table

Effect notation: numbers are changes to the named needs or memory. `(warmth +2, grudge -1)` under "memory on other" changes the **other person's** memory of the actor. "Pull from own memory" is added to the action's score per point of the actor's grudge and warmth.

### Dex — the prankster

| Action | Kind | Base | Dex needs (attention, fun) | Vera needs (order, respect) | Memory on Vera (her view of Dex) | Pull from Dex's memory (grudge, warmth) | Sentence in log |
|---|---|---|---|---|---|---|---|
| Headphones on | work | 7 | attention -2, fun +3 | order +10, respect +5 | warmth +1 | -1, +2 | Dex put his headphones on and worked. |
| Weekend chat | chat | 4 | attention +14, fun +7 | order +1, respect +6 | warmth +1 | -2, +1 | Dex asked Vera about her weekend. |
| Coffee refill | favor | 3 | attention +3, fun +5 | order +7, respect +6 | warmth +2, grudge -1 | -2, +2 | Dex refilled Vera's coffee. |
| Glare | glare | 2 | attention +3, fun +2 | order -3, respect -5 | grudge +1, warmth -1 | +5, -3 | Dex glared at Vera over his monitor. |
| Move mug | prank | 4 | attention +8, fun +18 | order -8, respect -2 | grudge +1, warmth -1 | +3, -7 | Dex moved Vera's mug to the far corner of her desk. |
| Swap label | prank | 2 | attention +6, fun +22 | order -13, respect -5 | grudge +2, warmth -1 | +3, -7 | Dex swapped the labels on Vera's Q3 and Q4 folders. |

Pranks are unavailable during a warmth layoff.

### Vera — the rule-keeper

| Action | Kind | Base | Vera needs (order, respect) | Dex needs (attention, fun) | Memory on Dex (his view of Vera) | Own-memory vent | Pull from Vera's memory (grudge, warmth) | Sentence in log |
|---|---|---|---|---|---|---|---|---|
| Ledger time | work | 7 | order +11, respect +2 | attention -5, fun -7 | grudge +1 | — | 0, 0 | Vera closed the ledger and tuned Dex out. |
| Check in | chat | 4 | order +2, respect +12 | attention +12, fun +7 | warmth +1 | — | -2, +1 | Vera asked Dex about his weekend. |
| Biscuit run | favor | 3 | order +4, respect +6 | attention +7, fun +9 | warmth +2, grudge -1 | — | -2, +2 | Vera brought Dex a biscuit from the good tin. |
| Glare | glare | 2 | order +2, respect -2 | attention -4, fun -6 | grudge +1, warmth -1 | — | +5, -3 | Vera glared at Dex over her monitor. |
| File complaint | complaint | 2 | order +12, respect -4 | attention -7, fun -9 | grudge +1, warmth -1 | Vera's grudge -2 | +8, -2 | Vera filed a complaint about Dex with the empty boss chair, then felt a little better. |

Every action changes the actor's needs, the other person's needs, and the other person's memory. No action is decoration.

## 6. Scoring

For an eligible action:

```
score = base
      + sum(self-need changes)
      + care * sum(other-need changes)
      + grudge * pull.grudge + warmth * pull.warmth
      + jitter
```

- A **positive** need change counts `amount * (0.4 + 1.2 * (100 - currentValue) / 100)`. Filling an empty need is worth up to 4x as much as topping up a full one.
- A **negative** need change counts at face value.
- Jitter is a seeded integer from 0 to 4. It is rolled for each eligible action in table order (Dex first, then Vera) using a small 32-bit linear congruential generator. The RNG state is saved, so a reload continues the same sequence.
- Highest score wins; ties go to the earlier action in the table.

Each decision stores its full score breakdown. The "Why they chose it" card shows the four largest pieces and marks memory pieces in gold. This is how "memory changes the next pick" stays visible instead of being hidden math.

## 7. Moods

Moods are short derived tags, not separate stored meters. Each person shows at most three, in this order:

- **Dex:** Bored (fun < 30), Restless (attention < 30), a reaction, then an action tag: Smug after a prank, Chipper after chat or favor, Focused after work, Snippy after glare. If none apply, Content when both needs are 60+, otherwise Restless.
- **Vera:** Rattled (order < 35), Disrespected (respect < 35), a reaction, then an action tag: Steely after glare or complaint, Pleased after chat or favor, Dialed in after work. If none apply, Composed when both needs are 60+, otherwise Watchful.

**The reaction tag is how every action touches the other person's mood.** It comes from the newest event in that person's memory, which is written by the other person's latest action:

- **Warmed** when the newest event had a positive warmth intent (chat, favor, or Dex's headphones/work).
- **Miffed** when the newest event had a positive grudge intent or a negative warmth intent (glare, prank, Vera's work, or a complaint received).
- **Relieved** when the newest event vented the person's own grudge (Vera's own complaint; `grudgeIntent < 0`).

So when Dex acts, Vera's reaction is rewritten; when Vera acts, Dex's reaction is rewritten. A seeded scenario with a favor in its history starts with reaction tags before anyone moves. If a reaction is third and both low-need tags are present, the action tag is the one that gets trimmed by the three-tag limit. Moods label the state that needs, the latest action, and the newest memory have already produced; they do not add a second hidden score.

## 8. Log, highlight, day end

- **Running log:** one plain line per action, with the day and shift, plus one opening line. Example:
  `Dex moved Vera's mug to the far corner of her desk. Vera's order -8, respect -2; Dex's attention +8, fun +18. Vera's grudge +1.`
  Changes that are zero because of a limit are written as "Vera's order stays at 0 (limit)". Zero memory changes are left out of the line, so a prank at warmth 0 does not repeat "warmth stays at 0". The event is still recorded in memory. The log keeps the newest 600 entries.
- **Day highlight:** when shift 8 ends, the game picks the day's highest-impact action (absolute actual need change + 3 per absolute actual memory change), then reports:
  1. that action's sentence,
  2. the day's net grudge and net warmth change, including the per-shift cooling. If the net is zero but actions made feelings flare, it says so ("Grudges flared and warmth flickered, then both cooled."); otherwise "The temperature held steady.",
  3. who clocked out with low needs: "Dex clocked out bored." and/or "Vera clocked out rattled."; otherwise "Both clocked out steady."
  It is logged as a highlighted line, kept in the newest 60 summaries, and shown as the banner under the room. Each summary is one short paragraph.
- **Overnight:** after the highlight, needs recover by the fixed amounts and the clock becomes Day N+1, 09:00. Memory already cooled for the last shift; it does not cool a second time overnight.

The highlight never uses a stock phrase deck. It is built from the day's actual events and end state.

## 9. Scenarios, seed, reset, reload

| Scenario | Start | Memory | Purpose |
|---|---|---|---|
| Ordinary Tuesday | Dex attention 48, fun 38; Vera order 70, respect 64 | none | A normal first day. |
| Powder Keg | Dex attention 34, fun 24; Vera order 40, respect 36 | Vera: grudge 3 (mug at shift -2, label at shift -1), warmth 0. Dex: grudge 1 (complaint at shift -1), warmth 0. | Starts close to a complaint spiral. |
| Fresh Start | Dex attention 55, fun 45; Vera order 66, respect 60 | Both warmth 2 and grudge 0; favors at shift -1. | Dex starts with a 2-shift warmth layoff. |

The seed is any short string. It is hashed (FNV-1a) into the RNG starting state. The same scenario, seed, and sequence of control actions always produce the same run. A blank seed in the picker generates a random one. Reset reuses the current scenario and current seed. New run uses the chosen scenario and seed.

Progress, clock speed, pause state, log, highlight, memory ledger, and RNG state are saved to `localStorage` under `room4b.save.v1` after every change. Reload restores the exact state and continues the same RNG sequence. A missing, corrupt, or wrong-version save starts a fresh Ordinary Tuesday with seed `room-4b`.

## 10. Look and feel

- The room is a **low-poly 3D isometric scene** rendered with Three.js and WebGL. The camera is orthographic, fixed at a classic isometric angle looking down into the open corner of the room. The player does not orbit or zoom the camera; they watch the room the same way every time.
- Geometry is built from untextured, flat-shaded primitives: a matte wood floor slab, two cutaway walls (soft sage with cream trim), two wooden desks with thin legs, low-poly laptops, mugs, folders, sticky notes, a round centre rug, a window, a rules poster, a small memo board, and a potted plant. There are no external models, no image textures, and no heavy post-processing. Lighting is one soft key directional light plus ambient fill, with flat contact shadows under the furniture.
- The back corner is a dark, framed alcove with a raised dais and a high-backed maroon chair that nobody sits in. A floating label above it reads **"THE BOSS CHAIR — Empty for now. It will matter later."** Nothing in the slice fills the chair or changes its state. There is no boss entity.
- Dex sits at the left desk in a clay-orange cardigan with a dark tie and rounded hair cap. Vera sits at the right desk in a deep-teal blazer with a dark bob, gold glasses, and a pearl earring. Both are made from low-segment spheres, cylinders, and boxes so their silhouettes read clearly at phone size. Each character sits slightly in front of a simple chair behind their desk.
- State is shown through the scene, not only through numbers. The selected character gets a soft gold ring at their feet and a small floating diamond marker over their head. A floating name tag sits above each person and is also a tappable/clickable control for the inspector. The latest action appears as a compact speech-bubble label over the desk. Dex's face changes between idle, smug, happy, focused, and snippy; Vera's changes between idle, stern, soft, and focused. A new action gives a short bounce or lean. Idle motion is a subtle bob. These are presentation only and add no new rules.
- Clicking or tapping a character in the 3D scene selects them for the inspector. Raycasting picks the nearest character hit box. The inspector's name tabs remain available for keyboard and screen-reader users, and the floating name tags are real buttons.
- **Phone fit (390 × 844):** the scene fills the card width, uses a square stage on narrow screens, and frames the full room without sideways scrolling. The device pixel ratio is capped at 2, the canvas resizes with its container, and the labels are positioned by projecting their world anchors into the canvas. If WebGL is unavailable, the scene card shows a short fallback message while the rest of the game keeps working.
- Inspector: needs bars, mood tags, grudge and warmth pips, the current layoff or complaint pull, care percentage, and the newest memories. Dex is selected on first load. The rest of the interface keeps the warm paper tones, Fraunces for display text, and DM Sans for body text. Fonts are bundled at build time; no image assets are loaded at runtime.

## 11. Out of scope for this slice

The boss, hiring, firing, promotions, performance reviews, multiple rooms, save slots, and any outcome for the boss chair are not in this slice. The chair is an empty seat and a hint only.
