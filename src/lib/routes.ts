import type { RouteId } from '$app/types';

/** The index page's groups, in display order, each drawn as its own box. At most five: a page
 * holds at most five boxes (docs/design.md). */
export const TOOL_GROUPS = [
	'Developer',
	'Everyday',
	'Learn and play',
	'World data',
	'Science'
] as const;
export type ToolGroup = (typeof TOOL_GROUPS)[number];

/** Shown before each group's heading. Decorative: screen readers skip it. */
export const GROUP_EMOJI: Record<ToolGroup, string> = {
	Developer: '🛠️',
	Everyday: '🧾',
	'Learn and play': '🎲',
	'World data': '🌍',
	Science: '🔬'
};

/** A tool listed on the index page. `path` is the route directory under src/routes. */
export interface ToolRoute {
	path: RouteId;
	name: string;
	/** Shown before the name on the index, in search results and in the breadcrumb. Decorative. */
	emoji: string;
	/** One plain sentence that fits two lines of a 240px card. */
	description: string;
	group: ToolGroup;
	/** Search words a person may type that the name, description and page don't say: synonyms,
	 * the field, well-known names. Lower case. */
	keywords: string[];
	/** Two or three tools linked at the foot of this tool's page. */
	related: RouteId[];
}

export const routes: ToolRoute[] = [
	{
		path: '/jwt',
		name: 'JWT Parser',
		emoji: '🔑',
		description: 'Read, build and check JSON Web Tokens.',
		group: 'Developer',
		keywords: ['token', 'jose', 'auth', 'bearer', 'claims', 'base64'],
		related: ['/cipher', '/format']
	},
	{
		path: '/format',
		name: 'Format Checker',
		emoji: '✅',
		description: 'Check JSON, YAML, XML, Markdown or text for errors.',
		group: 'Developer',
		keywords: ['validate', 'validator', 'lint', 'syntax', 'parse'],
		related: ['/jwt', '/cipher']
	},
	{
		path: '/cipher',
		name: 'Encrypter/Decrypter',
		emoji: '🔐',
		description: 'Encrypt and decrypt text with AES, RSA and more.',
		group: 'Developer',
		keywords: ['encryption', 'crypto', 'password', 'base64', 'rot13', 'sha'],
		related: ['/jwt', '/format']
	},
	{
		path: '/two-faced-font',
		name: 'Two-Faced Font',
		emoji: '🎭',
		description: 'Patch a font to show one text and copy another.',
		group: 'Developer',
		keywords: [
			'ttf',
			'opentype',
			'gsub',
			'ligature',
			'typeface',
			'paste',
			'pastejacking',
			'clipboard',
			'spoof',
			'regex',
			'security'
		],
		related: ['/cipher', '/format']
	},
	{
		path: '/split',
		name: 'Asset Splitting',
		emoji: '⚖️',
		description: 'Share assets fairly, with small payments to even out.',
		group: 'Everyday',
		keywords: ['inheritance', 'estate', 'fair division', 'heirs'],
		related: ['/simplify-debts', '/rank-vote']
	},
	{
		path: '/simplify-debts',
		name: 'Simplify Debts',
		emoji: '💸',
		description: 'Turn who owes what into the fewest payments.',
		group: 'Everyday',
		keywords: ['expenses', 'owe', 'settle up', 'iou', 'trip'],
		related: ['/split', '/rank-vote']
	},
	{
		path: '/rank-vote',
		name: 'Rank Vote',
		emoji: '🗳️',
		description: 'Run a ranked vote and count it four ways.',
		group: 'Everyday',
		keywords: ['election', 'ranked choice', 'condorcet', 'instant runoff', 'poll', 'ballot'],
		related: ['/split', '/decision-tree']
	},
	{
		path: '/test-results',
		name: 'Test Results',
		emoji: '🩺',
		description: 'What a positive or negative test really means.',
		group: 'Everyday',
		keywords: ['bayes', 'false positive', 'sensitivity', 'specificity', 'screening', 'medical'],
		related: ['/model-comparison', '/information-pricing']
	},
	{
		path: '/decision-tree',
		name: 'Decision Tree',
		emoji: '🌳',
		description: 'Answer a few questions to pick a car, a faith or a unit.',
		group: 'Everyday',
		keywords: ['quiz', 'choose', 'religion', 'units'],
		related: ['/rank-vote', '/test-results']
	},
	{
		path: '/wordle',
		name: 'Wordle Solver',
		emoji: '🟩',
		description: 'Get the next Wordle guess from the tile colours.',
		group: 'Everyday',
		keywords: ['word game', 'puzzle', 'five letters'],
		related: ['/verb-conjugator', '/liars-game']
	},
	{
		path: '/verb-conjugator',
		name: 'Verb Conjugator',
		emoji: '🗣️',
		description: 'Practise Italian, Spanish, Portuguese, Greek, German verbs.',
		group: 'Learn and play',
		keywords: ['language', 'grammar', 'tenses', 'practice'],
		related: ['/wordle', '/implicit-association']
	},
	{
		path: '/implicit-association',
		name: 'Implicit Association',
		emoji: '🧠',
		description: 'Test which ideas you link, and track your results.',
		group: 'Learn and play',
		keywords: ['iat', 'bias', 'psychology', 'reaction time'],
		related: ['/verb-conjugator', '/fines-vs-inspections']
	},
	{
		path: '/liars-game',
		name: "Liar's Game",
		emoji: '🤥',
		description: 'Give least and you are out: outlast the bots.',
		group: 'Learn and play',
		keywords: ['game theory', 'bots', 'tournament', 'strategy'],
		related: ['/bandit', '/fines-vs-inspections']
	},
	{
		path: '/bandit',
		name: 'Multi-Armed Bandit',
		emoji: '🎰',
		description: 'Pull hidden slot machines, then race bandit algorithms.',
		group: 'Learn and play',
		keywords: ['reinforcement learning', 'explore exploit', 'ucb', 'thompson sampling', 'regret'],
		related: ['/information-pricing', '/liars-game']
	},
	{
		path: '/chaos-game',
		name: 'Chaos Game',
		emoji: '🌀',
		description: 'Jump towards random points and watch fractals appear.',
		group: 'Learn and play',
		keywords: ['fractal', 'sierpinski', 'ifs'],
		related: ['/phase-planes', '/bandit']
	},
	{
		path: '/timelines',
		name: 'Timelines',
		emoji: '📅',
		description: 'Browse dated events: elections, holidays and more.',
		group: 'World data',
		keywords: ['history', 'events', 'calendar', 'holidays'],
		related: ['/volt', '/institutions']
	},
	{
		path: '/volt',
		name: 'Volt',
		emoji: '🟣',
		description: 'Who holds or held office for Volt Europa.',
		group: 'World data',
		keywords: ['party', 'politicians', 'mep', 'europe', 'elected'],
		related: ['/institutions', '/timelines']
	},
	{
		path: '/company-trends',
		name: 'Company Trends',
		emoji: '📈',
		description: 'Watch 43 companies’ revenue and margin move since 2000.',
		group: 'World data',
		keywords: ['revenue', 'profit', 'finance', 'stocks', 'margins'],
		related: ['/timelines', '/institutions']
	},
	{
		path: '/institutions',
		name: 'Institutions',
		emoji: '🏛️',
		description: 'Who does what: EU, Portugal, AI, money, internet, health.',
		group: 'World data',
		keywords: ['government', 'organisations', 'who is who', 'eu'],
		related: ['/volt', '/timelines']
	},
	{
		path: '/government-finances',
		name: 'Government Finances',
		emoji: '💶',
		description: 'Where European governments’ money comes from and goes.',
		group: 'World data',
		keywords: ['budget', 'taxes', 'public spending', 'revenue', 'cofog', 'eurostat', 'deficit'],
		related: ['/institutions', '/company-trends']
	},
	{
		path: '/restaurant-cuisines',
		name: 'What Restaurants Serve',
		emoji: '🍽️',
		description: 'The cuisines restaurants serve in each country.',
		group: 'World data',
		keywords: ['food', 'openstreetmap', 'osm', 'fast food', 'dishes', 'eating out', 'world map'],
		related: ['/near-everything', '/timelines', '/government-finances']
	},
	{
		path: '/near-everything',
		name: 'Near Everything',
		emoji: '📍',
		description: 'The areas of a city within a walk of all you need.',
		group: 'World data',
		keywords: [
			'walkable',
			'walking distance',
			'where to live',
			'neighbourhood',
			'15 minute city',
			'openstreetmap',
			'osm',
			'amenities',
			'nearby'
		],
		related: ['/restaurant-cuisines', '/split']
	},
	{
		path: '/symbolic-regression',
		name: 'Symbolic Regression',
		emoji: '🧮',
		description: 'Find short equations that fit your CSV.',
		group: 'Science',
		keywords: ['curve fitting', 'formula', 'csv', 'equation discovery'],
		related: ['/model-comparison', '/deconvolution']
	},
	{
		path: '/model-comparison',
		name: 'Model Comparison',
		emoji: '🏆',
		description: 'Fit several models to your data and see which one wins.',
		group: 'Science',
		keywords: ['bayes factor', 'evidence', 'curve fitting', 'regression'],
		related: ['/symbolic-regression', '/test-results']
	},
	{
		path: '/deconvolution',
		name: 'Deconvolution',
		emoji: '🔍',
		description: 'Simulate noisy data and recover the signal and the noise.',
		group: 'Science',
		keywords: ['signal processing', 'denoise', 'noise', 'blur'],
		related: ['/symbolic-regression', '/model-comparison']
	},
	{
		path: '/information-pricing',
		name: 'Information Pricing',
		emoji: '💡',
		description: 'Price what knowing more is worth before you decide.',
		group: 'Science',
		keywords: ['value of information', 'decision theory', 'bayesian'],
		related: ['/bandit', '/test-results']
	},
	{
		path: '/fines-vs-inspections',
		name: 'Fines vs Inspections',
		emoji: '👮',
		description: 'Simulate and fit cheating under inspections and fines.',
		group: 'Science',
		keywords: ['cheating', 'enforcement', 'crime', 'economics', 'experiment'],
		related: ['/information-pricing', '/liars-game']
	},
	{
		path: '/phase-planes',
		name: 'Phase Planes',
		emoji: '🧭',
		description: 'Draw phase portraits of 2D differential equations.',
		group: 'Science',
		keywords: ['ode', 'dynamical systems', 'vector field', 'nullclines', 'stability'],
		related: ['/chaos-game', '/scientific-derivations']
	},
	{
		path: '/ancilla-mzi',
		name: 'Ancilla vs MZI',
		emoji: '💎',
		description: 'Test whether an ancilla beats a plain interferometer.',
		group: 'Science',
		keywords: ['quantum', 'interferometry', 'metrology', 'mach-zehnder', 'fisher information'],
		related: ['/scientific-derivations', '/atlast-sensitivity']
	},
	{
		path: '/atlast-sensitivity',
		name: 'AtLAST Sensitivity',
		emoji: '📡',
		description: 'Work out how long a telescope must stare to see a source.',
		group: 'Science',
		keywords: ['astronomy', 'radio telescope', 'submillimetre', 'integration time'],
		related: ['/ancilla-mzi', '/scientific-derivations']
	},
	{
		path: '/scientific-derivations',
		name: 'Scientific Derivations',
		emoji: '📜',
		description: 'Follow a paper’s derivation step by step.',
		group: 'Science',
		keywords: ['physics', 'papers', 'proofs', 'equations', 'arxiv'],
		related: ['/ancilla-mzi', '/phase-planes']
	}
];

/** Each tool by its path. */
export const routeByPath: ReadonlyMap<string, ToolRoute> = new Map(routes.map((r) => [r.path, r]));
