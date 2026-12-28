# Music made in code

Original notes from oscillators and seeded noise, so no track is borrowed. [The Reel brief](../../produce/infographic-reels/build.md#sound) still says no music in infographic Reels. This was used on the 15 second test only, and whether made music is allowed in Reels is Leon's call.

| Part | How it's made | Level |
| --- | --- | --- |
| Kick, every beat | Sine sweeping down to 48 Hz, `exp(-13t)` | 0.75 |
| Hat, off beats | High-passed noise, `exp(-60t)` | 0.09 |
| Clap, beats 2 and 4 | Filtered noise, `exp(-28t)` | 0.2 |
| Bass, twice a beat | Chord root two octaves down, sine plus its octave | 0.26, 0.16 |
| Pluck, twice a beat | Chord notes one octave up, sine plus third harmonic | 0.085 |

- **Loop length decides tempo.** 128 BPM gives 32 beats in exactly 15 seconds.
- Chords that worked: Am, F, C, G, four beats each.
- Let note tails wrap round to the start, so the loop has no seam.
- Give every note a 3 ms attack and a 10 ms release, or it clicks.
- Seed the noise, so two renders match.
