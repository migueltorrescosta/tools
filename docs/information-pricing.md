# Information Pricing: how it works

The definitions behind `/information-pricing`. The page's "How it works" gives the short version; the background is in [Pricing Information](https://blog.mptc.uk/posts/Pricing-Information).

## Model

Describe what you don't know as inputs with a distribution (Fixed for what you do know), add in-between formulas (intermediates), then list your options (decisions) and a reward formula for them. Run draws many scenarios and scores every option in each one. Add scenarios appends more draws to the ones you have. The preset, Run and the run settings (samples and seed, behind the Advanced line) sit together in the Run box; Add scenarios and the scenarios CSV appear next to the run's status once a run has finished. The CSV holds every scenario: its inputs, intermediates, each decision's reward and opportunity loss, and the optimal reward.

## Expected opportunity loss

In each scenario one option comes out on top. Any other option leaves money on the table: its opportunity loss. Average that over the scenarios and you get the expected opportunity loss (EOL).

## Value of perfect information

The best option's EOL is the expected value of perfect information (EVPI): if someone could tell you the future, that's the most their tip is worth.

## Value of information per input

The value of information asks the same for one input at a time: how much would you save if you only knew roughly where that input lands? It tells you which uncertainty is worth paying to resolve. Each input is cut into quantile groups (bins), the best option is picked per group, and the saving is scored with 5-fold cross-validation. Intermediates get the same treatment, but they are worked out from the inputs, so their values overlap with the inputs' and don't add up with them.

## Share of profit spread

The scatter puts each input's value of knowing it first (across) against its share of profit spread (up): how much of the ups and downs in the profit of the recommended decision come from that input alone, from 0 % to 100 %. It is the between-group share of the reward's variance, with Kelley's bias correction so an input that doesn't matter scores about zero. An input can move the profit a lot and still not change the decision.

## Policy tree

The policy tree turns that into a rule of thumb: a few splits on the inputs, each ending in the option to pick there, learned on the first 80 % of the scenarios and checked on the last 20 %. Its settings cap its depth (default 2), its smallest group as a share of all scenarios (default 1 %) and the smallest share of the root's loss a split must cut to be kept (min impurity decrease, default 0.001).
