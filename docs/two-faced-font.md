# Two-Faced Font

Patches a static TrueType font so that it draws chosen text as other text, while the text itself (what is copied, searched and read aloud) stays the same. Idea from [ttf.wtf](https://ttf.wtf/), whose code is closed; the mechanism here was worked out by reading the GSUB tables of fonts it produces, and none of its code is reused.

## Method

- `src/lib/two-faced-font/sfnt.ts` reads the font's tables and Unicode `cmap`, appends one empty zero-advance glyph when a rule needs to hide characters (`addEmptyGlyph`), and writes the font back with fresh checksums (`writeSfnt`).
- `pattern.ts` expands a pattern into every fixed-length sequence of character sets it can match (`expandPattern`). Alternation, `?` and `{n,m}` become several sequences, longest first; `+`, `*`, `{n,}`, anchors, lookarounds and lazy repeats are refused, since a font rule matches a fixed number of characters.
- `rules.ts` turns each sequence into a chained-context substitution (`compileRules`). A `\b` at either end becomes a blocker placed before it: a substitution that matches where the boundary fails (a word character before or after) and changes nothing. The replacement is split across the matched characters (`distribute`). `simulate` replays what a shaping engine does, for the page's highlights.
- `gsub.ts` writes the GSUB table (`buildGsub`): one type 6 format 3 lookup under `calt`, one subtable per substitution in rule order, each matched position pointing to a single or multiple substitution, all behind type 7 extension subtables.

## Limits

- The new GSUB replaces the font's own, so an uploaded font loses its ligatures and alternates; GPOS kerning stays.
- CFF (`OTTO`), WOFF, collections and variable fonts are refused. `hdmx`, `LTSH`, `VDMX` and `DSIG` are dropped.
- A `\b` blocker ends the lookup at the character it guards, so no later rule or alternative is tried there: with `\bcat` before a rule for `c`, the `c` in `scat` stays as it is. OpenType can't express the start or end of a run, so blockers are the only way to hold a boundary; the page's highlights show what the font really does.
- HarfBuzz skips default-ignorable characters (soft hyphen, ZWJ, variation selectors) when it matches, so a rule can still fire across one; the highlights don't model that.
- `\w` and `\b` use ASCII word characters, as JavaScript does without the `u` flag.
- A rule set may expand to at most 2,000 substitutions (`MAX_CONTEXTS`).
- The specs shape every case with HarfBuzz (`harfbuzzjs`, a dev dependency), the engine of Chrome and Firefox, and check that `simulate` predicts it. CoreText (Safari) and DirectWrite were not tested.
