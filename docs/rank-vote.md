# Rank Vote: how it works

The details behind `/rank-vote`. The page's "How it works" gives the short version.

## The flow

1. Create a ballot with a title and its options.
2. Share the vote link (the copy icon, or the QR code). Each voter ranks the options and presses Send my vote, which opens the phone's share sheet, or copies the message "My vote for <title>: <code>" on a computer.
3. Paste what voters send into the tally page's Votes box, one per line. The page answers with one sentence (the Condorcet winner, else the instant-runoff winner) and keeps every count under "Compare counting methods".

Or skip the ballot: upload a file of votes from a form, a spreadsheet or another voting tool under "Count a file of votes". "Check the file" lists the options, the kind of ballot and the number of voters, shows the first ballots beside the file's lines, and lets you correct each guess. Nothing is counted until you press "Count the votes"; the reading stays open to change below the results. The file never leaves the browser, and stays for the browser session so a reload keeps it.

## Reading the Votes box

Each non-blank line is "Name code", a bare code, or any text that holds a code, such as a forwarded message with a chat prefix. The code is the last word on the line that is a valid vote for this ballot (right length, in range and passing the check symbol). The name is the text before it, or before "My vote for" in a forwarded message; a line with no name is called Voter N. A later line for the same name replaces the earlier vote. Lines without a valid code are listed under the box by line number.

The ballot lives in the link itself; entered votes are saved in this browser only.

## Reading a vote file

`parseVoteFile` in `src/lib/rank-vote/parse.ts` turns a file into weighted ballots (`Profile` in `src/lib/rank-vote/ballots.ts`). It tries the formats in this order:

1. **BLT** (OpenSTV, OpaVote, Scottish council data): a first line "options seats", optional withdrawn options as negative numbers, ballot lines "weight c1 c2=c3 … 0", a line "0", then the quoted names and title. Withdrawn options are left out.
2. **PrefLib**: `# ALTERNATIVE NAME i:` headers and "count: 1,2,{3,4}" lines (.soc, .soi, .toc, .toi), or the older numbered layout. A two-category .cat file reads as approval ballots, its first category approved.
3. **Preference lines**: ABIF ("27: A>B=C", "=A:[Full name]" declarations, "A/5" ratings), the Condorcet Election Format ("#/Candidates: A ; B", "#/Number of Seats: 2", "A > B * 42", "tags || …", "^weight") and plain "A > B > C" lines with a count before or after. Ratings make score ballots. "#/Implicit Ranking: false" is noted and ignored.
4. **A table** (CSV, TSV or semicolons; the delimiter and RFC 4180 parsing come from `src/lib/symbolic-regression/csv.ts`). The first row is a header when it holds a known column name, a word over a column of numbers, or a value that never recurs below it. Each column gets a role:
   - **count**: a header such as Count, Votes or Weight over non-negative numbers. Each row then stands for that many voters.
   - **ignore**: timestamps, dates, emails, names, ids, precincts, and row numbers 1, 2, 3, …
   - **rank**: a preference position (Choice_1, Rank 2, 2nd choice) whose cells name options, as in cast vote records. A blank, "undervote", "skipped" or "overvote" cell skips that rank, and later preferences still count (the Minneapolis rule); an option ranked twice counts at its first rank. A single such column (with a count column, a table of totals) reads as one option per ballot.
   - **mark**: an option (its header, or the text in brackets of a Google Forms grid header) whose cells are marks. Marks are approval ticks when they are all yes/no, x or 0/1; scores when they are grade words or numbers that are not ranks; ranks ("1", "1st", "First choice") when each row's numbers start at 1 and stay within the number of options.
   - **list**: one cell holds several options: "A > B" is an order, "A;B;C" is an order when every cell names every option (Microsoft Forms ranking), and "A, B" is a set of approved options (Google Forms checkboxes).

   Votes come from list columns, else rank columns, else mark columns. Names match regardless of case and spacing. Identical ballots are merged, so a cast vote record of a million rows counts as its distinct ballots.

Every guess shows in "How the file was read" and can be changed: the format, the delimiter, the header row, each column's role, what marks mean and what lists mean. Lines that cannot be read are listed by number. A file holds at most 30 options.

## Ballots

A ballot is a weak order: groups of tied options, best first, with any unranked options tied below every ranked one. Approval ballots are one group (approved over the rest); score ballots keep their scores and rank by them. Where a method needs one option from a ballot (a first preference, a last place), a tie splits the ballot's weight equally.

The answer sentence for ranked ballots names the Condorcet winner, else the instant-runoff winner. Approval ballots go to the most approvals, score ballots to the highest total, single-option ballots to the most votes.

## Charts

Charts show the votes before any method counts them (`src/lib/rank-vote/charts.ts`). Following the Center for Civic Design's results testing and Cleveland and McGill's ranking of visual encodings, they are sorted bars with the value printed, not pies:

- **First preferences** (ranked and single-pick ballots), with a line at half the voters; **Voters approving each option** (approval); **Average score** (score).
- **Spread of scores** (score ballots): each option's scores as one bar, pale to deep, with the median at the half-way line (a merit profile). At most six score bands.
- **Head to head** (ranked and score ballots, up to 12 options): a scorecard after Equal Vote's Ranked Robin results, which were designed for general audiences. One row per option, best record first, with a chip for each rival it beats (✓), ties (=) or loses to (✗) and the share of voters on its side; options that beat each other in a circle are named under it. A full grid of node-link arrows was rejected: every pair has an edge, the case where arrow diagrams read worst. The pair grid stays in the full count of Copeland, Minimax, Schulze, Ranked Pairs and Kemeny-Young.
- **Rounds** (instant runoff, two-round, STV): one bar per option for the round picked, the votes gained that round in a second colour, with the majority or quota line.

## The counts

Every method that fits the ballots runs. "Compare counting methods" groups the methods by the option they elect, most methods first; a method's name opens its full count and a link to a reference that explains it. Elimination methods break ties for last place by the backward tie-break (lowest in the previous round, then the one before) and, if still tied, check every way of breaking the tie: when they all lead to the same winner the tied options drop together, otherwise the count ends in a tie. No single-winner result depends on the order options are listed in.

Ranked ballots (and score ballots, by their implied order):

- **First Past The Post**: most first preferences.
- **Two-round runoff**: a majority of first preferences wins; otherwise the top two (all tied at the cut) meet, each ballot counting for the finalist it ranks higher.
- **Instant Runoff**: the fewest first preferences drops out, round by round, until one option has more than half the first preferences still in play.
- **Coombs**: the option ranked last most often drops out until one has a majority of first preferences.
- **Bucklin**: count first preferences, then add second options, and so on, until an option is on more than half the ballots; the highest count wins.
- **Borda count**: with $n$ options, first place scores $n-1$ points and last 0; tied places share their points.
- **Baldwin**: recount Borda among the remaining options and drop the lowest, until one is left.
- **Nanson**: recount Borda and drop every option below the average, until one is left.
- **Copeland**: head-to-head wins minus losses. A option that beats every other is the Condorcet winner.
- **Minimax**: the smallest worst head-to-head defeat, by margin.
- **Schulze**: an option beats another when its strongest chain of head-to-head wins (by winning votes) is stronger.
- **Ranked Pairs**: lock in head-to-head wins from the largest margin down, skipping any that would close a cycle; pairs with equal margin and winning votes are locked together, and each that would close a cycle among them is skipped.
- **Kemeny-Young** (up to 16 options): the order that agrees with the most head-to-head preferences. When several orders tie, every option that heads one shares first place.

Approval ballots: **Approval**, most approvals.

Score ballots:

A blank score counts as 0, as in the standard Score and STAR rules; "Blank scores count as" in Setup can skip blanks instead, so averages and medians cover only the voters who scored each option.

- **Score**: highest average score.
- **STAR**: the two highest averages meet in a runoff, won by the finalist scored higher on more ballots (with blanks skipped, a ballot that leaves a finalist blank has no say). A tied runoff goes to the higher average.
- **Majority judgment**: each option's grade is the highest score that more than half of its graders give it or better; equal grades are split by the majority gauge.

## Words

The page names the things voted on **options** (a person, a food, a date), never "choices", which could also mean what voters picked. One voter's submission is a **ballot**, the order on it a **ranking**, a counting step a **round**, and the STV threshold the **quota**.

## Several seats (STV)

`stv` in `src/lib/rank-vote/stv.ts` fills a number of seats (the file's, else 2) under the rules you pick:

- **Gregory** (weighted inclusive, as in Scottish local elections): an option that reaches the quota is elected and every ballot it holds moves on at the surplus fraction of its value, one surplus per round, largest first. The Droop quota is $\lfloor v/(s+1) \rfloor + 1$ for $v$ voters and $s$ seats.
- **Last parcel** (Gregory as in ERS97 and the Australian Senate before 2016): only the ballots that arrived in the transfer that pushed the option over the quota move on, at the surplus over their value (at most their full value). A option elected on first preferences moves all its ballots, as in Gregory.
- **Whole ballots** (the Cincinnati method of Cambridge, Massachusetts): the surplus moves as whole ballots, every $n$-th ballot of the pile in the order they arrived, $n$ being the pile over the surplus. Ballots arrive in file order, identical ballots together.
- **Meek**: each elected option keeps just enough of every ballot that reaches it to stay at the quota and passes the rest on; the quota, $v/(s+1)$ with Droop, shrinks as ballots run out of options.
- Either with the **Hare quota** $v/s$: "Several seats" compares the four rules with the Droop quota, and each rule's count can switch to Hare.

When no option reaches the quota, the lowest drops out (backward tie-break, then the option listed last, which the page notes). When the options left fit the seats left, they are all elected.
