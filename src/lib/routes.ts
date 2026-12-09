import type { RouteId } from '$app/types';

/** The index page's sections, in display order. */
export const TOOL_GROUPS = [
	'Developer',
	'Everyday',
	'Data and politics',
	'Science and simulation'
] as const;
export type ToolGroup = (typeof TOOL_GROUPS)[number];

/** A tool listed on the index page. `path` is the route directory under src/routes. */
export interface ToolRoute {
	path: RouteId;
	name: string;
	/** One plain sentence that fits two lines of a 240px card. */
	description: string;
	group: ToolGroup;
}

export const routes: ToolRoute[] = [
	{
		path: '/jwt',
		name: 'JWT Parser',
		description: 'Read, build and check JSON Web Tokens.',
		group: 'Developer'
	},
	{
		path: '/format',
		name: 'Format Checker',
		description: 'Check JSON, YAML, XML, Markdown or text for errors.',
		group: 'Developer'
	},
	{
		path: '/cipher',
		name: 'Encrypter/Decrypter',
		description: 'Encrypt and decrypt text with AES, RSA and more.',
		group: 'Developer'
	},
	{
		path: '/wordle',
		name: 'Wordle Solver',
		description: 'Get the next Wordle guess from the tile colours.',
		group: 'Everyday'
	},
	{
		path: '/split',
		name: 'Asset Splitting',
		description: 'Share assets fairly, with small payments to even out.',
		group: 'Everyday'
	},
	{
		path: '/simplify-debts',
		name: 'Simplify Debts',
		description: 'Turn who owes what into the fewest payments.',
		group: 'Everyday'
	},
	{
		path: '/rank-vote',
		name: 'Rank Vote',
		description: 'Run a ranked vote and count it four ways.',
		group: 'Everyday'
	},
	{
		path: '/implicit-association',
		name: 'Implicit Association',
		description: 'Test which ideas you link, and track your results.',
		group: 'Everyday'
	},
	{
		path: '/verb-conjugator',
		name: 'Verb Conjugator',
		description: 'Practise Italian, Spanish, Portuguese and Greek verbs.',
		group: 'Everyday'
	},
	{
		path: '/decision-tree',
		name: 'Decision Tree',
		description: 'Answer a few questions to pick a car, a faith or a unit.',
		group: 'Everyday'
	},
	{
		path: '/timelines',
		name: 'Timelines',
		description: 'Browse dated events: elections, holidays and more.',
		group: 'Data and politics'
	},
	{
		path: '/volt',
		name: 'Volt',
		description: 'Who holds or held office for Volt Europa.',
		group: 'Data and politics'
	},
	{
		path: '/company-trends',
		name: 'Company Trends',
		description: 'Watch 43 companies’ revenue and margin move since 2000.',
		group: 'Data and politics'
	},
	{
		path: '/institutions',
		name: 'Institutions',
		description: 'Who does what: EU, Portugal, AI, money, internet, health.',
		group: 'Data and politics'
	},
	{
		path: '/symbolic-regression',
		name: 'Symbolic Regression',
		description: 'Find short equations that fit your CSV.',
		group: 'Science and simulation'
	},
	{
		path: '/ancilla-mzi',
		name: 'Ancilla vs MZI',
		description: 'Test whether an ancilla beats a plain interferometer.',
		group: 'Science and simulation'
	},
	{
		path: '/deconvolution',
		name: 'Deconvolution',
		description: 'Simulate noisy data and recover the signal and the noise.',
		group: 'Science and simulation'
	},
	{
		path: '/fines-vs-inspections',
		name: 'Fines vs Inspections',
		description: 'Simulate and fit cheating under inspections and fines.',
		group: 'Science and simulation'
	},
	{
		path: '/information-pricing',
		name: 'Information Pricing',
		description: 'Price what knowing more is worth before you decide.',
		group: 'Science and simulation'
	},
	{
		path: '/scientific-derivations',
		name: 'Scientific Derivations',
		description: 'Follow a paper’s derivation step by step.',
		group: 'Science and simulation'
	},
	{
		path: '/atlast-sensitivity',
		name: 'AtLAST Sensitivity',
		description: 'Work out how long a telescope must stare to see a source.',
		group: 'Science and simulation'
	},
	{
		path: '/chaos-game',
		name: 'Chaos Game',
		description: 'Jump towards random points and watch fractals appear.',
		group: 'Science and simulation'
	},
	{
		path: '/liars-game',
		name: "Liar's Game",
		description: 'Give least and you are out: outlast the bots.',
		group: 'Science and simulation'
	},
	{
		path: '/test-results',
		name: 'Test Results',
		description: 'What a positive or negative test really means.',
		group: 'Everyday'
	},
	{
		path: '/bandit',
		name: 'Multi-Armed Bandit',
		description: 'Pull hidden slot machines, then race bandit algorithms.',
		group: 'Science and simulation'
	},
	{
		path: '/phase-planes',
		name: 'Phase Planes',
		description: 'Draw phase portraits of 2D differential equations.',
		group: 'Science and simulation'
	},
	{
		path: '/model-comparison',
		name: 'Model Comparison',
		description: 'Fit several models to your data and see which one wins.',
		group: 'Science and simulation'
	}
];
