import type { Reference } from '#lib/ui/index.js';

/** Work on games close to this one. No paper analyses this exact game. */
export const REFERENCES: readonly Reference[] = [
	{
		cite: 'Fujishima, Y., McAdams, D. & Shoham, Y. (1999).',
		title: 'Speeding up ascending-bid auctions.',
		venue: 'IJCAI-99.',
		href: 'https://ijcai.org/proceedings/1999/80',
		impact: 'Survival auctions: the lowest sealed bid drops out each round.'
	},
	{
		cite: 'Baye, M. R., Kovenock, D. & de Vries, C. G. (1996).',
		title: 'The all-pay auction with complete information.',
		venue: 'Economic Theory 8, 291–305.',
		href: 'https://doi.org/10.1007/BF01211819',
		impact: 'Everyone pays their bid: why no pure strategy is safe.'
	},
	{
		cite: 'Bulow, J. & Klemperer, P. (1999).',
		title: 'The generalized war of attrition.',
		venue: 'American Economic Review 89, 175–189.',
		href: 'https://doi.org/10.1257/aer.89.1.175',
		impact: 'Many players, one drops out at a time: outlast at least cost.'
	},
	{
		cite: 'Cinyabuguma, M., Page, T. & Putterman, L. (2005).',
		title: 'Cooperation under the threat of expulsion in a public goods experiment.',
		venue: 'Journal of Public Economics 89, 1421–1435.',
		href: 'https://ideas.repec.org/a/eee/pubeco/v89y2005i8p1421-1435.html',
		impact: 'Expelling low givers: the human version of this rule.'
	}
];
