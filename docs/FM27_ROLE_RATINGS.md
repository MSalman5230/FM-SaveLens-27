# FM27 role highlights

SaveLens ships 79 role profiles for the FM27 desktop tactics system, 40 In Possession and 39 Out of Possession. Each is identified by phase and in-game abbreviation. Roles with the same name in both phases are separate profiles. FM24 duties do not apply. The tables cover 119 role and position combinations.

## Evidence and scoring

- [ElectroHugin FM27 in-game screenshot transcription](https://github.com/ElectroHugin/FM-Player-Analyzer/blob/126c97007946604b4e83bb6c089b473442581753/desktop/data/fm27/rollen-fm27.csv)
- [In-game abbreviations and position slots](https://github.com/ElectroHugin/FM-Player-Analyzer/blob/126c97007946604b4e83bb6c089b473442581753/desktop/data/fm27/rollen-kuerzel-fm27.csv)
- [Touchline FM role names and phases from installed FM27 UI resources](https://touchlinefm.com/tactics)
- [Sports Interactive on replacing duties with possession-phase roles](https://www.footballmanager.com/fm26/features/possession-out-possession-fm26s-new-tactical-evolution)

The bundled facts come from the two pinned tables transcribed from FM27 screenshots. All repeated position rows agree on their highlight tiers. The separate installed-UI reference corroborates the names and phases. Its coaching recommendations were not used as highlight data. Position slots are from the transcription and do not describe formation-specific restrictions, such as wide centre-back slots.

**Key** and **Preferable** are the game's displayed highlight tiers. SaveLens weighs them 2:1 for its own attribute-fit score out of 100. It does not reproduce in-game stars, Tactical Effectiveness, or match-engine weights. Position eligibility and familiarity are separate from scoring.

Mezzala, Enganche and Trequartista are absent from the FM27 catalog. The FM24 presets remain available as clearly labeled legacy options for existing custom setups. FM27 is the default, and switching systems does not require reimporting saves.

The normalized source is [fm27-role-highlights.tsv](../research/fm27-role-highlights.tsv). Run `node scripts/fm27-role-catalog.mjs` to regenerate this document and the application catalog.

## In Possession

### Goalkeepers

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Ball-Playing Goalkeeper | BGK | GK | Handling, Aerial reach, Command of area, Communication, Kicking, Positioning, Reflexes, Agility, Concentration | Passing, Throwing, Anticipation, Decisions, One on ones, Eccentricity, Composure |
| Goalkeeper | GK | GK | Handling, Aerial reach, Command of area, Communication, Positioning, Reflexes, Agility, Concentration | Kicking, Throwing, Anticipation, Decisions, One on ones |
| No-Nonsense Goalkeeper | NGK | GK | Handling, Aerial reach, Command of area, Communication, Positioning, Reflexes, Agility, Concentration | Anticipation, Decisions, One on ones |

### Central defenders

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Advanced Centre-Back | ACB | DC | Heading, Marking, Passing, Tackling, Anticipation, Decisions, Positioning, Technique, Teamwork, Strength, Jumping reach, Composure | Dribbling, Vision, First touch, Stamina, Pace, Bravery, Aggression, Concentration |
| Ball-Playing Centre-Back | BCB | DC | Heading, Marking, Passing, Tackling, Anticipation, Positioning, Strength, Jumping reach, Composure | Vision, Decisions, First touch, Technique, Pace, Bravery, Aggression, Concentration |
| Centre-Back | CB | DC | Heading, Marking, Tackling, Anticipation, Positioning, Strength, Jumping reach | Decisions, Pace, Bravery, Aggression, Composure, Concentration |
| No-Nonsense Centre-Back | NCB | DC | Heading, Marking, Tackling, Anticipation, Positioning, Strength, Jumping reach | Pace, Bravery, Aggression, Concentration |
| Overlapping Centre-Back | OCB | DC | Crossing, Heading, Marking, Tackling, Anticipation, Work rate, Strength, Stamina, Pace, Jumping reach | Dribbling, Off the ball, Decisions, Positioning, Technique, Acceleration, Bravery, Aggression, Agility, Composure, Concentration |
| Wide Centre-Back | WCB | DC | Heading, Marking, Tackling, Anticipation, Positioning, Strength, Jumping reach | Dribbling, Decisions, Work rate, Acceleration, Stamina, Pace, Bravery, Aggression, Agility, Composure, Concentration |

### Full-backs and wing-backs

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Advanced Wing-Back | AWB | WBL, WBR | Crossing, Dribbling, Off the ball, Technique, Teamwork, Work rate, Acceleration, Stamina, Pace, Agility | Marking, Passing, Tackling, Anticipation, Decisions, Positioning, First touch, Flair, Balance |
| Full-Back | FB | DL, DR | Marking, Tackling, Anticipation, Positioning, Teamwork, Acceleration, Concentration | Crossing, Dribbling, Passing, Decisions, Technique, Work rate, Stamina, Pace, Agility |
| Inside Full-Back | IFB | DL, DR | Heading, Marking, Tackling, Anticipation, Positioning, Strength | Dribbling, Decisions, Work rate, Acceleration, Stamina, Pace, Jumping reach, Bravery, Aggression, Agility, Composure, Concentration |
| Inside Wing-Back | IWB | DL, DR, WBL, WBR | Passing, Tackling, Anticipation, Decisions, Positioning, Teamwork, Acceleration, Composure | Marking, First touch, Technique, Work rate, Stamina, Pace, Agility, Concentration |
| Playmaking Wing-Back | PWB | DL, DR, WBL, WBR | Passing, Tackling, Vision, Decisions, First touch, Technique, Teamwork, Acceleration, Composure | Crossing, Dribbling, Marking, Off the ball, Anticipation, Positioning, Work rate, Stamina, Pace, Agility, Concentration |
| Wing-Back | WB | DL, DR, WBL, WBR | Crossing, Marking, Tackling, Teamwork, Work rate, Acceleration, Stamina, Pace | Dribbling, Off the ball, Passing, Anticipation, Decisions, Positioning, First touch, Technique, Balance, Agility, Concentration |

### Central and defensive midfielders

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Advanced Playmaker | AP | MC, AMC | Off the ball, Passing, Vision, Decisions, First touch, Technique, Teamwork, Composure | Crossing, Dribbling, Anticipation, Flair, Acceleration, Agility |
| Attacking Midfielder | AM | MC, AMC | Long shots, Off the ball, Passing, First touch, Technique, Flair, Composure | Crossing, Dribbling, Finishing, Vision, Anticipation, Decisions, Acceleration, Agility |
| Box-To-Box Midfielder | BBM | DM | Off the ball, Passing, Tackling, Teamwork, Work rate, Stamina | Dribbling, Finishing, Long shots, Anticipation, Decisions, Positioning, First touch, Technique, Acceleration, Strength, Pace, Balance, Aggression, Composure |
| Box-To-Box Playmaker | BBP | DM | Off the ball, Passing, Vision, Decisions, First touch, Technique, Teamwork, Work rate, Stamina, Composure | Dribbling, Long shots, Marking, Tackling, Anticipation, Positioning, Acceleration, Pace, Balance, Agility |
| Central Midfielder | CM | MC | Passing, Tackling, Decisions, First touch, Teamwork | Off the ball, Vision, Anticipation, Positioning, Technique, Work rate, Stamina, Composure, Concentration |
| Channel Midfielder | CHM | MC, AMC | Crossing, Off the ball, Passing, First touch, Technique, Work rate, Acceleration, Composure | Dribbling, Long shots, Vision, Anticipation, Decisions, Flair, Stamina, Pace, Agility |
| Deep-Lying Playmaker | DLP | DM | Passing, Vision, Decisions, First touch, Technique, Teamwork, Composure | Marking, Off the ball, Tackling, Anticipation, Positioning, Work rate, Stamina, Balance, Agility, Concentration |
| Defensive Midfielder | DM | DM | Tackling, Anticipation, Positioning, Teamwork, Concentration | Marking, Passing, Decisions, First touch, Work rate, Strength, Stamina, Aggression, Composure |
| Half Back | HB | DM | Heading, Marking, Tackling, Anticipation, Positioning, Teamwork, Strength, Jumping reach, Concentration | Passing, Decisions, First touch, Work rate, Stamina, Bravery, Aggression, Composure |
| Midfield Playmaker | MPM | MC | Off the ball, Passing, Vision, Decisions, First touch, Technique, Teamwork, Composure | Dribbling, Tackling, Anticipation, Positioning, Flair, Work rate, Stamina, Agility |
| Wide Central Midfielder | WCM | MC | Passing, Tackling, Decisions, First touch, Teamwork | Crossing, Dribbling, Off the ball, Vision, Anticipation, Positioning, Technique, Work rate, Stamina, Agility, Composure, Concentration |

### Wide roles

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Inside Forward | IF | AML, AMR | Dribbling, Off the ball, Anticipation, First touch, Technique, Acceleration, Agility, Composure | Crossing, Finishing, Long shots, Passing, Vision, Flair, Work rate, Stamina, Pace, Balance |
| Inside Winger | IW | ML, MR, AML, AMR | Dribbling, First touch, Technique, Teamwork, Acceleration, Agility, Composure | Crossing, Long shots, Off the ball, Passing, Vision, Anticipation, Flair, Work rate, Stamina, Pace, Balance |
| Playmaking Winger | PW | ML, MR, AML, AMR | Crossing, Dribbling, Off the ball, Passing, Vision, Decisions, First touch, Technique, Teamwork, Acceleration, Composure | Anticipation, Flair, Work rate, Stamina, Pace, Agility |
| Wide Forward | WFD | AML, AMR | Dribbling, Off the ball, Anticipation, First touch, Technique, Acceleration, Pace, Agility | Crossing, Finishing, Passing, Flair, Work rate, Stamina, Balance, Composure |
| Wide Midfielder | WM | ML, MR | Crossing, Passing, Decisions, Technique, Teamwork, Work rate, Stamina, Pace | Dribbling, Off the ball, Vision, Anticipation, First touch, Acceleration, Agility, Composure |
| Winger | W | ML, MR, AML, AMR | Crossing, Dribbling, Technique, Teamwork, Acceleration, Pace, Agility | Off the ball, Passing, Anticipation, First touch, Flair, Work rate, Stamina, Balance |

### Attacking midfielders and forwards

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Centre Forward | CFD | ST | Finishing, Heading, Off the ball, First touch, Technique, Acceleration, Strength, Composure | Dribbling, Passing, Anticipation, Decisions, Pace, Jumping reach, Balance, Agility |
| Channel Forward | CHF | ST | Dribbling, Finishing, Off the ball, First touch, Technique, Work rate, Acceleration, Composure | Crossing, Heading, Passing, Anticipation, Decisions, Stamina, Pace, Balance, Agility |
| Deep-Lying Forward | DLF | ST | Finishing, Off the ball, First touch, Technique, Strength, Composure | Dribbling, Passing, Vision, Anticipation, Decisions, Teamwork, Balance |
| False Nine | F9 | ST | Dribbling, Off the ball, Passing, Vision, Decisions, First touch, Technique, Teamwork, Acceleration, Composure | Finishing, Anticipation, Flair, Balance, Agility |
| Free Role | FR | AMC | Dribbling, Long shots, Off the ball, Passing, Vision, First touch, Technique, Flair, Composure | Crossing, Finishing, Anticipation, Decisions, Acceleration, Agility |
| Poacher | P | ST | Finishing, Heading, Off the ball, Anticipation, Acceleration, Composure, Concentration | Decisions, First touch, Technique, Balance |
| Second Striker | SS | AMC | Finishing, Off the ball, Anticipation, First touch, Acceleration, Composure | Dribbling, Long shots, Passing, Decisions, Technique, Work rate, Stamina, Pace, Agility, Concentration |
| Target Forward | TF | ST | Finishing, Heading, Off the ball, Strength, Jumping reach, Balance, Bravery, Aggression, Composure | Anticipation, Decisions, First touch, Teamwork |

## Out of Possession

### Goalkeepers

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Goalkeeper | GK | GK | Handling, Aerial reach, Command of area, Communication, Positioning, Reflexes, Agility, Concentration | Anticipation, Decisions, One on ones, Rushing out tendency |
| Line-Holding Goalkeeper | LHK | GK | Handling, Aerial reach, Command of area, Communication, Positioning, Reflexes, Agility, Concentration | Anticipation, Decisions, One on ones |
| Sweeper Keeper | SK | GK | Handling, Aerial reach, Command of area, Communication, Anticipation, Decisions, One on ones, Reflexes, Rushing out tendency, Agility | Positioning, Eccentricity, Acceleration, Concentration |

### Central defenders

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Centre-Back | CB | DC | Heading, Marking, Tackling, Anticipation, Positioning, Strength, Jumping reach | Decisions, Pace, Bravery, Aggression, Composure, Concentration |
| Covering Centre-Back | CCB | DC | Heading, Marking, Tackling, Anticipation, Decisions, Positioning, Strength, Pace, Jumping reach, Concentration | Acceleration, Bravery |
| Covering Wide Centre-Back | CWD | DC | Heading, Marking, Tackling, Anticipation, Decisions, Positioning, Strength, Pace, Jumping reach, Concentration | Acceleration, Bravery, Agility |
| Stopping Centre-Back | SCB | DC | Heading, Marking, Tackling, Anticipation, Positioning, Strength, Jumping reach, Bravery, Aggression | Decisions, Pace, Concentration |
| Stopping Wide Centre-Back | SWD | DC | Heading, Marking, Tackling, Anticipation, Positioning, Strength, Jumping reach, Bravery, Aggression | Decisions, Acceleration, Pace, Agility, Concentration |
| Wide Centre-Back | WCB | DC | Heading, Marking, Tackling, Anticipation, Positioning, Strength, Jumping reach | Decisions, Acceleration, Pace, Bravery, Aggression, Agility, Concentration |

### Full-backs and wing-backs

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Full-Back | FB | DL, DR | Marking, Tackling, Anticipation, Positioning, Teamwork, Acceleration | Decisions, Work rate, Stamina, Pace, Aggression, Agility, Concentration |
| Holding Full-Back | HFB | DL, DR | Marking, Tackling, Anticipation, Decisions, Positioning, Acceleration, Concentration | Teamwork, Pace, Agility |
| Holding Wing-Back | HWB | WBL, WBR | Marking, Tackling, Anticipation, Decisions, Positioning, Acceleration, Concentration | Teamwork, Stamina, Pace, Agility |
| Pressing Full-Back | PFB | DL, DR | Marking, Tackling, Anticipation, Positioning, Teamwork, Work rate, Acceleration, Aggression | Decisions, Stamina, Pace, Bravery, Agility, Concentration |
| Pressing Wing-Back | PWB | WBL, WBR | Marking, Tackling, Anticipation, Positioning, Teamwork, Work rate, Acceleration, Stamina, Aggression | Decisions, Pace, Bravery, Agility, Concentration |
| Wing-Back | WB | WBL, WBR | Marking, Tackling, Anticipation, Positioning, Teamwork, Acceleration, Stamina | Decisions, Work rate, Pace, Aggression, Agility, Concentration |

### Central and defensive midfielders

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Central Midfielder | CM | MC | Tackling, Decisions, Teamwork, Work rate | Marking, Anticipation, Positioning, Stamina, Aggression, Concentration |
| Defensive Midfielder | DM | DM | Tackling, Anticipation, Decisions, Positioning, Teamwork, Work rate | Marking, Strength, Stamina, Aggression, Concentration |
| Dropping Defensive Midfielder | DDM | DM | Marking, Tackling, Anticipation, Decisions, Positioning, Teamwork, Work rate, Strength, Jumping reach, Concentration | Stamina, Aggression |
| Pressing Central Midfielder | PCM | MC | Tackling, Anticipation, Decisions, Teamwork, Work rate, Stamina, Aggression | Marking, Positioning, Strength, Pace, Concentration |
| Pressing Defensive Midfielder | PDM | DM | Tackling, Anticipation, Decisions, Positioning, Teamwork, Work rate, Stamina, Aggression | Marking, Strength, Pace, Concentration |
| Screening Central Midfielder | SCM | MC | Marking, Tackling, Decisions, Positioning, Concentration | Anticipation, Teamwork, Work rate, Stamina |
| Screening Defensive Midfielder | SDM | DM | Marking, Tackling, Anticipation, Decisions, Positioning, Concentration | Teamwork, Work rate, Strength, Stamina |
| Wide Covering Central Midfielder | WCM | MC | Marking, Tackling, Decisions, Teamwork, Work rate, Stamina, Agility | Anticipation, Positioning, Pace, Aggression, Concentration |
| Wide Covering Defensive Midfielder | WDM | DM | Marking, Tackling, Anticipation, Decisions, Positioning, Teamwork, Work rate, Stamina, Agility | Strength, Pace, Aggression, Concentration |

### Wide roles

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Inside Outlet Winger | IOW | AML, AMR | Off the ball, Anticipation, Decisions, Teamwork, Balance, Concentration | Dribbling, Marking, First touch, Acceleration, Strength, Composure |
| Tracking Wide Midfielder | TWM | ML, MR | Anticipation, Decisions, Teamwork, Work rate, Acceleration, Stamina, Aggression | Marking, Off the ball, Tackling, Positioning, Pace, Agility |
| Tracking Winger | TW | AML, AMR | Anticipation, Decisions, Teamwork, Work rate, Acceleration, Stamina, Aggression | Marking, Off the ball, Tackling, Positioning, Pace, Agility |
| Wide Midfielder | WMF | ML, MR | Decisions, Teamwork, Work rate, Acceleration | Marking, Off the ball, Anticipation, Stamina, Pace, Aggression, Agility |
| Wide Outlet Wide Midfielder | OWM | ML, MR | Off the ball, Anticipation, Decisions, Teamwork, Pace, Concentration | Dribbling, Marking, First touch, Acceleration, Agility, Composure |
| Wide Outlet Winger | WOW | AML, AMR | Off the ball, Anticipation, Decisions, Teamwork, Pace, Concentration | Dribbling, Marking, First touch, Acceleration, Agility, Composure |
| Winger | W | AML, AMR | Anticipation, Decisions, Teamwork, Work rate, Acceleration | Marking, Off the ball, Stamina, Pace, Aggression, Agility |

### Attacking midfielders and forwards

| Role | Code | Slots | Key attributes | Preferable attributes |
|---|---|---|---|---|
| Attacking Midfielder | AM | AMC | Anticipation, Decisions, Work rate | Marking, Off the ball, Teamwork, Stamina, Aggression |
| Central Outlet Attacking Midfielder | OAM | AMC | Off the ball, Anticipation, Decisions, Teamwork, Balance, Concentration | Marking, First touch, Strength, Composure |
| Central Outlet Centre Forward | OCF | ST | Off the ball, Anticipation, Decisions, Teamwork, Balance, Concentration | Marking, First touch, Strength, Composure |
| Centre Forward | CFD | ST | Anticipation, Decisions, Work rate | Marking, Off the ball, Teamwork, Stamina, Aggression |
| Splitting Outlet Attacking Midfielder | SAM | AMC | Off the ball, Anticipation, Decisions, Teamwork, Pace, Concentration | Marking, First touch, Acceleration, Composure |
| Splitting Outlet Centre Forward | SCF | ST | Off the ball, Anticipation, Decisions, Teamwork, Pace, Concentration | Marking, First touch, Acceleration, Composure |
| Tracking Attacking Midfielder | TAM | AMC | Anticipation, Decisions, Teamwork, Work rate, Stamina, Aggression | Marking, Off the ball, Positioning |
| Tracking Centre Forward | TCF | ST | Anticipation, Decisions, Teamwork, Work rate, Stamina, Aggression | Marking, Off the ball, Positioning |
