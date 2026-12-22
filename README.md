# BioCapital Hospital

A digital board game about keeping a hospital's biomedical equipment running. Two to four players, human or CPU, each manage one clinical area for nine shifts and share the consequences when a crisis hits the whole hospital.

**[Play it in the browser](https://mfkazebme.github.io/biocapital-hospital/)**. The interface is in Spanish and works on phones.

![Board on a laptop during shift 4, with the three players, the circular board and the actions for the current turn](docs/board.png)

## How a match works

1. Roll the die and move around a 20-tile board of clinical areas, events, opportunities, regulations and treasury.
2. On your own area you can treat patients (once per turn), service equipment or buy new units. On another player's area you pay for a shared service.
3. Every shift wears the equipment down: `Óptimo`, then `Degradado`, then `Falla`.
4. On shifts 3, 6 and 9 a global crisis asks every player to contribute or take a penalty.

The match ends after nine shifts or as soon as a player reaches a score of 100. If the hospital average drops below 30, everyone loses.

## Scoring

The score is the IDB (Índice de Desempeño Biomédico, biomedical performance index). It combines four terms on a 0 to 100 scale:

$$\text{IDB} = 0.30\,B + 0.25\,E + 0.25\,P + 0.20\,I$$

| Term | Measures | Value |
| --- | --- | --- |
| $B$ | Budget | budget / 10, up to 100 |
| $E$ | Equipment availability | percentage of units in `Óptimo` |
| $P$ | Patients treated | 40 + 7 per patient, up to 100 |
| $I$ | Safety | 85 minus 13 per adverse incident |

Cards, crises and achievements then add or subtract points.

## Turn cycle

```mermaid
flowchart LR
  roll[Roll and move] --> tile{Tile}
  tile -->|Area| manage[Manage or pay for a service]
  tile -->|Event, opportunity, regulation| card[Draw a card]
  tile -->|Treasury| income[Collect 4 x IDB]
  manage --> score[Update IDB]
  card --> score
  income --> score
  score -->|Next player| roll
  score -->|Last player| wear[Equipment wears down]
  wear --> shift{Shift 3, 6 or 9}
  shift -->|Yes| crisis[Global crisis]
  shift -->|No| roll
  crisis --> roll
```

## Code

Plain JavaScript modules, with no framework and no build step.

| Files | Responsibility |
| --- | --- |
| `src/board.js`, `src/decks.js` | The 20 tiles and the 31 cards with their effects |
| `src/equipment.js`, `src/scoring.js` | Equipment wear and the IDB formula |
| `src/match.js` | Match state |
| `src/turns.js`, `src/cpu.js` | Turn engine, crises, endings and the CPU player |
| `src/view.js` | SVG board, panels and dialogs |
| `src/clock.js` | Timers that can be cancelled when a match restarts |

To run it locally, start any static server and open `http://localhost:8080`:

```bash
python3 -m http.server 8080
```

The rules and the timers have tests that run on Node 20.11 or newer:

```bash
npm test
```

## On a phone

<img src="docs/phone.png" alt="The same match on a phone, with the board above the actions" width="260">

## Credits

Created by Gamificados BSA (Edgar D. Arellano Hernández and Brandon E. Suárez Arias) for the Gamification course of the Biomedical Engineering program at CUCEI, Universidad de Guadalajara, 2026.
