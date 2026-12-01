import type { Reference } from '#lib/ui/index.js';

/** The work behind the split tool: a short reference, its link, and what it gives this tool. */
export const REFERENCES: readonly Reference[] = [
	{
		cite: 'Su, F. E. (1999).',
		title: "Rental harmony: Sperner's lemma in fair division.",
		venue: 'American Mathematical Monthly 106(10).',
		href: 'https://doi.org/10.2307/2589747',
		impact: 'The stopping rule: different picks at the shown amounts mean nobody swaps.'
	},
	{
		cite: 'Halpern, D. & Shah, N. (2019).',
		title: 'Fair division with subsidy.',
		venue: 'SAGT 2019.',
		href: 'https://doi.org/10.1007/978-3-030-30473-7_25',
		impact: "Items go to their likely top valuer, priced by each person's values."
	},
	{
		cite: 'Gal, Y., Mash, M., Procaccia, A. D. & Zick, Y. (2017).',
		title: 'Which is the fairest (rent division) of them all?',
		venue: 'Journal of the ACM 64(6).',
		href: 'https://doi.org/10.1145/3131361',
		impact: 'Among fair payments, favour the worst-off person; users rated it fairer.'
	},
	{
		cite: 'Peters, D., Procaccia, A. D. & Zhu, D. (2022).',
		title: 'Robust rent division.',
		venue: 'NeurIPS 35.',
		href: 'https://doi.org/10.52202/068431-1008',
		impact: "Payments keep a safety margin sized to the model's doubt."
	},
	{
		cite: 'Allenby, G. M. & Rossi, P. E. (1998).',
		title: 'Marketing models of consumer heterogeneity.',
		venue: 'Journal of Econometrics 89(1-2).',
		href: 'https://doi.org/10.1016/S0304-4076(98)00055-4',
		impact: "Values share a common part, so one person's picks inform everyone's."
	},
	{
		cite: 'Sauré, D. & Vielma, J. P. (2019).',
		title: 'Ellipsoidal methods for adaptive choice-based conjoint analysis.',
		venue: 'Operations Research.',
		href: 'https://doi.org/10.1287/opre.2018.1790',
		impact: "Each pick updates a Gaussian estimate of everyone's values."
	},
	{
		cite: 'Saha, A. & Gopalan, A. (2019).',
		title: 'Active ranking with subset-wise preferences.',
		venue: 'AISTATS.',
		href: 'https://arxiv.org/abs/1810.10321',
		impact: "A bigger menu doesn't cut rounds, so one group per person."
	},
	{
		cite: 'Boutilier, C., Regan, K. & Viappiani, P. (2009).',
		title: 'Online feature elicitation in interactive optimization.',
		venue: 'ICML.',
		href: 'https://icml.cc/Conferences/2009/papers/427.pdf',
		impact: 'Each round shows the current best split, not a generic question.'
	},
	{
		cite: 'Lee, M. K. & Baykal, S. (2017).',
		title:
			'Algorithmic mediation in group decisions: Fairness perceptions of algorithmically mediated vs. discussion-based social division.',
		venue: 'CSCW.',
		href: 'https://minlee.ischool.utexas.edu/materials/Publication/2017-CSCW-AlgorithmicMediation_Fairness.pdf',
		impact: 'People pick groups instead of typing values, and picks stay visible.'
	},
	{
		cite: 'Lee, M. K., Jain, A., Cha, H. J., Ojha, S. & Kusbit, D. (2019).',
		title:
			'Procedural justice in algorithmic fairness: Leveraging transparency and outcome control for fair algorithmic mediation.',
		venue: 'Proceedings of the ACM on Human-Computer Interaction 3(CSCW).',
		href: 'https://minlee.ischool.utexas.edu/materials/Publication/2019-CSCW-Al_ProceduralFairness.pdf',
		impact: 'Moving items on the result and re-checking raised perceived fairness.'
	},
	{
		cite: 'Velez, R. A. (2019).',
		title: 'Expressive mechanisms for equitable rent division on a budget.',
		venue: 'arXiv:1902.02935.',
		href: 'https://arxiv.org/abs/1902.02935',
		impact: "Even gamed picks leave a fair rule's stable outcomes fair."
	},
	{
		cite: 'Hosseini, H., Kavner, J., Sikdar, S., Vaish, R. & Xia, L. (2022).',
		title: 'Epistemic vs. counterfactual fairness in allocation of resources.',
		venue: 'arXiv:2212.04574.',
		href: 'https://arxiv.org/abs/2212.04574',
		impact: "People judge a split by whether they'd swap; the text says so."
	},
	{
		cite: 'W3C (2023).',
		title: 'Web Content Accessibility Guidelines 2.2, SC 2.5.7 Dragging Movements.',
		venue: '',
		href: 'https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html',
		impact: 'Every drag also works by a tap, or Enter, then a target.'
	},
	{
		cite: 'This tool (2026).',
		title: 'Simulation of the Start step, commit 93e4057.',
		venue: '',
		href: 'https://github.com/migueltorrescosta/tools/commit/93e4057d5fdbe60aafc7706192d9c22040180e32',
		impact: 'No paper covers Start claims; simulated, they raise top-valuer matches.'
	}
];
