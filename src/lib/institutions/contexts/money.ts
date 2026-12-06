import type { Context } from '../types';

const TEU = 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:12016M/TXT';
const TFEU = 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:12016E/TXT';
const EU_BODIES =
	'https://european-union.europa.eu/institutions-law-budget/institutions-and-bodies/types-institutions-and-bodies_en';
const ESCB = 'https://www.ecb.europa.eu/ecb/orga/escb/html/index.en.html';
const SSM_REG = 'https://eur-lex.europa.eu/eli/reg/2013/1024/oj';
const SSM = 'https://www.bankingsupervision.europa.eu/about/thessm/html/index.en.html';
const SRM_REG = 'https://eur-lex.europa.eu/eli/reg/2014/806/oj';
const SRF = 'https://www.srb.europa.eu/en/single-resolution-fund';
const DGSD = 'https://eur-lex.europa.eu/eli/dir/2014/49/oj';
const ESM_TREATY = 'https://www.esm.europa.eu/legal-documents/esm-treaty';
const ESRB_REG = 'https://eur-lex.europa.eu/eli/reg/2010/1092/oj';
const EBA_REG = 'https://eur-lex.europa.eu/eli/reg/2010/1093/oj';
const EIOPA_REG = 'https://eur-lex.europa.eu/eli/reg/2010/1094/oj';
const ESMA_REG = 'https://eur-lex.europa.eu/eli/reg/2010/1095/oj';
const CRA_REG = 'https://eur-lex.europa.eu/eli/reg/2009/1060/oj';
const CRA_REGISTER = 'https://www.esma.europa.eu/credit-rating-agencies/cra-authorisation';
const AMLA_REG = 'https://eur-lex.europa.eu/eli/reg/2024/1620/oj';
const BIS_MEMBERS = 'https://www.bis.org/about/member_cb.htm';
const BCBS_MEMBERS = 'https://www.bis.org/bcbs/membership.htm';
const FSB_MEMBERS =
	'https://www.fsb.org/about/organisation-and-governance/members-of-the-financial-stability-board/';
const IOSCO_MEMBERS = 'https://www.iosco.org/annual_reports/2018/pdf/16_Members.pdf';
const ECAF = 'https://www.ecb.europa.eu/mopo/coll/risk/ecaf/html/index.en.html';
const APP = 'https://www.ecb.europa.eu/mopo/implement/app/html/index.en.html';
const CRP = 'https://www.parlamento.pt/Legislacao/Paginas/ConstituicaoRepublicaPortuguesa.aspx';
const ECON_GOV = 'https://eur-lex.europa.eu/eli/reg/2024/1263/oj';

export const money: Context = {
	id: 'money',
	title: 'Money and central banks',
	summary:
		'Who issues the euro and sets interest rates, who supervises and winds down banks, who lends to states in trouble, who rates government debt, and the global clubs that write the rules, from Frankfurt and Basel to Lisbon.',
	asOf: '2026-12-06',
	institutions: [
		// Global
		{
			id: 'imf',
			name: 'International Monetary Fund',
			acronym: 'IMF',
			kind: 'intergovernmental',
			level: 'global',
			founded: '1944',
			seat: 'Washington, D.C.',
			url: 'https://www.imf.org/en/Home',
			summary:
				'Bretton Woods institution for monetary cooperation, surveillance and balance-of-payments lending.',
			responsibilities: [
				'Article IV surveillance of every member, Portugal included',
				'Crisis lending with conditions (lent Portugal about €26bn in 2011)',
				'Special Drawing Rights'
			],
			obligations: ['Articles of Agreement', 'Quota-weighted voting (US veto on major decisions)'],
			accountableTo: ['Board of Governors (member states)'],
			overlaps: [
				{
					with: 'esm',
					note: 'Both lend to euro states in trouble; since 2012 the ESM leads in the euro area and the IMF joins where it can.'
				},
				{
					with: 'fsb',
					note: 'Both watch global financial stability; they run a joint Early Warning Exercise.'
				}
			],
			sources: ['https://www.imf.org/en/About', 'https://www.imf.org/en/Countries/PRT']
		},
		{
			id: 'bis',
			name: 'Bank for International Settlements',
			acronym: 'BIS',
			kind: 'intergovernmental',
			level: 'global',
			founded: '1930',
			seat: 'Basel',
			url: 'https://www.bis.org',
			summary:
				"The central banks' bank: owned by 63 central banks, it banks for them and hosts the Basel standard-setting committees.",
			responsibilities: [
				'Banking services for central banks (reserves, gold, settlement)',
				'Research and forum for central bank governors',
				'Hosts the Basel Committee, the FSB secretariat and other committees'
			],
			obligations: [
				'Statutes and 1930 Hague Convention',
				'Headquarters agreement with Switzerland'
			],
			accountableTo: ['General Meeting of member central banks'],
			overlaps: [
				{
					with: 'imf',
					note: 'The IMF lends to governments; the BIS deals only with central banks.'
				}
			],
			sources: ['https://www.bis.org/about/index.htm', BIS_MEMBERS]
		},
		{
			id: 'fsb',
			name: 'Financial Stability Board',
			acronym: 'FSB',
			kind: 'intergovernmental',
			level: 'global',
			founded: '2009',
			seat: 'Basel',
			url: 'https://www.fsb.org',
			summary:
				'G20 body that coordinates national authorities and the standard setters on global financial regulation.',
			responsibilities: [
				'Monitors vulnerabilities in the global financial system',
				'Coordinates the standard setters (Basel Committee, IOSCO, IAIS)',
				'Lists global systemically important banks with the Basel Committee',
				'Peer reviews of how members implement reforms'
			],
			obligations: [
				'Charter (no treaty: its standards bind no one by law)',
				'Reports to G20 leaders and finance ministers'
			],
			accountableTo: ['g20'],
			overlaps: [
				{
					with: 'bcbs',
					note: 'The FSB sets the agenda across sectors; the Basel Committee writes the bank rules.'
				}
			],
			sources: ['https://www.fsb.org/about/', FSB_MEMBERS]
		},
		{
			id: 'bcbs',
			name: 'Basel Committee on Banking Supervision',
			acronym: 'BCBS',
			kind: 'standards-body',
			level: 'global',
			founded: '1974',
			seat: 'Basel (BIS)',
			url: 'https://www.bis.org/bcbs/',
			summary:
				'Global standard setter for bank capital and liquidity: the Basel I, II and III frameworks.',
			responsibilities: [
				'Basel III capital, leverage and liquidity standards',
				'Core Principles for effective banking supervision',
				'Checks that members implement the standards consistently'
			],
			obligations: [
				'Charter: members commit to implement standards, which have no legal force',
				'Reports to its oversight body, the Group of Governors and Heads of Supervision'
			],
			accountableTo: ['Group of Governors and Heads of Supervision (GHOS)'],
			overlaps: [
				{
					with: 'eba',
					note: 'Basel writes the global standard; the EU turns it into the CRR and CRD and the EBA fills in the detail.'
				}
			],
			sources: ['https://www.bis.org/bcbs/charter.htm', BCBS_MEMBERS]
		},
		{
			id: 'iosco',
			name: 'International Organization of Securities Commissions',
			acronym: 'IOSCO',
			kind: 'standards-body',
			level: 'global',
			founded: '1983',
			seat: 'Madrid',
			url: 'https://www.iosco.org',
			summary:
				"The world's securities regulators, setting standards for markets and investor protection.",
			responsibilities: [
				'Objectives and Principles of Securities Regulation',
				'Code of conduct for credit rating agencies',
				'Multilateral MoU for cross-border enforcement'
			],
			obligations: ['By-laws; standards not legally binding'],
			accountableTo: ['Presidents Committee (member regulators)'],
			overlaps: [
				{
					with: 'esma',
					note: 'IOSCO sets global principles; ESMA writes binding EU rules for the same markets.'
				}
			],
			sources: ['https://www.iosco.org/about/?section=aboutIosco', IOSCO_MEMBERS]
		},
		{
			id: 'fatf',
			name: 'Financial Action Task Force',
			acronym: 'FATF',
			officialName: "Groupe d'action financière (GAFI)",
			kind: 'intergovernmental',
			level: 'global',
			founded: '1989',
			seat: 'Paris (OECD)',
			url: 'https://www.fatf-gafi.org',
			summary:
				'Sets the global standards against money laundering and terrorist financing, and lists countries that fall short.',
			responsibilities: [
				'The 40 FATF Recommendations',
				'Mutual evaluations of members, Portugal included',
				'Grey and black lists of high-risk jurisdictions'
			],
			obligations: ['Ministerial mandate; Recommendations not legally binding'],
			accountableTo: ['FATF Plenary (members)'],
			overlaps: [
				{
					with: 'amla',
					note: "FATF writes the global standard; the EU's AML rulebook and AMLA apply it in the EU."
				}
			],
			sources: [
				'https://www.fatf-gafi.org/en/the-fatf/who-we-are.html',
				'https://www.fatf-gafi.org/en/countries/detail/Portugal.html'
			]
		},
		{
			id: 'g20',
			name: 'Group of Twenty',
			acronym: 'G20',
			kind: 'intergovernmental',
			level: 'global',
			founded: '1999',
			seat: 'Rotating presidency (no secretariat)',
			url: 'https://www.imf.org/en/About/Factsheets/A-Guide-to-Committees-Groups-and-Clubs',
			summary:
				'Forum of 19 countries, the EU and the African Union; its finance track steers global financial reform.',
			responsibilities: [
				'Finance ministers and central bank governors meet several times a year',
				'Created the FSB in 2009 and receives its reports',
				'Leaders summit once a year'
			],
			obligations: ['None in law: an informal forum with no charter'],
			accountableTo: ['Member governments'],
			overlaps: [
				{
					with: 'imf',
					note: 'The G20 sets the political direction; the IMF has the members, money and staff.'
				}
			],
			sources: [
				'https://www.imf.org/en/About/Factsheets/A-Guide-to-Committees-Groups-and-Clubs',
				'https://www.fsb.org/history-of-the-fsb/'
			]
		},
		{
			id: 'federal-reserve',
			name: 'Federal Reserve System',
			acronym: 'Fed',
			kind: 'agency',
			level: 'national',
			founded: '1913',
			seat: 'Washington, D.C.',
			url: 'https://www.federalreserve.gov',
			summary:
				"The United States' central bank; its dollar swap lines keep dollars flowing to the ECB and other central banks in a crisis.",
			responsibilities: [
				'US monetary policy (maximum employment, stable prices)',
				'Supervises large US banks',
				'Standing dollar swap lines with the ECB and four other central banks'
			],
			obligations: ['Federal Reserve Act', 'Reports to Congress twice a year'],
			accountableTo: ['US Congress'],
			overlaps: [
				{
					with: 'ecb',
					note: 'Each sets policy only for its own currency; swap lines connect them when the euro area needs dollars.'
				}
			],
			sources: [
				'https://www.federalreserve.gov/aboutthefed.htm',
				'https://www.federalreserve.gov/monetarypolicy/central-bank-liquidity-swaps.htm'
			]
		},
		{
			id: 'sp-global-ratings',
			name: 'S&P Global Ratings',
			acronym: 'S&P',
			kind: 'company',
			level: 'private',
			founded: '1860 (as Poor’s)',
			seat: 'New York; EU entity S&P Global Ratings Europe Limited, Dublin',
			url: 'https://www.spglobal.com/ratings/en/',
			summary:
				'One of the three largest credit rating agencies; rates Portugal A+ since August 2025.',
			responsibilities: [
				'Sovereign, bank and corporate credit ratings',
				'Ratings used in the ECB collateral framework'
			],
			obligations: [
				'Registered and supervised by ESMA (CRA Regulation)',
				'Must publish a calendar for unsolicited sovereign rating actions'
			],
			accountableTo: ['esma', 'Shareholders of S&P Global'],
			overlaps: [
				{
					with: 'moodys',
					note: 'The three agencies rate the same issuers; the CRA Regulation tries to reduce reliance on them.'
				}
			],
			sources: [
				CRA_REGISTER,
				'https://portugal.gov.pt/gc25/comunicacao/comunicados/sp-eleva-rating-de-portugal-para-a'
			]
		},
		{
			id: 'moodys',
			name: "Moody's Ratings",
			acronym: "Moody's",
			kind: 'company',
			level: 'private',
			founded: '1909',
			seat: 'New York; EU entities in Frankfurt, Paris and elsewhere',
			url: 'https://ratings.moodys.com',
			summary:
				'One of the three largest credit rating agencies; raised Portugal to A2 in November 2026.',
			responsibilities: [
				'Sovereign, bank and corporate credit ratings',
				'Ratings used in the ECB collateral framework'
			],
			obligations: ['Registered and supervised by ESMA (CRA Regulation)'],
			accountableTo: ['esma', "Shareholders of Moody's Corporation"],
			overlaps: [
				{
					with: 'fitch-ratings',
					note: 'Same market, same issuers; ESMA supervises all three under one regulation.'
				}
			],
			sources: [
				CRA_REGISTER,
				'https://portugal.gov.pt/gc25/comunicacao/comunicados/moodys-sobe-rating-de-portugal-para-a2'
			]
		},
		{
			id: 'fitch-ratings',
			name: 'Fitch Ratings',
			acronym: 'Fitch',
			kind: 'company',
			level: 'private',
			founded: '1914',
			seat: 'New York and London; EU entity Fitch Ratings Ireland Limited, Dublin',
			url: 'https://www.fitchratings.com',
			summary:
				'One of the three largest credit rating agencies; raised Portugal to A+ in September 2026.',
			responsibilities: [
				'Sovereign, bank and corporate credit ratings',
				'Ratings used in the ECB collateral framework'
			],
			obligations: ['Registered and supervised by ESMA (CRA Regulation)'],
			accountableTo: ['esma', 'Shareholder Hearst'],
			overlaps: [
				{
					with: 'sp-global-ratings',
					note: 'Same market, same issuers; ESMA supervises all three under one regulation.'
				}
			],
			sources: [
				CRA_REGISTER,
				'https://portugal.gov.pt/gc25/comunicacao/comunicados/fitch-sobe-rating-de-portugal-de-a-para-a'
			]
		},

		// EU
		{
			id: 'european-union',
			name: 'European Union',
			acronym: 'EU',
			kind: 'supranational',
			level: 'european',
			founded: '1993',
			seat: 'Brussels',
			url: 'https://european-union.europa.eu',
			summary:
				'Union of 27 member states; 21 of them use the euro, and all share one banking rulebook.',
			responsibilities: [
				'Economic and monetary union (Title VIII TFEU)',
				'Single rulebook for banks, markets and insurers',
				'Banking union for the euro area (supervision and resolution)'
			],
			obligations: [
				'Acts only within competences conferred by the Treaties (TEU, TFEU)',
				'No bailing out of member states (Art. 125 TFEU)'
			],
			accountableTo: [
				'Member-state citizens via European Parliament',
				'Member states via Council and European Council'
			],
			overlaps: [
				{
					with: 'esm',
					note: 'The ESM sits outside EU law, set up by a treaty among euro states, because the EU Treaties bar bailouts.'
				}
			],
			sources: [TEU, TFEU]
		},
		{
			id: 'european-commission',
			name: 'European Commission',
			acronym: 'EC',
			kind: 'executive',
			level: 'european',
			founded: '1958',
			seat: 'Brussels',
			url: 'https://commission.europa.eu',
			summary:
				'EU executive: proposes the financial rulebook, runs the economic-governance surveillance and negotiates bailout terms.',
			responsibilities: [
				'Proposes banking, markets and AML law',
				'European Semester and fiscal rules surveillance',
				'Assesses ESM requests and negotiates their conditions',
				'Endorses SRB resolution schemes'
			],
			obligations: ['Treaties (Art. 17 TEU)', 'Collegiate responsibility to Parliament'],
			accountableTo: ['european-parliament', 'cjeu'],
			overlaps: [
				{
					with: 'eba',
					note: 'The EBA drafts technical standards; the Commission adopts them as law.'
				}
			],
			sources: [TEU, ECON_GOV]
		},
		{
			id: 'european-parliament',
			name: 'European Parliament',
			acronym: 'EP',
			kind: 'legislature',
			level: 'european',
			founded: '1952',
			seat: 'Strasbourg (plenary), Brussels, Luxembourg',
			url: 'https://www.europarl.europa.eu',
			summary:
				'Directly elected co-legislator; holds the ECB, the supervisors and the SRB to account in hearings.',
			responsibilities: [
				'Co-legislates the financial rulebook with the Council',
				'Monetary Dialogue with the ECB President four times a year',
				'Approves the chairs of the SSM Supervisory Board and the SRB'
			],
			obligations: ['Treaties (Art. 14 TEU)'],
			accountableTo: ['EU citizens (elections every five years)'],
			overlaps: [
				{
					with: 'council-of-the-eu',
					note: 'Co-legislators: both must agree on every banking or markets law.'
				}
			],
			sources: [TEU, 'https://www.europarl.europa.eu/committees/en/econ/home/highlights']
		},
		{
			id: 'council-of-the-eu',
			name: 'Council of the European Union',
			acronym: 'Council',
			kind: 'legislature',
			level: 'european',
			founded: '1958',
			seat: 'Brussels (Luxembourg in April, June, October)',
			url: 'https://www.consilium.europa.eu/en/council-eu/',
			summary:
				'National ministers; as Ecofin, the finance ministers co-legislate the financial rules and enforce the fiscal rules.',
			responsibilities: [
				'Adopts financial laws with Parliament',
				'Decides excessive deficit procedure steps',
				'Appoints the SRB Chair and the SSM Supervisory Board Chair, after Parliament approves'
			],
			obligations: ['Treaties (Art. 16 TEU, Art. 126 TFEU)'],
			accountableTo: ['National parliaments (via each minister)', 'cjeu (legality of its acts)'],
			overlaps: [
				{
					with: 'eurogroup',
					note: 'The Eurogroup prepares euro matters informally; only Ecofin (with euro-area votes) can adopt them.'
				}
			],
			sources: [TEU, TFEU]
		},
		{
			id: 'eurogroup',
			name: 'Eurogroup',
			kind: 'intergovernmental',
			level: 'european',
			founded: '1998',
			seat: 'Luxembourg and Brussels',
			url: 'https://www.consilium.europa.eu/en/eurogroup/',
			summary:
				'Informal meeting of the euro-area finance ministers that coordinates euro policy and prepares bailout decisions.',
			responsibilities: [
				'Coordinates fiscal policy among the 21 euro states',
				'Prepares Ecofin decisions and euro summits',
				'Its ministers also sit as the ESM Board of Governors'
			],
			obligations: [
				'Protocol 14 to the Treaties (meets informally)',
				'Elects a President for two and a half years'
			],
			accountableTo: ['National parliaments (via each minister)'],
			overlaps: [
				{
					with: 'council-of-the-eu',
					note: 'Same ministers as Ecofin minus the non-euro ones; the Eurogroup cannot adopt legal acts.'
				}
			],
			sources: ['https://www.consilium.europa.eu/en/eurogroup/', TFEU]
		},
		{
			id: 'ecb',
			name: 'European Central Bank',
			acronym: 'ECB',
			kind: 'supranational',
			level: 'european',
			founded: '1998',
			seat: 'Frankfurt',
			url: 'https://www.ecb.europa.eu',
			summary:
				'Central bank for the euro area, setting monetary policy and supervising large banks.',
			responsibilities: [
				'Price stability (2% medium-term target)',
				'Sets euro-area interest rates (Governing Council)',
				'Single Supervisory Mechanism for significant banks',
				'Collateral rules for lending to banks, using rating agencies’ grades'
			],
			obligations: [
				'Independence (Art. 130 TFEU)',
				'No monetary financing of governments (Art. 123 TFEU)',
				'Reports annually to Parliament'
			],
			accountableTo: ['european-parliament (accountability hearings)', 'cjeu'],
			overlaps: [
				{
					with: 'esrb',
					note: 'The ECB hosts and chairs the ESRB, and has its own macroprudential powers over euro-area banks.'
				}
			],
			sources: ['https://www.ecb.europa.eu/ecb/orga/html/index.en.html', TFEU]
		},
		{
			id: 'eurosystem',
			name: 'Eurosystem',
			kind: 'supranational',
			level: 'european',
			founded: '1999',
			seat: 'Frankfurt and the 21 national central banks',
			url: ESCB,
			summary:
				'The ECB plus the central banks of the 21 euro countries, which together run monetary policy and issue euro banknotes.',
			responsibilities: [
				'Implements monetary policy decided by the ECB Governing Council',
				'Bought government bonds under the PSPP and PEPP',
				'Issues banknotes and runs TARGET payments'
			],
			obligations: ['Statute of the ESCB and of the ECB (Protocol 4)', 'No monetary financing'],
			accountableTo: ['ECB Governing Council'],
			overlaps: [
				{
					with: 'ecb',
					note: 'The ECB decides; the national central banks carry most of it out.'
				}
			],
			sources: [ESCB, APP]
		},
		{
			id: 'ssm',
			name: 'Single Supervisory Mechanism',
			acronym: 'SSM',
			officialName: 'ECB Banking Supervision',
			kind: 'agency',
			level: 'european',
			founded: '2014',
			seat: 'Frankfurt',
			url: SSM,
			summary:
				'The ECB and national supervisors together supervising euro-area banks; the ECB directly supervises the significant ones.',
			responsibilities: [
				'Direct supervision of significant banks (about 110), CGD among them',
				'Licences and qualifying holdings for all euro-area banks',
				'Decides whether a bank is failing or likely to fail'
			],
			obligations: [
				'SSM Regulation (EU) 1024/2013',
				'Separate from monetary policy inside the ECB',
				'Reports to Parliament and the Eurogroup'
			],
			accountableTo: ['european-parliament', 'eurogroup', 'cjeu'],
			overlaps: [
				{
					with: 'banco-de-portugal',
					note: 'The ECB supervises significant Portuguese banks with Banco de Portugal staff; Banco de Portugal supervises the rest.'
				}
			],
			sources: [SSM, SSM_REG]
		},
		{
			id: 'srb',
			name: 'Single Resolution Board',
			acronym: 'SRB',
			kind: 'agency',
			level: 'european',
			founded: '2015',
			seat: 'Brussels',
			url: 'https://www.srb.europa.eu',
			summary:
				'Banking-union authority that plans and carries out the orderly failure of significant banks.',
			responsibilities: [
				'Resolution plans for significant and cross-border banks',
				'Adopts resolution schemes when the ECB says a bank is failing',
				'Manages the Single Resolution Fund'
			],
			obligations: [
				'SRM Regulation (EU) 806/2014',
				'Its schemes enter into force only if the Commission and Council do not object'
			],
			accountableTo: ['european-parliament', 'council-of-the-eu', 'european-commission'],
			overlaps: [
				{
					with: 'banco-de-portugal',
					note: 'The SRB decides for significant banks; Banco de Portugal executes and decides for the rest.'
				}
			],
			sources: ['https://www.srb.europa.eu/en/mission', SRM_REG]
		},
		{
			id: 'srf',
			name: 'Single Resolution Fund',
			acronym: 'SRF',
			kind: 'programme',
			level: 'european',
			founded: '2016',
			seat: 'Brussels (SRB)',
			url: SRF,
			summary:
				'Fund paid for by banks in the banking union, used to finance resolutions instead of taxpayers.',
			responsibilities: [
				'Finances resolution once shareholders and creditors have absorbed losses',
				'Built up to its target of 1% of covered deposits by 2023'
			],
			obligations: [
				'SRM Regulation and Intergovernmental Agreement on transfer of contributions',
				'Use limited to 5% of total liabilities, after an 8% bail-in'
			],
			accountableTo: ['srb'],
			overlaps: [
				{
					with: 'fundo-de-resolucao',
					note: 'Portuguese banks pay into the SRF through the national Fundo de Resolução, which still covers pre-2016 cases.'
				}
			],
			sources: [SRF, SRM_REG]
		},
		{
			id: 'esm',
			name: 'European Stability Mechanism',
			acronym: 'ESM',
			kind: 'intergovernmental',
			level: 'european',
			founded: '2012',
			seat: 'Luxembourg',
			url: 'https://www.esm.europa.eu',
			summary:
				"The euro area's crisis lender, set up by treaty among the euro states; it also manages the older EFSF, which lent to Portugal.",
			responsibilities: [
				'Loans to euro states that lose market access, with conditions',
				'Manages the EFSF loans to Portugal (2011-14 programme)',
				'Precautionary credit lines and bank recapitalisation'
			],
			obligations: [
				'ESM Treaty (outside EU law)',
				'Lends only with strict conditionality set in a memorandum of understanding'
			],
			accountableTo: ['Board of Governors (euro-area finance ministers)'],
			overlaps: [
				{
					with: 'imf',
					note: 'Both lent to Portugal in 2011 (then through the EFSF and EFSM); the ESM now leads in the euro area.'
				}
			],
			sources: ['https://www.esm.europa.eu/about-us', ESM_TREATY]
		},
		{
			id: 'eba',
			name: 'European Banking Authority',
			acronym: 'EBA',
			kind: 'agency',
			level: 'european',
			founded: '2011',
			seat: 'Paris',
			url: 'https://www.eba.europa.eu',
			summary:
				'EU agency that writes the single rulebook for banks in detail and runs the EU-wide stress tests.',
			responsibilities: [
				'Technical standards and guidelines under the CRR and CRD',
				'EU-wide bank stress tests',
				'Peer reviews of national supervisors'
			],
			obligations: [
				'EBA Regulation (EU) 1093/2010',
				'Decisions can be appealed to the Joint Board of Appeal, then the General Court'
			],
			accountableTo: ['european-parliament', 'council-of-the-eu'],
			overlaps: [
				{
					with: 'ssm',
					note: 'The EBA writes rules for all 27; the SSM supervises in the euro area under them.'
				}
			],
			sources: ['https://www.eba.europa.eu/about-us', EBA_REG]
		},
		{
			id: 'esma',
			name: 'European Securities and Markets Authority',
			acronym: 'ESMA',
			kind: 'agency',
			level: 'european',
			founded: '2011',
			seat: 'Paris',
			url: 'https://www.esma.europa.eu',
			summary:
				'EU markets authority; it directly registers and supervises the credit rating agencies.',
			responsibilities: [
				'Registers, supervises and fines credit rating agencies',
				'Rules and guidelines for markets, funds and investment firms',
				'Convergence among national regulators such as the CMVM'
			],
			obligations: ['ESMA Regulation (EU) 1095/2010', 'CRA Regulation (EC) 1060/2009'],
			accountableTo: ['european-parliament', 'council-of-the-eu'],
			overlaps: [
				{
					with: 'cmvm',
					note: 'The CMVM supervises the Portuguese market day to day; ESMA sets common rules and supervises rating agencies itself.'
				}
			],
			sources: ['https://www.esma.europa.eu/about-esma', ESMA_REG, CRA_REG]
		},
		{
			id: 'eiopa',
			name: 'European Insurance and Occupational Pensions Authority',
			acronym: 'EIOPA',
			kind: 'agency',
			level: 'european',
			founded: '2011',
			seat: 'Frankfurt',
			url: 'https://www.eiopa.europa.eu',
			summary: 'EU authority for insurers and pension funds (Solvency II).',
			responsibilities: [
				'Solvency II standards and guidelines',
				'Insurance stress tests',
				'Consumer protection in insurance and pensions'
			],
			obligations: ['EIOPA Regulation (EU) 1094/2010'],
			accountableTo: ['european-parliament', 'council-of-the-eu'],
			overlaps: [
				{
					with: 'asf',
					note: 'ASF supervises Portuguese insurers; EIOPA harmonises how all national supervisors do it.'
				}
			],
			sources: ['https://www.eiopa.europa.eu/about_en', EIOPA_REG]
		},
		{
			id: 'esrb',
			name: 'European Systemic Risk Board',
			acronym: 'ESRB',
			kind: 'agency',
			level: 'european',
			founded: '2010',
			seat: 'Frankfurt (ECB)',
			url: 'https://www.esrb.europa.eu',
			summary:
				'Watches risks to the EU financial system as a whole and issues warnings and recommendations.',
			responsibilities: [
				'Macroprudential oversight of the whole EU financial system',
				'Warnings and comply-or-explain recommendations',
				'Chaired by the ECB President; secretariat at the ECB'
			],
			obligations: ['ESRB Regulation (EU) 1092/2010', 'No binding powers'],
			accountableTo: ['european-parliament', 'council-of-the-eu'],
			overlaps: [
				{
					with: 'banco-de-portugal',
					note: 'Banco de Portugal is the national macroprudential authority and acts on ESRB recommendations.'
				}
			],
			sources: ['https://www.esrb.europa.eu/about/html/index.en.html', ESRB_REG]
		},
		{
			id: 'amla',
			name: 'Anti-Money Laundering Authority',
			acronym: 'AMLA',
			kind: 'agency',
			level: 'european',
			founded: '2024',
			seat: 'Frankfurt',
			url: 'https://www.amla.europa.eu',
			summary:
				'New EU authority against money laundering; it coordinates national supervisors and will directly supervise up to 40 high-risk groups from 2028.',
			responsibilities: [
				'Oversees and coordinates national AML supervisors',
				'Direct supervision of up to 40 cross-border entities from 2028',
				'Supports the financial intelligence units'
			],
			obligations: ['AMLA Regulation (EU) 2024/1620', 'Took over AML mandates from the EBA'],
			accountableTo: ['european-parliament', 'council-of-the-eu'],
			overlaps: [
				{
					with: 'banco-de-portugal',
					note: 'Banco de Portugal supervises banks for AML; AMLA oversees how it does so and may take over the largest groups.'
				}
			],
			sources: [
				'https://www.amla.europa.eu/about-amla_en',
				AMLA_REG,
				'https://www.amla.europa.eu/amla-takes-next-step-toward-2027-selection-entities-direct-supervision_en'
			]
		},
		{
			id: 'cjeu',
			name: 'Court of Justice of the European Union',
			acronym: 'CJEU',
			kind: 'court',
			level: 'european',
			founded: '1952',
			seat: 'Luxembourg',
			url: 'https://curia.europa.eu',
			summary:
				'EU court; it ruled on the legality of the ECB bond-buying programmes (Gauweiler, Weiss).',
			responsibilities: [
				'Final say on EU law, including the ECB mandate',
				'Hears appeals from the General Court',
				'Answers national courts’ preliminary questions'
			],
			obligations: ['Treaties (Art. 19 TEU)'],
			accountableTo: ['Treaties (no political oversight)'],
			overlaps: [],
			sources: [TEU, 'https://curia.europa.eu/jcms/jcms/Jo2_6999/en/']
		},
		{
			id: 'general-court',
			name: 'General Court',
			kind: 'court',
			level: 'european',
			founded: '1988',
			seat: 'Luxembourg',
			url: 'https://curia.europa.eu/jcms/jcms/Jo2_7033/en/',
			summary:
				'First-instance EU court where banks and rating agencies challenge decisions of the ECB, SRB, ESMA and EBA.',
			responsibilities: [
				'Actions against ECB supervisory decisions',
				'Actions against SRB resolution decisions and contributions',
				'Actions against ESMA fines and ESA decisions'
			],
			obligations: [
				'Treaties (Art. 256 TFEU)',
				'Its rulings can be appealed to the Court of Justice'
			],
			accountableTo: ['cjeu (appeals)'],
			overlaps: [],
			sources: ['https://curia.europa.eu/jcms/jcms/Jo2_7033/en/', TFEU]
		},

		// Portugal
		{
			id: 'banco-de-portugal',
			name: 'Bank of Portugal',
			officialName: 'Banco de Portugal',
			acronym: 'BdP',
			kind: 'agency',
			level: 'national',
			founded: '1846',
			seat: 'Lisbon',
			url: 'https://www.bportugal.pt/',
			summary:
				"Portugal's central bank in the Eurosystem; supervisor of less significant banks, resolution and macroprudential authority.",
			responsibilities: [
				'Carries out ECB monetary policy in Portugal',
				'Supervises less significant banks; works in the SSM for the rest',
				'National resolution authority; manages the Fundo de Resolução',
				'Bank conduct and AML supervision'
			],
			obligations: [
				'EU Treaties and ECB Statute',
				'Organic Law of Banco de Portugal (Lei 5/98)',
				'Independence from Government'
			],
			accountableTo: ['ecb (Eurosystem)', 'assembleia-da-republica (hearings)'],
			overlaps: [
				{
					with: 'cmvm',
					note: 'Three financial supervisors (BdP, CMVM, ASF), coordinated in the CNSF.'
				}
			],
			sources: ['https://www.bportugal.pt/', ESCB]
		},
		{
			id: 'cmvm',
			name: 'Securities Market Commission',
			officialName: 'Comissão do Mercado de Valores Mobiliários',
			acronym: 'CMVM',
			kind: 'agency',
			level: 'national',
			founded: '1991',
			seat: 'Lisbon',
			url: 'https://www.cmvm.pt/',
			summary: 'Capital-markets regulator: issuers, funds, investment firms and Euronext Lisbon.',
			responsibilities: [
				'Supervises listed companies, funds and investment firms',
				'Supervises the regulated market run by Euronext Lisbon',
				'Investor protection and complaints'
			],
			obligations: ['Securities Code', 'Framework law for regulators (Lei 67/2013)', 'ESMA rules'],
			accountableTo: ['ministry-finance', 'assembleia-da-republica'],
			overlaps: [
				{
					with: 'banco-de-portugal',
					note: 'Banks selling investment products answer to both: BdP for the bank, CMVM for the product.'
				}
			],
			sources: [
				'https://www.cmvm.pt/',
				'https://diariodarepublica.pt/dr/detalhe/lei/67-2013-499239'
			]
		},
		{
			id: 'asf',
			name: 'Insurance and Pension Funds Supervisory Authority',
			officialName: 'Autoridade de Supervisão de Seguros e Fundos de Pensões',
			acronym: 'ASF',
			kind: 'agency',
			level: 'national',
			founded: '1982',
			seat: 'Lisbon',
			url: 'https://www.asf.com.pt/',
			summary: 'Supervises insurers, pension funds and insurance intermediaries.',
			responsibilities: [
				'Prudential and conduct supervision of insurers (Solvency II)',
				'Pension funds supervision',
				'Policyholder complaints'
			],
			obligations: ['Framework law for regulators (Lei 67/2013)', 'EIOPA rules'],
			accountableTo: ['ministry-finance', 'assembleia-da-republica'],
			overlaps: [
				{
					with: 'cmvm',
					note: 'Unit-linked insurance sits between insurance (ASF) and investment products (CMVM).'
				}
			],
			sources: [
				'https://www.asf.com.pt/',
				'https://diariodarepublica.pt/dr/detalhe/lei/67-2013-499239'
			]
		},
		{
			id: 'cnsf',
			name: 'National Council of Financial Supervisors',
			officialName: 'Conselho Nacional de Supervisores Financeiros',
			acronym: 'CNSF',
			kind: 'agency',
			level: 'national',
			founded: '2000',
			seat: 'Lisbon',
			url: 'https://www.cnsf.pt',
			summary:
				'Coordination forum of the three financial supervisors, chaired by the Governor of Banco de Portugal.',
			responsibilities: [
				'Coordinates BdP, CMVM and ASF',
				'Exchanges information on financial conglomerates',
				'Consulted on financial legislation'
			],
			obligations: ['Decreto-Lei 228/2000'],
			accountableTo: ['Its three member supervisors'],
			overlaps: [],
			sources: ['https://www.cnsf.pt']
		},
		{
			id: 'ministry-finance',
			name: 'Ministry of Finance',
			officialName: 'Ministério das Finanças',
			acronym: 'MF',
			kind: 'executive',
			level: 'national',
			founded: '1788',
			seat: 'Lisbon',
			url: 'https://www.portugal.gov.pt/pt/gc25/area-de-governo/financas',
			summary:
				'Ministry of State and Finance: budget, public debt, the state banks, and Portugal’s seat in the Eurogroup, Ecofin and ESM.',
			responsibilities: [
				'Prepares the State Budget and the borrowing it needs',
				'Oversees the IGCP (debt agency)',
				'Sole shareholder of Caixa Geral de Depósitos',
				'Represents Portugal in the Eurogroup and ESM'
			],
			obligations: ['Budget framework law (LEO)', 'EU fiscal rules (Regulation 2024/1263)'],
			accountableTo: ['assembleia-da-republica'],
			overlaps: [],
			sources: ['https://www.portugal.gov.pt/pt/gc25/area-de-governo/financas', ECON_GOV]
		},
		{
			id: 'assembleia-da-republica',
			name: 'Assembly of the Republic',
			officialName: 'Assembleia da República',
			acronym: 'AR',
			kind: 'legislature',
			level: 'national',
			founded: '1976',
			seat: 'Lisbon (São Bento Palace)',
			url: 'https://www.parlamento.pt/',
			summary:
				'Portuguese parliament: approves the State Budget, authorises public borrowing and hears the regulators.',
			responsibilities: [
				'Approves the State Budget',
				'Authorises the Government to borrow (Art. 161 Constitution)',
				'Hearings of the Governor of Banco de Portugal and regulators'
			],
			obligations: ['Constitution of the Portuguese Republic'],
			accountableTo: ['Voters'],
			overlaps: [],
			sources: ['https://www.parlamento.pt/', CRP]
		},
		{
			id: 'igcp',
			name: 'Treasury and Public Debt Management Agency',
			officialName: 'Agência de Gestão da Tesouraria e da Dívida Pública – IGCP, E.P.E.',
			acronym: 'IGCP',
			kind: 'agency',
			level: 'national',
			founded: '1996',
			seat: 'Lisbon',
			url: 'https://www.igcp.pt/en',
			summary:
				"Portugal's debt office: issues the bonds, bills and savings certificates that finance the State.",
			responsibilities: [
				'Issues Treasury bonds (OT) and bills (BT)',
				'Savings and Treasury certificates for households',
				'Manages the State treasury'
			],
			obligations: ['Decreto-Lei 200/2012', 'Under the oversight of the Minister of Finance'],
			accountableTo: ['ministry-finance'],
			overlaps: [],
			sources: ['https://www.igcp.pt/en/igcp']
		},
		{
			id: 'cfp',
			name: 'Portuguese Public Finance Council',
			officialName: 'Conselho das Finanças Públicas',
			acronym: 'CFP',
			kind: 'agency',
			level: 'national',
			founded: '2012',
			seat: 'Lisbon',
			url: 'https://www.cfp.pt/en',
			summary:
				'Independent fiscal council that checks the budget forecasts and compliance with the fiscal rules.',
			responsibilities: [
				'Assesses the macroeconomic forecasts behind the budget',
				'Monitors compliance with national and EU fiscal rules',
				'Reports on the sustainability of public finances'
			],
			obligations: [
				'Lei 54/2011 and its statutes',
				'Independent: takes no instructions from Government or Parliament'
			],
			accountableTo: ['assembleia-da-republica (hearings, reports)'],
			overlaps: [
				{
					with: 'european-commission',
					note: 'Both judge whether Portugal meets the fiscal rules; the Commission’s view is the one with legal effect.'
				}
			],
			sources: [
				'https://www.cfp.pt/en/cfp/about-cfp',
				'https://www.cfp.pt/uploads/canais_ficheiros/statutes-2014[1].pdf'
			]
		},
		{
			id: 'fundo-de-resolucao',
			name: 'Resolution Fund',
			officialName: 'Fundo de Resolução',
			kind: 'programme',
			level: 'national',
			founded: '2012',
			seat: 'Lisbon (Banco de Portugal)',
			url: 'https://www.fundoderesolucao.pt',
			summary:
				'National resolution fund paid for by banks; it financed the 2014 resolution of BES (Novo Banco) and passes contributions to the SRF.',
			responsibilities: [
				'Finances resolution measures applied by Banco de Portugal',
				'Collects and transfers bank contributions to the Single Resolution Fund',
				'Carries the obligations from the BES and Banif resolutions'
			],
			obligations: ['Legal framework of credit institutions (RGICSF)', 'Run by Banco de Portugal'],
			accountableTo: ['banco-de-portugal'],
			overlaps: [
				{
					with: 'srf',
					note: 'The SRF funds resolutions since 2016; the national fund keeps earlier cases.'
				}
			],
			sources: ['https://www.fundoderesolucao.pt', 'https://eur-lex.europa.eu/eli/dir/2014/59/oj']
		},
		{
			id: 'fgd',
			name: 'Deposit Guarantee Fund',
			officialName: 'Fundo de Garantia de Depósitos',
			acronym: 'FGD',
			kind: 'programme',
			level: 'national',
			founded: '1994',
			seat: 'Lisbon',
			url: 'https://www.fgd.pt',
			summary:
				'Repays depositors up to €100,000 per person per bank if a bank fails; paid for by the banks.',
			responsibilities: [
				'Repays covered deposits within 7 working days',
				'Collects contributions from banks',
				'Can fund a resolution to protect covered deposits'
			],
			obligations: ['Deposit Guarantee Schemes Directive 2014/49/EU', 'RGICSF'],
			accountableTo: ['banco-de-portugal'],
			overlaps: [
				{
					with: 'fundo-de-resolucao',
					note: 'Both funded by banks and run from Banco de Portugal: one repays depositors, the other finances resolution.'
				}
			],
			sources: ['https://www.fgd.pt', DGSD]
		},
		{
			id: 'cgd',
			name: 'Caixa Geral de Depósitos',
			acronym: 'CGD',
			kind: 'company',
			level: 'national',
			founded: '1876',
			seat: 'Lisbon',
			url: 'https://www.cgd.pt',
			summary:
				"Portugal's largest bank and the only state-owned one; supervised directly by the ECB.",
			responsibilities: [
				'Retail and corporate banking',
				'Pays into the resolution and deposit funds'
			],
			obligations: [
				'Prudential rules (CRR and CRD)',
				'State shareholder with commercial management'
			],
			accountableTo: ['ministry-finance (sole shareholder)', 'ssm'],
			overlaps: [],
			sources: [
				'https://www.cgd.pt',
				'https://www.bankingsupervision.europa.eu/framework/supervised-banks/html/index.en.html'
			]
		},
		{
			id: 'euronext-lisbon',
			name: 'Euronext Lisbon',
			officialName: 'Euronext Lisbon – Sociedade Gestora de Mercados Regulamentados',
			kind: 'company',
			level: 'national',
			founded: '1769 (Euronext since 2002)',
			seat: 'Lisbon',
			url: 'https://www.euronext.com/en/markets/lisbon',
			summary: "Portugal's stock exchange, part of the pan-European Euronext group.",
			responsibilities: [
				'Runs the regulated market where shares and Treasury bonds list',
				'PSI index'
			],
			obligations: ['MiFID II and the Securities Code', 'Supervised by the CMVM'],
			accountableTo: ['cmvm', 'Euronext N.V.'],
			overlaps: [],
			sources: ['https://www.euronext.com/en/markets/lisbon']
		}
	],
	relations: [
		// Global clubs
		{
			from: 'bcbs',
			to: 'bis',
			kind: 'part-of',
			label: 'hosted by',
			detail: 'The Basel Committee secretariat sits at the BIS.',
			sources: ['https://www.bis.org/bcbs/charter.htm']
		},
		{
			from: 'fsb',
			to: 'bis',
			kind: 'partners',
			label: 'hosted by',
			detail: 'The FSB is a Swiss association whose secretariat the BIS hosts.',
			sources: ['https://www.fsb.org/about/']
		},
		{
			from: 'g20',
			to: 'fsb',
			kind: 'oversees',
			label: 'set up and receives reports from',
			sources: ['https://www.fsb.org/history-of-the-fsb/']
		},
		{
			from: 'european-union',
			to: 'g20',
			kind: 'member-of',
			label: 'member',
			sources: ['https://www.imf.org/en/About/Factsheets/A-Guide-to-Committees-Groups-and-Clubs']
		},
		{
			from: 'imf',
			to: 'g20',
			kind: 'partners',
			label: 'advises and reports to',
			sources: ['https://www.imf.org/en/About/Factsheets/A-Guide-to-Committees-Groups-and-Clubs']
		},
		{
			from: 'bcbs',
			to: 'fsb',
			kind: 'member-of',
			label: 'standard-setter member',
			sources: [FSB_MEMBERS]
		},
		{
			from: 'iosco',
			to: 'fsb',
			kind: 'member-of',
			label: 'standard-setter member',
			sources: [FSB_MEMBERS]
		},
		{
			from: 'imf',
			to: 'fsb',
			kind: 'member-of',
			label: 'international member',
			sources: [FSB_MEMBERS]
		},
		{
			from: 'ecb',
			to: 'fsb',
			kind: 'member-of',
			label: 'member',
			sources: [FSB_MEMBERS]
		},
		{
			from: 'european-commission',
			to: 'fsb',
			kind: 'member-of',
			label: 'member',
			sources: [FSB_MEMBERS]
		},
		{
			from: 'federal-reserve',
			to: 'fsb',
			kind: 'member-of',
			label: 'member',
			sources: [FSB_MEMBERS]
		},
		{
			from: 'ecb',
			to: 'bis',
			kind: 'member-of',
			label: 'shareholder',
			sources: [BIS_MEMBERS]
		},
		{
			from: 'banco-de-portugal',
			to: 'bis',
			kind: 'member-of',
			label: 'shareholder',
			sources: [BIS_MEMBERS]
		},
		{
			from: 'federal-reserve',
			to: 'bis',
			kind: 'member-of',
			label: 'shareholder',
			sources: [BIS_MEMBERS]
		},
		{
			from: 'ecb',
			to: 'bcbs',
			kind: 'member-of',
			label: 'member',
			sources: [BCBS_MEMBERS]
		},
		{
			from: 'ssm',
			to: 'bcbs',
			kind: 'member-of',
			label: 'member (as ECB Banking Supervision)',
			sources: [BCBS_MEMBERS]
		},
		{
			from: 'federal-reserve',
			to: 'bcbs',
			kind: 'member-of',
			label: 'member',
			sources: [BCBS_MEMBERS]
		},
		{
			from: 'european-commission',
			to: 'bcbs',
			kind: 'implements',
			label: 'turns Basel III into EU law (CRR3)',
			detail:
				'The 2024 banking package (Regulation 2024/1623) implements the final Basel III standards.',
			sources: ['https://eur-lex.europa.eu/eli/reg/2024/1623/oj']
		},
		{
			from: 'cmvm',
			to: 'iosco',
			kind: 'member-of',
			label: 'ordinary member',
			sources: [IOSCO_MEMBERS]
		},
		{
			from: 'european-commission',
			to: 'fatf',
			kind: 'member-of',
			label: 'member',
			sources: ['https://www.fatf-gafi.org/en/countries/fatf.html']
		},
		{
			from: 'banco-de-portugal',
			to: 'fatf',
			kind: 'member-of',
			label: 'coordinates Portugal’s delegation to',
			detail:
				'Portugal is a FATF member; Banco de Portugal coordinates its delegation and chairs the executive committee of the national AML coordination commission, which a Secretary of State for Finance presides.',
			sources: [
				'https://diariodarepublica.pt/dr/detalhe/despacho/7584-2025-923847993',
				'https://www.fatf-gafi.org/en/countries/detail/Portugal.html'
			]
		},
		{
			from: 'imf',
			to: 'ministry-finance',
			kind: 'oversees',
			label: 'Article IV surveillance of',
			sources: ['https://www.imf.org/en/Countries/PRT']
		},
		{
			from: 'imf',
			to: 'ministry-finance',
			kind: 'funds',
			label: 'lent about €26bn (2011, repaid by 2018)',
			sources: ['https://www.imf.org/en/Countries/PRT']
		},
		{
			from: 'federal-reserve',
			to: 'ecb',
			kind: 'partners',
			label: 'standing dollar swap line with',
			sources: ['https://www.federalreserve.gov/monetarypolicy/central-bank-liquidity-swaps.htm']
		},

		// Rating agencies
		{
			from: 'esma',
			to: 'sp-global-ratings',
			kind: 'regulates',
			label: 'registers and supervises',
			sources: [CRA_REGISTER, CRA_REG]
		},
		{
			from: 'esma',
			to: 'moodys',
			kind: 'regulates',
			label: 'registers and supervises',
			sources: [CRA_REGISTER, CRA_REG]
		},
		{
			from: 'esma',
			to: 'fitch-ratings',
			kind: 'regulates',
			label: 'registers and supervises',
			sources: [CRA_REGISTER, CRA_REG]
		},
		{
			from: 'sp-global-ratings',
			to: 'igcp',
			kind: 'supplies',
			label: 'rates the Republic’s debt issued by',
			detail: 'Raised Portugal to A+ in August 2025.',
			sources: [
				'https://portugal.gov.pt/gc25/comunicacao/comunicados/sp-eleva-rating-de-portugal-para-a'
			]
		},
		{
			from: 'moodys',
			to: 'igcp',
			kind: 'supplies',
			label: 'rates the Republic’s debt issued by',
			detail: 'Raised Portugal from A3 to A2 in November 2026.',
			sources: [
				'https://portugal.gov.pt/gc25/comunicacao/comunicados/moodys-sobe-rating-de-portugal-para-a2'
			]
		},
		{
			from: 'fitch-ratings',
			to: 'igcp',
			kind: 'supplies',
			label: 'rates the Republic’s debt issued by',
			detail: 'Raised Portugal from A to A+ in September 2026.',
			sources: [
				'https://portugal.gov.pt/gc25/comunicacao/comunicados/fitch-sobe-rating-de-portugal-de-a-para-a'
			]
		},
		{
			from: 'sp-global-ratings',
			to: 'ecb',
			kind: 'supplies',
			label: 'credit assessments accepted by (ECAF)',
			sources: [ECAF]
		},
		{
			from: 'moodys',
			to: 'ecb',
			kind: 'supplies',
			label: 'credit assessments accepted by (ECAF)',
			sources: [ECAF]
		},
		{
			from: 'fitch-ratings',
			to: 'ecb',
			kind: 'supplies',
			label: 'credit assessments accepted by (ECAF)',
			sources: [ECAF]
		},
		{
			from: 'sp-global-ratings',
			to: 'moodys',
			kind: 'competes',
			label: 'competes with',
			sources: [CRA_REGISTER]
		},
		{
			from: 'moodys',
			to: 'fitch-ratings',
			kind: 'competes',
			label: 'competes with',
			sources: [CRA_REGISTER]
		},

		// EU institutions
		{
			from: 'european-commission',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU institution',
			detail: 'One of the seven EU institutions listed in Art. 13 TEU.',
			sources: [TEU]
		},
		{
			from: 'european-parliament',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU institution',
			detail: 'One of the seven EU institutions listed in Art. 13 TEU.',
			sources: [TEU]
		},
		{
			from: 'council-of-the-eu',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU institution',
			detail: 'One of the seven EU institutions listed in Art. 13 TEU.',
			sources: [TEU]
		},
		{
			from: 'ecb',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU institution',
			detail: 'One of the seven EU institutions listed in Art. 13 TEU.',
			sources: [TEU]
		},
		{
			from: 'cjeu',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU institution',
			detail: 'One of the seven EU institutions listed in Art. 13 TEU.',
			sources: [TEU]
		},
		{
			from: 'general-court',
			to: 'cjeu',
			kind: 'part-of',
			label: 'one of its two courts',
			sources: ['https://curia.europa.eu/jcms/jcms/Jo2_7033/en/']
		},
		{
			from: 'srb',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU agency',
			sources: [EU_BODIES, SRM_REG]
		},
		{
			from: 'eba',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU agency',
			sources: [EU_BODIES, EBA_REG]
		},
		{
			from: 'esma',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU agency',
			sources: [EU_BODIES, ESMA_REG]
		},
		{
			from: 'eiopa',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU agency',
			sources: [EU_BODIES, EIOPA_REG]
		},
		{
			from: 'amla',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU agency',
			sources: [EU_BODIES, AMLA_REG]
		},
		{
			from: 'esrb',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU body',
			sources: [ESRB_REG]
		},
		{
			from: 'european-parliament',
			to: 'ecb',
			kind: 'oversees',
			label: 'Monetary Dialogue and annual report',
			detail:
				'Art. 284(3) TFEU: the ECB President presents the annual report and is heard by Parliament.',
			sources: [TFEU, 'https://www.europarl.europa.eu/committees/en/econ/home/highlights']
		},
		{
			from: 'european-parliament',
			to: 'ssm',
			kind: 'oversees',
			label: 'hearings and approves the Supervisory Board Chair',
			sources: [SSM_REG]
		},
		{
			from: 'council-of-the-eu',
			to: 'srb',
			kind: 'appoints',
			label: 'appoints Chair and members, after Parliament approves',
			sources: [SRM_REG]
		},
		{
			from: 'european-parliament',
			to: 'srb',
			kind: 'oversees',
			label: 'hearings and annual report',
			sources: [SRM_REG]
		},
		{
			from: 'eurogroup',
			to: 'ssm',
			kind: 'oversees',
			label: 'hears the Supervisory Board Chair',
			sources: [SSM_REG]
		},
		{
			from: 'eurogroup',
			to: 'council-of-the-eu',
			kind: 'partners',
			label: 'prepares euro-area decisions for (Ecofin)',
			sources: ['https://www.consilium.europa.eu/en/eurogroup/', TFEU]
		},
		{
			from: 'ministry-finance',
			to: 'eurogroup',
			kind: 'member-of',
			label: 'sits in',
			sources: ['https://www.consilium.europa.eu/en/eurogroup/']
		},
		{
			from: 'european-commission',
			to: 'ministry-finance',
			kind: 'oversees',
			label: 'checks the budget plan against EU fiscal rules',
			sources: [ECON_GOV]
		},
		{
			from: 'council-of-the-eu',
			to: 'ministry-finance',
			kind: 'oversees',
			label: 'decides excessive-deficit steps for',
			sources: [TFEU, 'https://eur-lex.europa.eu/eli/reg/2024/1264/oj']
		},

		// Euro and the Eurosystem
		{
			from: 'ecb',
			to: 'eurosystem',
			kind: 'part-of',
			label: 'leads',
			sources: [ESCB]
		},
		{
			from: 'banco-de-portugal',
			to: 'eurosystem',
			kind: 'member-of',
			label: 'national central bank in',
			sources: [ESCB]
		},
		{
			from: 'banco-de-portugal',
			to: 'ecb',
			kind: 'implements',
			label: 'carries out monetary policy decided by',
			detail: 'The Governor of Banco de Portugal sits on the ECB Governing Council.',
			sources: [ESCB, TFEU]
		},
		{
			from: 'eurosystem',
			to: 'igcp',
			kind: 'invests-in',
			label: 'holds Portuguese bonds bought under PSPP and PEPP from',
			detail: 'Purchases have stopped; the holdings now run off as bonds mature.',
			sources: [APP]
		},
		{
			from: 'ecb',
			to: 'general-court',
			kind: 'appeals-to',
			label: 'supervisory decisions reviewed by',
			sources: ['https://curia.europa.eu/jcms/jcms/Jo2_7033/en/', SSM_REG]
		},
		{
			from: 'general-court',
			to: 'cjeu',
			kind: 'appeals-to',
			label: 'appeals on points of law to',
			sources: [TFEU]
		},

		// Crisis lending
		{
			from: 'eurogroup',
			to: 'esm',
			kind: 'oversees',
			label: 'its ministers form the Board of Governors of',
			sources: [ESM_TREATY]
		},
		{
			from: 'ministry-finance',
			to: 'esm',
			kind: 'member-of',
			label: 'governor for Portugal in',
			sources: [ESM_TREATY]
		},
		{
			from: 'esm',
			to: 'ministry-finance',
			kind: 'funds',
			label: 'manages the EFSF loans (2011-14 programme) to',
			sources: ['https://www.esm.europa.eu/assistance/portugal']
		},
		{
			from: 'european-commission',
			to: 'esm',
			kind: 'partners',
			label: 'assesses requests and negotiates conditions for',
			detail:
				'Art. 13 ESM Treaty: the Commission, with the ECB, assesses requests and negotiates the memorandum.',
			sources: [ESM_TREATY]
		},
		{
			from: 'ecb',
			to: 'esm',
			kind: 'partners',
			label: 'assesses requests with the Commission for',
			sources: [ESM_TREATY]
		},
		{
			from: 'imf',
			to: 'esm',
			kind: 'partners',
			label: 'joins programmes where possible',
			sources: [ESM_TREATY]
		},
		{
			from: 'assembleia-da-republica',
			to: 'ministry-finance',
			kind: 'oversees',
			label: 'approves the budget and borrowing of',
			sources: [CRP]
		},

		// Bank supervision
		{
			from: 'ssm',
			to: 'ecb',
			kind: 'part-of',
			label: 'supervisory arm of',
			sources: [SSM, SSM_REG]
		},
		{
			from: 'banco-de-portugal',
			to: 'ssm',
			kind: 'member-of',
			label: 'national supervisor in',
			sources: [SSM]
		},
		{
			from: 'ssm',
			to: 'cgd',
			kind: 'regulates',
			label: 'supervises directly (significant bank)',
			sources: [
				'https://www.bankingsupervision.europa.eu/framework/supervised-banks/html/index.en.html'
			]
		},
		{
			from: 'banco-de-portugal',
			to: 'cgd',
			kind: 'regulates',
			label: 'supervises conduct and AML of',
			sources: ['https://www.bportugal.pt/']
		},
		{
			from: 'ministry-finance',
			to: 'cgd',
			kind: 'oversees',
			label: 'sole shareholder of',
			sources: ['https://www.cgd.pt']
		},
		{
			from: 'eba',
			to: 'banco-de-portugal',
			kind: 'regulates',
			label: 'single rulebook and guidelines for',
			sources: [EBA_REG]
		},
		{
			from: 'eba',
			to: 'bcbs',
			kind: 'implements',
			label: 'fills in Basel rules for the EU',
			sources: [
				'https://www.eba.europa.eu/about-us',
				'https://eur-lex.europa.eu/eli/reg/2024/1623/oj'
			]
		},
		{
			from: 'eba',
			to: 'general-court',
			kind: 'appeals-to',
			label: 'decisions reviewed by',
			sources: [EBA_REG]
		},
		{
			from: 'european-commission',
			to: 'eba',
			kind: 'oversees',
			label: 'adopts the technical standards drafted by',
			sources: [EBA_REG]
		},
		{
			from: 'amla',
			to: 'banco-de-portugal',
			kind: 'oversees',
			label: 'oversees AML supervision by',
			sources: [AMLA_REG]
		},
		{
			from: 'amla',
			to: 'eba',
			kind: 'partners',
			label: 'took over AML mandates from',
			sources: [AMLA_REG]
		},
		{
			from: 'amla',
			to: 'fatf',
			kind: 'implements',
			label: 'applies FATF standards in the EU',
			sources: ['https://www.amla.europa.eu/about-amla_en']
		},

		// Resolution
		{
			from: 'srb',
			to: 'srf',
			kind: 'oversees',
			label: 'manages',
			sources: [SRF]
		},
		{
			from: 'srb',
			to: 'banco-de-portugal',
			kind: 'oversees',
			label: 'instructs as national resolution authority',
			sources: [SRM_REG]
		},
		{
			from: 'srb',
			to: 'cgd',
			kind: 'oversees',
			label: 'plans the resolution of',
			sources: [SRM_REG, 'https://www.srb.europa.eu/en/content/banks-under-srbs-remit']
		},
		{
			from: 'ssm',
			to: 'srb',
			kind: 'partners',
			label: 'declares a bank failing or likely to fail to',
			sources: [SRM_REG]
		},
		{
			from: 'european-commission',
			to: 'srb',
			kind: 'oversees',
			label: 'endorses or objects to resolution schemes of',
			sources: [SRM_REG]
		},
		{
			from: 'srb',
			to: 'general-court',
			kind: 'appeals-to',
			label: 'decisions reviewed by',
			sources: ['https://curia.europa.eu/jcms/jcms/Jo2_7033/en/', SRM_REG]
		},
		{
			from: 'banco-de-portugal',
			to: 'fundo-de-resolucao',
			kind: 'oversees',
			label: 'runs',
			sources: ['https://www.fundoderesolucao.pt']
		},
		{
			from: 'fundo-de-resolucao',
			to: 'srf',
			kind: 'funds',
			label: 'passes Portuguese banks’ contributions to',
			sources: [SRF, 'https://www.fundoderesolucao.pt']
		},
		{
			from: 'banco-de-portugal',
			to: 'fgd',
			kind: 'oversees',
			label: 'provides the staff and chairs',
			sources: ['https://www.fgd.pt']
		},
		{
			from: 'cgd',
			to: 'fgd',
			kind: 'funds',
			label: 'pays contributions to',
			sources: ['https://www.fgd.pt', DGSD]
		},
		{
			from: 'cgd',
			to: 'fundo-de-resolucao',
			kind: 'funds',
			label: 'pays contributions to',
			sources: ['https://www.fundoderesolucao.pt']
		},

		// Systemic risk
		{
			from: 'esrb',
			to: 'ecb',
			kind: 'part-of',
			label: 'chaired and hosted by',
			sources: [ESRB_REG]
		},
		{
			from: 'banco-de-portugal',
			to: 'esrb',
			kind: 'member-of',
			label: 'General Board member',
			sources: [ESRB_REG]
		},
		{
			from: 'eba',
			to: 'esrb',
			kind: 'member-of',
			label: 'General Board member',
			sources: [ESRB_REG]
		},
		{
			from: 'esma',
			to: 'esrb',
			kind: 'member-of',
			label: 'General Board member',
			sources: [ESRB_REG]
		},
		{
			from: 'eiopa',
			to: 'esrb',
			kind: 'member-of',
			label: 'General Board member',
			sources: [ESRB_REG]
		},
		{
			from: 'european-commission',
			to: 'esrb',
			kind: 'member-of',
			label: 'General Board member',
			sources: [ESRB_REG]
		},

		// Markets and insurance
		{
			from: 'esma',
			to: 'cmvm',
			kind: 'regulates',
			label: 'guidelines and peer reviews for',
			sources: [ESMA_REG]
		},
		{
			from: 'esma',
			to: 'general-court',
			kind: 'appeals-to',
			label: 'decisions reviewed by',
			sources: [ESMA_REG, CRA_REG]
		},
		{
			from: 'eiopa',
			to: 'asf',
			kind: 'regulates',
			label: 'guidelines and peer reviews for',
			sources: [EIOPA_REG]
		},
		{
			from: 'cmvm',
			to: 'euronext-lisbon',
			kind: 'regulates',
			label: 'supervises',
			sources: ['https://www.cmvm.pt/']
		},
		{
			from: 'banco-de-portugal',
			to: 'cnsf',
			kind: 'member-of',
			label: 'chairs',
			sources: ['https://www.cnsf.pt']
		},
		{
			from: 'cmvm',
			to: 'cnsf',
			kind: 'member-of',
			label: 'member',
			sources: ['https://www.cnsf.pt']
		},
		{
			from: 'asf',
			to: 'cnsf',
			kind: 'member-of',
			label: 'member',
			sources: ['https://www.cnsf.pt']
		},
		{
			from: 'assembleia-da-republica',
			to: 'banco-de-portugal',
			kind: 'oversees',
			label: 'hears the Governor of',
			sources: ['https://www.parlamento.pt/', 'https://www.bportugal.pt/']
		},
		{
			from: 'assembleia-da-republica',
			to: 'cmvm',
			kind: 'oversees',
			label: 'hears and receives reports from',
			sources: ['https://diariodarepublica.pt/dr/detalhe/lei/67-2013-499239']
		},

		// Public debt and fiscal checks
		{
			from: 'ministry-finance',
			to: 'igcp',
			kind: 'oversees',
			label: 'oversees',
			sources: ['https://www.igcp.pt/en/igcp']
		},
		{
			from: 'cfp',
			to: 'ministry-finance',
			kind: 'oversees',
			label: 'independently checks the forecasts and fiscal rules of',
			sources: ['https://www.cfp.pt/en/cfp/about-cfp']
		},
		{
			from: 'banco-de-portugal',
			to: 'cfp',
			kind: 'appoints',
			label: 'co-proposes the Senior Council (with the Court of Auditors)',
			sources: ['https://www.cfp.pt/uploads/canais_ficheiros/statutes-2014[1].pdf']
		},
		{
			from: 'cfp',
			to: 'assembleia-da-republica',
			kind: 'partners',
			label: 'reports and testifies to',
			sources: ['https://www.cfp.pt/en/cfp/about-cfp']
		}
	],
	parts: [
		{
			id: 'euro',
			title: 'The euro, central banks and bailouts',
			ids: [
				'european-union',
				'european-commission',
				'european-parliament',
				'council-of-the-eu',
				'eurogroup',
				'ecb',
				'eurosystem',
				'banco-de-portugal',
				'esm',
				'imf',
				'g20',
				'federal-reserve',
				'bis',
				'fsb',
				'ministry-finance',
				'assembleia-da-republica',
				'cjeu',
				'general-court'
			]
		},
		{
			id: 'banks',
			title: 'Bank supervision and failure',
			ids: [
				'bcbs',
				'fsb',
				'bis',
				'g20',
				'ecb',
				'ssm',
				'srb',
				'srf',
				'eba',
				'esrb',
				'amla',
				'fatf',
				'banco-de-portugal',
				'fundo-de-resolucao',
				'fgd',
				'cgd',
				'european-commission',
				'european-parliament',
				'council-of-the-eu',
				'eurogroup',
				'general-court',
				'cnsf',
				'ministry-finance'
			]
		},
		{
			id: 'markets',
			title: 'Markets, ratings and public debt',
			ids: [
				'iosco',
				'fsb',
				'esma',
				'eiopa',
				'esrb',
				'cmvm',
				'asf',
				'cnsf',
				'banco-de-portugal',
				'sp-global-ratings',
				'moodys',
				'fitch-ratings',
				'ecb',
				'eurosystem',
				'igcp',
				'euronext-lisbon',
				'ministry-finance',
				'cfp',
				'assembleia-da-republica',
				'european-commission',
				'council-of-the-eu',
				'general-court'
			]
		}
	],
	routes: [
		{
			id: 'bank-fails',
			title: 'My bank is failing',
			steps: [
				{
					id: 'ssm',
					note: 'The ECB decides the bank is failing or likely to fail (or Banco de Portugal, for a small bank).'
				},
				{
					id: 'srb',
					note: 'Decides whether to resolve it and how: sale, bridge bank or bail-in of shareholders and creditors.'
				},
				{
					id: 'banco-de-portugal',
					note: 'Carries out the resolution in Portugal as national resolution authority.'
				},
				{
					id: 'srf',
					note: 'Can add money once shareholders and creditors have taken losses; banks paid for it.'
				},
				{
					id: 'fgd',
					note: 'If the bank is wound up instead, repays your deposits up to €100,000 within 7 working days.'
				}
			]
		},
		{
			id: 'bailout',
			title: 'A euro country needs a bailout',
			steps: [
				{
					id: 'ministry-finance',
					note: 'The government asks for help when it can no longer borrow at bearable rates, as Portugal did in April 2011.'
				},
				{
					id: 'eurogroup',
					note: 'The euro finance ministers decide, sitting as the ESM Board of Governors.'
				},
				{
					id: 'european-commission',
					note: 'Assesses the request with the ECB and negotiates the conditions (the memorandum).'
				},
				{
					id: 'ecb',
					note: 'Joins the assessment and checks the banks and financial stability.'
				},
				{
					id: 'imf',
					note: 'Joins with its own loan where it can; in 2011 it lent Portugal about a third of the €78bn.'
				},
				{
					id: 'esm',
					note: 'Lends the money in tranches, each released only if the conditions are met.'
				},
				{
					id: 'assembleia-da-republica',
					note: 'Passes the budgets and laws the conditions require.'
				}
			]
		},
		{
			id: 'government-borrows',
			title: 'How Portugal borrows',
			steps: [
				{
					id: 'assembleia-da-republica',
					note: 'Authorises the borrowing in the State Budget law.'
				},
				{
					id: 'ministry-finance',
					note: 'Sets how much the State must borrow and oversees the debt office.'
				},
				{
					id: 'igcp',
					note: 'Sells Treasury bonds and bills to banks and investors, and savings certificates to households.'
				},
				{
					id: 'moodys',
					note: 'The rating agencies grade the debt; better grades mean cheaper borrowing.'
				},
				{
					id: 'eurosystem',
					note: 'Bought Portuguese bonds in its purchase programmes and still holds many of them.'
				},
				{
					id: 'cfp',
					note: 'Checks independently whether the budget behind the borrowing adds up.'
				}
			]
		}
	]
};
