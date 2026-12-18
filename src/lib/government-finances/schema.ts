// Types and fixed lists for /government-finances. The method is in docs/government-finances.md.
//
// Source files (one per country, written by scripts/government-finances/fetch.ts) keep each
// publisher's native codes and units; src/lib/government-finances/build.ts maps them onto the
// page's categories and converts money to million EUR.

export type Method = 'ESA2010' | 'GFSM2014' | 'none';

/** Where a country's money series come from; decides which mapping build.ts applies. */
export type Plan =
	| 'eurostat' // gov_10a_main + gov_10a_exp (ESA 2010)
	| 'oecd' // UK: OECD SNA Table 12 (revenue) + Table 11 (COFOG)
	| 'imf' // IMF GFS_SOO + GFS_COFOG (GFSM 2014)
	| 'etab' // LI: national Finanzstatistik (eTab, ESA 2010) + OECD Global Revenue Statistics tax splits
	| 'weo' // ME: IMF WEO totals only
	| 'none'; // MC, VA

export interface CountryInfo {
	id: string; // ISO 3166-1 alpha-2, except UK (Eurostat's code) and XK (Kosovo)
	name: string;
	plan: Plan;
	/** Eurostat geo code (EL for Greece); null when Eurostat has nothing for the country. */
	eurostat: string | null;
	/** ISO 3166-1 alpha-3 as used by the IMF and OECD (KOS for Kosovo). */
	iso3: string;
	/** Currency the national-currency series are in. */
	currency: string;
}

const EU: [string, string, string, string][] = [
	['AT', 'Austria', 'AUT', 'EUR'],
	['BE', 'Belgium', 'BEL', 'EUR'],
	['BG', 'Bulgaria', 'BGR', 'EUR'],
	['HR', 'Croatia', 'HRV', 'EUR'],
	['CY', 'Cyprus', 'CYP', 'EUR'],
	['CZ', 'Czechia', 'CZE', 'CZK'],
	['DK', 'Denmark', 'DNK', 'DKK'],
	['EE', 'Estonia', 'EST', 'EUR'],
	['FI', 'Finland', 'FIN', 'EUR'],
	['FR', 'France', 'FRA', 'EUR'],
	['DE', 'Germany', 'DEU', 'EUR'],
	['GR', 'Greece', 'GRC', 'EUR'],
	['HU', 'Hungary', 'HUN', 'HUF'],
	['IE', 'Ireland', 'IRL', 'EUR'],
	['IT', 'Italy', 'ITA', 'EUR'],
	['LV', 'Latvia', 'LVA', 'EUR'],
	['LT', 'Lithuania', 'LTU', 'EUR'],
	['LU', 'Luxembourg', 'LUX', 'EUR'],
	['MT', 'Malta', 'MLT', 'EUR'],
	['NL', 'Netherlands', 'NLD', 'EUR'],
	['PL', 'Poland', 'POL', 'PLN'],
	['PT', 'Portugal', 'PRT', 'EUR'],
	['RO', 'Romania', 'ROU', 'RON'],
	['SK', 'Slovakia', 'SVK', 'EUR'],
	['SI', 'Slovenia', 'SVN', 'EUR'],
	['ES', 'Spain', 'ESP', 'EUR'],
	['SE', 'Sweden', 'SWE', 'SEK'],
	['NO', 'Norway', 'NOR', 'NOK'],
	['IS', 'Iceland', 'ISL', 'ISK'],
	['CH', 'Switzerland', 'CHE', 'CHF']
];

/** The 47 countries, in the order of the plan. */
export const COUNTRIES: CountryInfo[] = [
	...EU.map(([id, name, iso3, currency]) => ({
		id,
		name,
		plan: 'eurostat' as const,
		eurostat: id === 'GR' ? 'EL' : id,
		iso3,
		currency
	})),
	{ id: 'UK', name: 'United Kingdom', plan: 'oecd', eurostat: 'UK', iso3: 'GBR', currency: 'GBP' },
	{ id: 'TR', name: 'Türkiye', plan: 'imf', eurostat: 'TR', iso3: 'TUR', currency: 'TRY' },
	{ id: 'GE', name: 'Georgia', plan: 'imf', eurostat: 'GE', iso3: 'GEO', currency: 'GEL' },
	{ id: 'MD', name: 'Moldova', plan: 'imf', eurostat: 'MD', iso3: 'MDA', currency: 'MDL' },
	{ id: 'UA', name: 'Ukraine', plan: 'imf', eurostat: 'UA', iso3: 'UKR', currency: 'UAH' },
	{ id: 'AL', name: 'Albania', plan: 'imf', eurostat: 'AL', iso3: 'ALB', currency: 'ALL' },
	{ id: 'BY', name: 'Belarus', plan: 'imf', eurostat: null, iso3: 'BLR', currency: 'BYN' },
	{ id: 'XK', name: 'Kosovo', plan: 'imf', eurostat: 'XK', iso3: 'KOS', currency: 'EUR' },
	{ id: 'SM', name: 'San Marino', plan: 'imf', eurostat: 'SM', iso3: 'SMR', currency: 'EUR' },
	{ id: 'AD', name: 'Andorra', plan: 'imf', eurostat: 'AD', iso3: 'AND', currency: 'EUR' },
	{ id: 'RS', name: 'Serbia', plan: 'imf', eurostat: 'RS', iso3: 'SRB', currency: 'RSD' },
	{ id: 'MK', name: 'North Macedonia', plan: 'imf', eurostat: 'MK', iso3: 'MKD', currency: 'MKD' },
	{
		id: 'BA',
		name: 'Bosnia and Herzegovina',
		plan: 'imf',
		eurostat: 'BA',
		iso3: 'BIH',
		currency: 'BAM'
	},
	{ id: 'ME', name: 'Montenegro', plan: 'weo', eurostat: 'ME', iso3: 'MNE', currency: 'EUR' },
	{ id: 'LI', name: 'Liechtenstein', plan: 'etab', eurostat: 'LI', iso3: 'LIE', currency: 'CHF' },
	{ id: 'MC', name: 'Monaco', plan: 'none', eurostat: null, iso3: 'MCO', currency: 'EUR' },
	{ id: 'VA', name: 'Vatican City', plan: 'none', eurostat: null, iso3: 'VAT', currency: 'EUR' }
];

export const methodOf = (plan: Plan): Method =>
	plan === 'eurostat' || plan === 'oecd' || plan === 'etab'
		? 'ESA2010'
		: plan === 'none'
			? 'none'
			: 'GFSM2014';

/** The summary's seven revenue groups, each under one revenue type (REVENUE_TYPES). */
export const REVENUE_GROUPS = [
	{ id: 'incomeTax', label: 'Income tax on people', type: 'taxes' },
	{ id: 'corporateTax', label: 'Corporate tax', type: 'taxes' },
	{ id: 'vat', label: 'VAT', type: 'taxes' },
	{ id: 'otherTaxes', label: 'Other taxes', type: 'taxes' },
	{ id: 'socialContributions', label: 'Social contributions', type: 'contributions' },
	{ id: 'transfers', label: 'Grants and transfers received', type: 'other' },
	{ id: 'sales', label: 'Sales, fees and property income', type: 'other' }
] as const;
export type RevenueGroup = (typeof REVENUE_GROUPS)[number]['id'];

export const FUNCTIONS = [
	{ id: 'GF01', label: 'General public services' },
	{ id: 'GF02', label: 'Defence' },
	{ id: 'GF03', label: 'Public order and safety' },
	{ id: 'GF04', label: 'Economic affairs' },
	{ id: 'GF05', label: 'Environmental protection' },
	{ id: 'GF06', label: 'Housing and community amenities' },
	{ id: 'GF07', label: 'Health' },
	{ id: 'GF08', label: 'Recreation, culture and religion' },
	{ id: 'GF09', label: 'Education' },
	{ id: 'GF10', label: 'Social protection' }
] as const;
export type Cofog1 = (typeof FUNCTIONS)[number]['id'];

/** COFOG level 2, with Eurostat's labels. */
export const SUB_FUNCTIONS: { id: string; label: string }[] = [
	['GF0101', 'Executive and legislative organs, financial and fiscal affairs, external affairs'],
	['GF0102', 'Foreign economic aid'],
	['GF0103', 'General services'],
	['GF0104', 'Basic research'],
	['GF0105', 'R&D General public services'],
	['GF0106', 'General public services n.e.c.'],
	['GF0107', 'Public debt transactions'],
	['GF0108', 'Transfers of a general character between different levels of government'],
	['GF0201', 'Military defence'],
	['GF0202', 'Civil defence'],
	['GF0203', 'Foreign military aid'],
	['GF0204', 'R&D Defence'],
	['GF0205', 'Defence n.e.c.'],
	['GF0301', 'Police services'],
	['GF0302', 'Fire-protection services'],
	['GF0303', 'Law courts'],
	['GF0304', 'Prisons'],
	['GF0305', 'R&D Public order and safety'],
	['GF0306', 'Public order and safety n.e.c.'],
	['GF0401', 'General economic, commercial and labour affairs'],
	['GF0402', 'Agriculture, forestry, fishing and hunting'],
	['GF0403', 'Fuel and energy'],
	['GF0404', 'Mining, manufacturing and construction'],
	['GF0405', 'Transport'],
	['GF0406', 'Communication'],
	['GF0407', 'Other industries'],
	['GF0408', 'R&D Economic affairs'],
	['GF0409', 'Economic affairs n.e.c.'],
	['GF0501', 'Waste management'],
	['GF0502', 'Waste water management'],
	['GF0503', 'Pollution abatement'],
	['GF0504', 'Protection of biodiversity and landscape'],
	['GF0505', 'R&D Environmental protection'],
	['GF0506', 'Environmental protection n.e.c.'],
	['GF0601', 'Housing development'],
	['GF0602', 'Community development'],
	['GF0603', 'Water supply'],
	['GF0604', 'Street lighting'],
	['GF0605', 'R&D Housing and community amenities'],
	['GF0606', 'Housing and community amenities n.e.c.'],
	['GF0701', 'Medical products, appliances and equipment'],
	['GF0702', 'Outpatient services'],
	['GF0703', 'Hospital services'],
	['GF0704', 'Public health services'],
	['GF0705', 'R&D Health'],
	['GF0706', 'Health n.e.c.'],
	['GF0801', 'Recreational and sporting services'],
	['GF0802', 'Cultural services'],
	['GF0803', 'Broadcasting and publishing services'],
	['GF0804', 'Religious and other community services'],
	['GF0805', 'R&D Recreation, culture and religion'],
	['GF0806', 'Recreation, culture and religion n.e.c.'],
	['GF0901', 'Pre-primary and primary education'],
	['GF0902', 'Secondary education'],
	['GF0903', 'Post-secondary non-tertiary education'],
	['GF0904', 'Tertiary education'],
	['GF0905', 'Education not definable by level'],
	['GF0906', 'Subsidiary services to education'],
	['GF0907', 'R&D Education'],
	['GF0908', 'Education n.e.c.'],
	['GF1001', 'Sickness and disability'],
	['GF1002', 'Old age'],
	['GF1003', 'Survivors'],
	['GF1004', 'Family and children'],
	['GF1005', 'Unemployment'],
	['GF1006', 'Housing'],
	['GF1007', 'Social exclusion n.e.c.'],
	['GF1008', 'R&D Social protection'],
	['GF1009', 'Social protection n.e.c.']
].map(([id, label]) => ({ id, label }));

// ---- Source files -------------------------------------------------------------------------

export interface SourceSeries {
	/** Key in sources.json. */
	source: string;
	/** Native code: ESA, GFSM, COFOG or a denominator id. */
	code: string;
	/** MIO_EUR, MIO_NAC, PERSON, THS_HH, INDEX, NAC_PER_EUR. */
	unit: string;
	values: Record<string, number>;
	flags?: Record<string, string>;
}

export interface SourceFile {
	country: string;
	name: string;
	method: Method;
	retrieved: string;
	/** Currency of the MIO_NAC series. */
	currency: string;
	series: SourceSeries[];
	notes: string[];
}

export interface SourceInfo {
	publisher: string;
	dataset: string;
	title: string;
	doi?: string;
	page: string;
	/**
	 * Exact query fetch.ts sends for one country (src/lib/government-finances/queries.ts), with
	 * `{geo}` for the country's code at that publisher (Eurostat geo, else ISO alpha-3) and
	 * `{currency}` for its currency (ert_bil_eur_a). Eurostat datasets are sent for every
	 * country at once, with one geo= per country.
	 */
	api: string;
	/**
	 * For a PxWeb table: the exact JSON body fetch.ts POSTs to `api` (a GET of `api` gives the
	 * table's metadata).
	 */
	body?: string;
	/**
	 * A national source, for this country only: `api` has no placeholders. Sources typed in from
	 * a publication (manual.json) give the document as `api`.
	 */
	country?: string;
	licence: string;
	credit: string;
}

// ---- Output -------------------------------------------------------------------------------

/** Values by year (index = year − firstYear); null means no data that year. */
export type Series = (number | null)[];

export interface Country {
	id: string;
	name: string;
	method: Method;
	/** Every series is optional: one with no data in any year is left out. */
	money: {
		revenue?: Series;
		spending?: Series;
		balance?: Series;
		revenueGroups: Partial<Record<RevenueGroup, Series>>;
		functions: Partial<Record<Cofog1, Series>>;
	};
	denominators: {
		population?: Series;
		households?: Series;
		/** Years where households are population / average household size, not a count. */
		householdsEstimated: number[];
		gdp?: Series;
		priceLevel?: Series;
		/**
		 * Consumer prices in euro terms: the consumer price index divided by national currency per
		 * EUR, 100 in `pricesBase`. Today's euros (euros of pricesBase) = value × 100 / prices[y].
		 */
		prices?: Series;
		/** Year where prices = 100: the country's last year with prices, not always lastYear. */
		pricesBase?: number;
	};
	sources: Record<string, string[]>;
	flags: Record<string, Record<string, string>>;
	notes: string[];
}

export interface Summary {
	generated: string;
	firstYear: number;
	lastYear: number;
	revenueGroups: { id: RevenueGroup; label: string }[];
	functions: { id: Cofog1; label: string }[];
	subFunctions: { id: string; label: string }[];
	/** Notes on the method that apply to every country. */
	methodNotes: string[];
	countries: Country[];
}

export interface Detail {
	id: string;
	firstYear: number;
	/**
	 * The functions' own COFOG total as their source publishes it (gov_10a_exp TOTAL, OECD Table 11
	 * total, IMF TOTOUT), in years with functions; absent when there are none. It can differ from
	 * total spending.
	 */
	total?: Series;
	functions: Record<string, Series>;
	/**
	 * The revenue tree's two outer layers, million EUR (docs/government-finances.md, "Revenue
	 * layers"). Bases (REVENUE_BASES) sum to total revenue; each base's items (REVENUE_ITEMS) sum
	 * to it. A base with no published split has no items, and a series is absent when unpublished.
	 */
	revenue?: Partial<Record<RevenueBase | RevenueItem, Series>>;
	/**
	 * Spending by function × economic type, million EUR: `types[fn][type]`, with `fn` a COFOG
	 * level-1 id or 'total'. The types of a function sum to it. Absent where the source publishes
	 * no such split (IMF countries).
	 */
	types?: Partial<Record<Cofog1 | 'total', Partial<Record<EconType, Series>>>>;
	sources: string[];
	flags: Record<string, Record<string, string>>;
}

// The revenue layers below. `group` is the summary revenue group a type, base or item stands for
// when it is one group (or within one); taxIncome and taxGoods span several, so have none.

/** Revenue by base: the middle revenue layer, between the items and the three revenue types. */
export const REVENUE_BASES = [
	{ id: 'taxIncome', label: 'Taxes on income', type: 'taxes' },
	{ id: 'taxGoods', label: 'Taxes on goods and services', type: 'taxes' },
	{ id: 'taxProperty', label: 'Property and other taxes', type: 'taxes', group: 'otherTaxes' },
	{
		id: 'contribEmployers',
		label: 'Employers’ contributions',
		type: 'contributions',
		group: 'socialContributions'
	},
	{
		id: 'contribHouseholds',
		label: 'Households’ contributions',
		type: 'contributions',
		group: 'socialContributions'
	},
	{
		id: 'contribOther',
		label: 'Other contributions',
		type: 'contributions',
		group: 'socialContributions'
	},
	{ id: 'salesFees', label: 'Sales and fees', type: 'other', group: 'sales' },
	{ id: 'propertyIncome', label: 'Property income', type: 'other', group: 'sales' },
	{ id: 'grants', label: 'Grants and transfers', type: 'other', group: 'transfers' }
] as const;
export type RevenueBase = (typeof REVENUE_BASES)[number]['id'];

/** Revenue items: the outer revenue layer, each under one base. */
export const REVENUE_ITEMS = [
	{ id: 'incomePeople', label: 'Income tax on people', base: 'taxIncome', group: 'incomeTax' },
	{ id: 'incomeCorporate', label: 'Corporate tax', base: 'taxIncome', group: 'corporateTax' },
	{ id: 'incomeOther', label: 'Other income taxes', base: 'taxIncome', group: 'otherTaxes' },
	{ id: 'vat', label: 'VAT', base: 'taxGoods', group: 'vat' },
	{ id: 'excise', label: 'Excise and import duties', base: 'taxGoods', group: 'otherTaxes' },
	{
		id: 'goodsOther',
		label: 'Other taxes on goods and services',
		base: 'taxGoods',
		group: 'otherTaxes'
	},
	{
		id: 'property',
		label: 'Property, wealth and capital taxes',
		base: 'taxProperty',
		group: 'otherTaxes'
	},
	{ id: 'payroll', label: 'Payroll taxes', base: 'taxProperty', group: 'otherTaxes' },
	{ id: 'taxOther', label: 'Other taxes', base: 'taxProperty', group: 'otherTaxes' },
	{ id: 'fromEU', label: 'From the EU', base: 'grants', group: 'transfers' },
	{ id: 'grantsOther', label: 'Other grants and transfers', base: 'grants', group: 'transfers' }
] as const;
export type RevenueItem = (typeof REVENUE_ITEMS)[number]['id'];

/** The three revenue types, each the sum of its bases. */
export const REVENUE_TYPES = [
	{ id: 'taxes', label: 'Taxes' },
	{ id: 'contributions', label: 'Social contributions', group: 'socialContributions' },
	{ id: 'other', label: 'Other revenue' }
] as const;
export type RevenueType = (typeof REVENUE_TYPES)[number]['id'];

/** Spending by economic type (ESA 2010 transactions, grouped). */
export const ECON_TYPES = [
	{ id: 'benefits', label: 'Social benefits' },
	{ id: 'staff', label: 'Staff pay' },
	{ id: 'purchases', label: 'Purchases' },
	{ id: 'transfers', label: 'Transfers' },
	{ id: 'investment', label: 'Investment' },
	{ id: 'subsidies', label: 'Subsidies' },
	{ id: 'interest', label: 'Interest' }
] as const;
export type EconType = (typeof ECON_TYPES)[number]['id'];
