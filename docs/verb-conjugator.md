# Verb Conjugator

Practise Italian, Spanish, Portuguese, Greek and German verbs: the card shows one verb in one tense with one person blank, and you type that line. The whole page, its ⓘs included, follows the practised language (tools#54); the ⓘ texts are in `src/routes/verb-conjugator/lib/help.ts`.

## The rules (`src/lib/verbs.ts`)

- **Answer:** the pronoun, then the form ("io sono"). For a combined person ("lui/lei", "ele/ela/você") any one pronoun, or the whole label, will do; the pronoun's accents are optional ("tu" for "tú"). The form must match the table or one of its listed alternatives, accents included; case and extra spaces are ignored.
- **Deck:** every playable slot of the chosen verbs and tenses (empty slots such as the Italian imperative's "io" are left out). A slot leaves the deck after 2 correct answers; once none are left, the card offers to start over.
- **Next card:** drawn at random with weight (2 + wrong answers for its verb) × (2 + for its tense) × (2 + for its person), so what you get wrong comes back more often.
- **Coverage:** chosen slots answered correctly at least once, over all chosen slots.
- **Accuracy:** correct answers over all answers in the history, which keeps the latest 200.
- Each language keeps its own choices and session in localStorage; starting over clears only that language's session.
- **Greek** (`src/lib/data/greek-conjugations.ts`): Standard Modern Greek in monotonic Greek script; verbs are named by their 1st person present (γράφω). Forms built with θα, να or έχω are typed whole ("εγώ θα γράψω"). Imperatives ask only εσύ and εσείς; verbs with no perfective aspect (είμαι, έχω, ξέρω) have no aorist-based tenses, and deponents (έρχομαι, …) have no -οντας participle. Common spoken variants (γράφουνε, γράψανε, αγαπάνε, ήμουνα) are accepted. Forms follow en.wiktionary.org's tables.
- **German** (`src/lib/data/german-conjugations.ts`): Standard German, verbs named by their infinitive. Compound forms are typed whole ("ich habe gemacht", "ich würde gehen"), and separable verbs as in a main clause ("ich stehe auf", "ich bin aufgestanden"). Umlauts and ß are required. The imperative asks du, ihr and Sie, pronoun first like every answer ("Sie gehen"; the -e of "mach(e)" is optional); the modals and wissen (rare "wisse") are not asked. Konjunktiv II is the one-word form (ginge, käme; short forms such as "kämst" accepted where Wiktionary lists them), and "Konjunktiv II (würde)" the periphrasis. fahren takes sein, with haben accepted. Forms follow en.wiktionary.org's tables.
