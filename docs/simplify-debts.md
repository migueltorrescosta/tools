# Simplify Debts: how it works

The details behind `/simplify-debts`. Enter each person's net balance: positive if the group owes them money, negative if they owe the group. The payments appear once the balances add up to 0.

## Fewest payments

The total money that changes hands is the same in every plan where nobody passes money on: the sum of what the debtors owe. Only the number of payments varies. A set of people whose balances add up to 0 can settle among themselves in one payment fewer than their number, so the fewest payments for the whole group is the number of people with a balance, minus the most sets it splits into that each add up to 0. Finding that split is NP-hard (Verhoeff, "Settling multiple debts efficiently", Informatics in Education 3(1), 2004).

`settle` in `src/lib/simplify-debts.ts` first pairs off equal and opposite balances, which some best plan always keeps. For up to `EXACT_LIMIT` (22) remaining people it then finds the best split exactly with a dynamic program over subsets (Pătcaş, arXiv:1111.3663). Above that it settles the rest as one set and the page says the result may not be the fewest; it still needs at most one payment fewer than people. Groups of more than `SYNC_LIMIT` (16, in `src/routes/simplify-debts/+page.svelte`) people settle in a worker (`simplify-debts.worker.ts`) so typing stays smooth; 22 people take about 0.3 s on a laptop.

The largest-debtor-pays-largest-creditor rule that most apps use needs at least one extra payment in about a quarter of random 10-person groups with round amounts.

## No crossing ribbons

Inside each set, payers and receivers are sorted largest first and paid off in step (the north-west corner rule of the transportation problem): each payment clears a payer or a receiver. Drawn with payers on the left and receivers on the right in that order, and sets stacked one after another, no two ribbons in the Sankey diagram cross. `simplify-debts.spec.ts` checks this together with the payment count.

## Sharing

Copy puts the payments on the clipboard, one per line. Copy link puts the names and balances after the `#` of the address, which browsers never send to the server. Editing a balance removes it from the address bar.

Asset Splitting settles its final balances with the same `settle`.
