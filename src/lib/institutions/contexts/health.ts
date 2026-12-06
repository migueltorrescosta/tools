import type { Context } from '../types';

const TFEU = 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:12016E/TXT';
const EU_BODIES =
	'https://european-union.europa.eu/institutions-law-budget/institutions-and-bodies/types-institutions-and-bodies_en';
const LEI_BASES = 'https://diariodarepublica.pt/dr/detalhe/lei/95-2019-124417108';
const ESTATUTO_SNS =
	'https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2022-187129978';
const DL_ULS = 'https://diariodarepublica.pt/dr/detalhe/decreto-lei/102-2023-223906278';
const REFORM_2026 =
	'https://eco.sapo.pt/2026/10/08/governo-prepara-fusoes-na-saude-e-nova-agencia-publica/';
const GOV_HEALTH = 'https://www.portugal.gov.pt/pt/gc25/area-de-governo/saude';

export const health: Context = {
	id: 'health',
	title: 'Health and medicines',
	summary:
		'Who authorises medicines, watches for epidemics and runs care: WHO and the global health funds, the EU medicines and disease agencies, and the Portuguese health service with its regulators and professional orders.',
	asOf: '2026-12-06',
	institutions: [
		// Global
		{
			id: 'who',
			name: 'World Health Organization',
			acronym: 'WHO',
			kind: 'intergovernmental',
			level: 'global',
			founded: '1948',
			seat: 'Geneva',
			url: 'https://www.who.int',
			summary:
				'UN specialised agency for global health; the US says its exit took effect 22 Jan 2026, but the May 2026 Assembly still counts it as a member in arrears.',
			responsibilities: [
				'International Health Regulations: declares public health emergencies of international concern',
				'Sets norms and guidelines; prequalifies medicines and vaccines',
				'Pandemic Agreement adopted by the World Health Assembly in May 2025'
			],
			obligations: [
				'WHO Constitution',
				'Amended International Health Regulations in force since 19 Sep 2025',
				'Budget approved by the World Health Assembly'
			],
			accountableTo: ['world-health-assembly'],
			overlaps: [
				{
					with: 'ema',
					note: 'WHO sets global norms and prequalifies medicines for UN procurement; EMA assesses medicines for the EU market.'
				},
				{
					with: 'ecdc',
					note: 'Both run disease surveillance in Europe; ECDC and the WHO Regional Office publish joint reports to avoid double reporting.'
				}
			],
			sources: [
				'https://www.who.int/about',
				'https://www.who.int/news/item/24-01-2026-who-statement-on-notification-of-withdrawal-of-the-united-states',
				'https://apps.who.int/gb/ebwha/pdf_files/WHA79/A79_R2-en.pdf',
				'https://www.who.int/news/item/19-09-2025-amended-international-health-regulations-enter-into-force'
			]
		},
		{
			id: 'world-health-assembly',
			name: 'World Health Assembly',
			acronym: 'WHA',
			kind: 'legislature',
			level: 'global',
			founded: '1948',
			seat: 'Geneva',
			url: 'https://www.who.int/about/governance/world-health-assembly',
			summary: "WHO's decision-making body: delegations of all member states meet every May.",
			responsibilities: [
				'Sets WHO policy and approves its budget',
				'Appoints the Director-General',
				'Adopts treaties and regulations (IHR amendments 2024, Pandemic Agreement 2025)'
			],
			obligations: ['WHO Constitution (Arts. 10-23)', 'One vote per member state'],
			accountableTo: ['Member states'],
			overlaps: [],
			sources: [
				'https://www.who.int/about/governance/world-health-assembly',
				'https://www.who.int/news/item/20-05-2025-world-health-assembly-adopts-historic-pandemic-agreement-to-make-the-world-more-equitable-and-safer-from-future-pandemics'
			]
		},
		{
			id: 'who-europe',
			name: 'WHO Regional Office for Europe',
			acronym: 'WHO/Europe',
			kind: 'intergovernmental',
			level: 'european',
			founded: '1952',
			seat: 'Copenhagen',
			url: 'https://www.who.int/europe',
			summary:
				'One of six WHO regional offices, serving 53 member states from Greenland to Central Asia, Portugal among them.',
			responsibilities: [
				'Regional surveillance and outbreak support',
				'Country support and health-system reviews',
				'Runs the Regional Committee for Europe'
			],
			obligations: [
				'WHO Constitution (regional arrangements)',
				'Programme set by the Regional Committee of member states'
			],
			accountableTo: ['who', 'Regional Committee for Europe'],
			overlaps: [
				{
					with: 'ecdc',
					note: 'Overlapping European surveillance: ECDC covers the EU/EEA, WHO/Europe 53 states; they share data and joint reports.'
				}
			],
			sources: [
				'https://www.who.int/europe/about-us/about-who-europe',
				'https://www.who.int/europe/about-us/governance/regional-committee'
			]
		},
		{
			id: 'gavi',
			name: 'Gavi, the Vaccine Alliance',
			acronym: 'Gavi',
			kind: 'nonprofit',
			level: 'global',
			founded: '2000',
			seat: 'Geneva',
			url: 'https://www.gavi.org',
			summary:
				'Public-private partnership that pays for vaccines in lower-income countries, funded by donor governments and foundations.',
			responsibilities: [
				'Co-finances routine vaccines in eligible countries',
				'Shapes vaccine markets through long-term purchase commitments',
				'Runs vaccine stockpiles for outbreaks'
			],
			obligations: [
				'Swiss foundation governed by its Board (WHO, UNICEF, World Bank, donors, countries)',
				'Five-year strategies funded by pledging rounds (2026-2030 round: June 2025)'
			],
			accountableTo: ['Gavi Board'],
			overlaps: [
				{
					with: 'global-fund',
					note: 'Both pool donor money for low-income health; Gavi buys vaccines, the Global Fund pays for HIV, TB and malaria programmes.'
				}
			],
			sources: [
				'https://www.gavi.org/our-alliance/about',
				'https://www.gavi.org/our-alliance/governance/gavi-board'
			]
		},
		{
			id: 'global-fund',
			name: 'Global Fund to Fight AIDS, Tuberculosis and Malaria',
			acronym: 'Global Fund',
			kind: 'nonprofit',
			level: 'global',
			founded: '2002',
			seat: 'Geneva',
			url: 'https://www.theglobalfund.org',
			summary:
				'Financing partnership that funds HIV, tuberculosis and malaria programmes in over 100 countries.',
			responsibilities: [
				'Grants to country programmes, designed by national coordinating mechanisms',
				'Three-year replenishments from donors'
			],
			obligations: [
				'Swiss foundation governed by its Board',
				'Independent Office of the Inspector General'
			],
			accountableTo: ['Global Fund Board (donors, implementers, civil society)'],
			overlaps: [
				{
					with: 'gavi',
					note: 'Parallel donor-funded financing models for different diseases.'
				}
			],
			sources: [
				'https://www.theglobalfund.org/en/about-the-global-fund/',
				'https://www.theglobalfund.org/en/board/'
			]
		},
		{
			id: 'cepi',
			name: 'Coalition for Epidemic Preparedness Innovations',
			acronym: 'CEPI',
			kind: 'nonprofit',
			level: 'global',
			founded: '2017',
			seat: 'Oslo',
			url: 'https://cepi.net',
			summary:
				'Partnership that funds research into vaccines against epidemic threats, aiming at vaccines within 100 days of a new outbreak.',
			responsibilities: [
				'Funds vaccine research and development for priority pathogens',
				'Pushes for equitable access to the vaccines it funds'
			],
			obligations: [
				'Norwegian association governed by its Board',
				'Funded by governments and foundations'
			],
			accountableTo: ['CEPI Board and investors council'],
			overlaps: [
				{
					with: 'hera',
					note: 'Both invest in countermeasures for future epidemics: CEPI globally through research funding, HERA for EU preparedness and stockpiles.'
				}
			],
			sources: ['https://cepi.net/about-cepi', 'https://cepi.net/cepi-board']
		},
		{
			id: 'ich',
			name: 'International Council for Harmonisation of Technical Requirements for Pharmaceuticals for Human Use',
			acronym: 'ICH',
			kind: 'standards-body',
			level: 'global',
			founded: '1990',
			seat: 'Geneva',
			url: 'https://www.ich.org',
			summary:
				'Regulators and industry agreeing common technical guidelines for medicines (quality, safety, efficacy, good clinical practice).',
			responsibilities: [
				'Writes harmonised guidelines (e.g. E6 good clinical practice)',
				'Common Technical Document for marketing applications'
			],
			obligations: [
				'Swiss association since 2015; regulator members must implement its guidelines',
				'Guidelines bind only once a member regulator adopts them'
			],
			accountableTo: ['ICH Assembly (member regulators and industry associations)'],
			overlaps: [
				{
					with: 'who',
					note: 'WHO also writes medicine standards; it sits in ICH as an observer.'
				}
			],
			sources: [
				'https://admin.ich.org/sites/default/files/2026-06/OverviewOfICH_2026_0603.pdf',
				'https://www.ich.org/page/members-observers'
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
				'Union of 27 states; on health it supports and coordinates national policy, but sets binding rules for medicines and cross-border threats.',
			responsibilities: [
				'Medicines, medical devices, blood, tissues and organs (shared competence, Art. 168(4) TFEU)',
				'Coordination against serious cross-border health threats',
				'Food safety and public health programmes'
			],
			obligations: [
				'Must respect member states running and financing their own health services (Art. 168(7) TFEU)',
				'Charter of Fundamental Rights, Art. 35 (health care)'
			],
			accountableTo: [
				'Member-state citizens via European Parliament',
				'Member states via Council and European Council'
			],
			overlaps: [],
			sources: [TFEU]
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
				'EU executive: grants EU-wide marketing authorisations for medicines on EMA opinions and proposes health law.',
			responsibilities: [
				'Authorises centrally assessed medicines (legally binding decisions)',
				'Proposes health law: pharma package (deal Dec 2025), Critical Medicines Act (2025)',
				'Runs EU4Health and coordinates crisis response through HERA'
			],
			obligations: [
				'Regulation (EC) 726/2004 (centralised procedure)',
				'Accountable to Parliament (Art. 17 TEU)'
			],
			accountableTo: ['european-parliament', 'cjeu'],
			overlaps: [],
			sources: [
				'https://commission.europa.eu/about/departments-and-executive-agencies/health-and-food-safety_en',
				'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32004R0726',
				'https://www.consilium.europa.eu/en/policies/pharma-pack/'
			]
		},
		{
			id: 'dg-sante',
			name: 'Directorate-General for Health and Food Safety',
			acronym: 'DG SANTE',
			kind: 'executive',
			level: 'european',
			founded: '1999',
			seat: 'Brussels',
			url: 'https://commission.europa.eu/about/departments-and-executive-agencies/health-and-food-safety_en',
			summary: 'Commission department for health and food policy; parent DG of EMA, ECDC and EFSA.',
			responsibilities: [
				'Drafts health, medicines and food-safety law',
				'Health technology assessment regulation (joint clinical assessments since Jan 2025)',
				'European Health Data Space (Regulation 2025/327)'
			],
			obligations: ['Acts under the Commissioner for Health and Animal Welfare'],
			accountableTo: ['european-commission'],
			overlaps: [
				{
					with: 'hera',
					note: 'Two Commission departments on health: DG SANTE for policy and law, HERA for emergency countermeasures.'
				}
			],
			sources: [
				'https://commission.europa.eu/about/departments-and-executive-agencies/health-and-food-safety_en',
				'https://health.ec.europa.eu/health-technology-assessment/regulation-health-technology-assessment_en',
				'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32025R0327'
			]
		},
		{
			id: 'hera',
			name: 'Health Emergency Preparedness and Response Authority',
			acronym: 'HERA',
			kind: 'executive',
			level: 'european',
			founded: '2021',
			seat: 'Brussels',
			url: 'https://health.ec.europa.eu/health-emergency-preparedness-and-response-hera_en',
			summary:
				'Commission department that prepares for health emergencies: threat assessment, stockpiles and joint purchase of medical countermeasures.',
			responsibilities: [
				'Joint procurement and rescEU stockpiles of countermeasures',
				'Funds research and manufacturing capacity for crisis products',
				'Critical medicines shortages work with EMA'
			],
			obligations: [
				'Commission Decision of 16 Sep 2021 establishing HERA',
				'Regulation (EU) 2022/2371 on serious cross-border threats'
			],
			accountableTo: ['european-commission'],
			overlaps: [
				{
					with: 'ecdc',
					note: 'ECDC assesses the threat; HERA secures the countermeasures.'
				}
			],
			sources: [
				'https://health.ec.europa.eu/health-emergency-preparedness-and-response-hera_en',
				'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022R2371'
			]
		},
		{
			id: 'ema',
			name: 'European Medicines Agency',
			acronym: 'EMA',
			kind: 'agency',
			level: 'european',
			founded: '1995',
			seat: 'Amsterdam',
			url: 'https://www.ema.europa.eu',
			summary:
				'Evaluates and supervises medicines for the EU; the Commission grants marketing authorisations.',
			responsibilities: [
				'Scientific assessment of medicines (CHMP opinions)',
				'Pharmacovigilance (PRAC)',
				'Monitors shortages and runs the Emergency Task Force (since 2022)'
			],
			obligations: [
				'Regulation (EC) 726/2004',
				'Regulation (EU) 2022/123 (crisis mandate)',
				'Opinions become Commission decisions'
			],
			accountableTo: ['european-commission', 'european-parliament'],
			overlaps: [
				{
					with: 'who',
					note: 'WHO sets global norms and prequalifies medicines; EMA authorises for the EU market.'
				},
				{
					with: 'infarmed',
					note: 'EMA assesses medicines for the EU; Infarmed authorises nationally authorised medicines and decides price and reimbursement in Portugal.'
				}
			],
			sources: [
				'https://www.ema.europa.eu/en/about-us',
				'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022R0123'
			]
		},
		{
			id: 'ecdc',
			name: 'European Centre for Disease Prevention and Control',
			acronym: 'ECDC',
			kind: 'agency',
			level: 'european',
			founded: '2005',
			seat: 'Stockholm (Solna)',
			url: 'https://www.ecdc.europa.eu',
			summary:
				'EU agency for infectious-disease surveillance, risk assessment and outbreak support.',
			responsibilities: [
				'EU-wide surveillance and the Early Warning and Response System',
				'Rapid risk assessments',
				'EU Health Task Force deployable to member states'
			],
			obligations: [
				'Regulation (EU) 2022/2370 (strengthened mandate)',
				'Advises; member states decide measures'
			],
			accountableTo: ['ECDC Management Board (member states, Commission, Parliament)'],
			overlaps: [
				{
					with: 'who-europe',
					note: 'Joint surveillance for Europe; ECDC covers EU/EEA states only.'
				}
			],
			sources: [
				'https://www.ecdc.europa.eu/en/about-ecdc',
				'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022R2370'
			]
		},
		{
			id: 'efsa',
			name: 'European Food Safety Authority',
			acronym: 'EFSA',
			kind: 'agency',
			level: 'european',
			founded: '2002',
			seat: 'Parma',
			url: 'https://www.efsa.europa.eu',
			summary: 'EU agency giving scientific advice on risks in food and feed.',
			responsibilities: [
				'Risk assessment of food, feed, additives and pesticides',
				'Zoonoses and antimicrobial-resistance monitoring with ECDC'
			],
			obligations: [
				'Regulation (EC) 178/2002 (General Food Law)',
				'Assesses risk; the Commission and member states manage it'
			],
			accountableTo: ['european-commission', 'european-parliament'],
			overlaps: [
				{
					with: 'ecdc',
					note: 'Foodborne outbreaks and zoonoses: EFSA covers the food chain, ECDC human cases; they report jointly.'
				}
			],
			sources: [
				'https://www.efsa.europa.eu/en/about/about-efsa',
				'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32002R0178'
			]
		},
		{
			id: 'hadea',
			name: 'European Health and Digital Executive Agency',
			acronym: 'HaDEA',
			kind: 'agency',
			level: 'european',
			founded: '2021',
			seat: 'Brussels',
			url: 'https://hadea.ec.europa.eu',
			summary:
				'Commission executive agency managing EU4Health, Digital Europe, CEF Digital and Horizon digital/health clusters.',
			responsibilities: [
				'Runs EU4Health calls and grants',
				'Grant management for health and digital programmes'
			],
			obligations: [
				'Council Regulation (EC) 58/2003 on executive agencies',
				'Mandate set by Commission delegation act; no policy role'
			],
			accountableTo: ['european-commission'],
			overlaps: [],
			sources: ['https://hadea.ec.europa.eu', 'https://hadea.ec.europa.eu/programmes/eu4health_en']
		},
		{
			id: 'eu4health',
			name: 'EU4Health programme',
			acronym: 'EU4Health',
			kind: 'programme',
			level: 'european',
			founded: '2021',
			url: 'https://health.ec.europa.eu/funding/eu4health-programme-2021-2027-vision-healthier-european-union_en',
			summary:
				"The EU's own health programme for 2021-2027, set up after COVID-19, funding crisis preparedness, health systems and cancer plans.",
			responsibilities: [
				'Grants and joint actions with national health authorities',
				'Funds HERA stockpiles and preparedness',
				"Europe's Beating Cancer Plan and digital health"
			],
			obligations: ['Regulation (EU) 2021/522', 'Annual work programmes adopted by the Commission'],
			accountableTo: ['european-commission', 'european-parliament'],
			overlaps: [],
			sources: [
				'https://health.ec.europa.eu/funding/eu4health-programme-2021-2027-vision-healthier-european-union_en',
				'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32021R0522'
			]
		},
		{
			id: 'hma',
			name: 'Heads of Medicines Agencies',
			acronym: 'HMA',
			kind: 'agency',
			level: 'european',
			founded: '1995',
			url: 'https://www.hma.eu',
			summary:
				'Network of the national medicines agencies of the EU/EEA; with EMA and the Commission it forms the European medicines regulatory network.',
			responsibilities: [
				'Coordinates national authorisations (CMDh: mutual recognition and decentralised procedures)',
				'Shared strategy with EMA for the regulatory network'
			],
			obligations: [
				'Directive 2001/83/EC (national procedures)',
				'Voluntary network; decisions bind only through each national agency'
			],
			accountableTo: ['Member-state medicines agencies'],
			overlaps: [
				{
					with: 'ema',
					note: 'EMA runs the centralised procedure; HMA coordinates the national ones. Most medicines on the market are authorised nationally.'
				}
			],
			sources: [
				'https://www.hma.eu/about-hma.html',
				'https://www.ema.europa.eu/en/about-us/how-we-work/european-medicines-regulatory-network'
			]
		},
		{
			id: 'european-parliament',
			name: 'European Parliament',
			acronym: 'EP',
			kind: 'legislature',
			level: 'european',
			founded: '1952 (elected since 1979)',
			seat: 'Strasbourg / Brussels / Luxembourg',
			url: 'https://www.europarl.europa.eu',
			summary:
				'Directly elected EU legislature; its Public Health Committee (SANT, full committee since 2025) handles health law.',
			responsibilities: [
				'Co-legislates medicines and health-threat law with the Council',
				'Adopts the EU budget, including EU4Health',
				'Hears agency director candidates and grants discharge'
			],
			obligations: ['Treaties (Art. 14 TEU)', 'Ordinary legislative procedure'],
			accountableTo: ['EU citizens'],
			overlaps: [],
			sources: [
				'https://www.europarl.europa.eu/committees/en/sant/home/highlights',
				'https://www.europarl.europa.eu/about-parliament/en/powers-and-procedures'
			]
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
				'National ministers who co-legislate with Parliament; health ministers meet in the EPSCO configuration.',
			responsibilities: [
				'Adopts health and medicines law with Parliament',
				'Coordinates national responses to health crises',
				'Adopts the EU budget with Parliament'
			],
			obligations: ['Treaties (Art. 16 TEU)', 'Qualified majority for most health law'],
			accountableTo: ['National parliaments (via each minister)'],
			overlaps: [],
			sources: [
				'https://www.consilium.europa.eu/en/council-eu/configurations/epsco/',
				'https://www.consilium.europa.eu/en/policies/pharma-pack/'
			]
		},

		// Portugal
		{
			id: 'portugal-government',
			name: 'Government of Portugal (XXV Constitutional Government)',
			officialName: 'Governo da República Portuguesa',
			kind: 'executive',
			level: 'national',
			founded: '1976',
			seat: 'Lisbon',
			url: 'https://www.portugal.gov.pt/',
			summary:
				'Executive led by PM Luís Montenegro (PSD/CDS-PP minority) since June 2025; runs health policy through the Ministry of Health.',
			responsibilities: [
				'Health policy and SNS budget proposals',
				'Decree-laws reorganising health bodies (a merger plan was reported in Oct 2026)',
				'Represents Portugal at WHO and in the EU Council'
			],
			obligations: [
				'Constitution (CRP) art. 64 (right to health; universal, tendentially free SNS)',
				'Politically responsible to AR and President'
			],
			accountableTo: ['assembleia-da-republica', 'President of the Republic'],
			overlaps: [],
			sources: [
				'https://www.portugal.gov.pt/pt/gc25',
				'https://www.parlamento.pt/Legislacao/Paginas/ConstituicaoRepublicaPortuguesa.aspx'
			]
		},
		{
			id: 'assembleia-da-republica',
			name: 'Assembly of the Republic',
			officialName: 'Assembleia da República',
			acronym: 'AR',
			kind: 'legislature',
			level: 'national',
			founded: '1976',
			seat: 'Lisbon (Palácio de São Bento)',
			url: 'https://www.parlamento.pt/',
			summary: 'Unicameral national parliament of 230 deputies (XVII legislature since June 2025).',
			responsibilities: [
				'Passes the Lei de Bases da Saúde and the state budget that funds the SNS',
				'Sets the statutes of the professional orders by law',
				'Health committee scrutinises the minister and regulators'
			],
			obligations: ['Constitution (CRP) arts. 147-181', 'Four-year legislature'],
			accountableTo: ['Electorate'],
			overlaps: [],
			sources: [
				'https://www.parlamento.pt/',
				'https://www.parlamento.pt/Legislacao/Paginas/ConstituicaoRepublicaPortuguesa.aspx'
			]
		},
		{
			id: 'ministry-health',
			name: 'Ministry of Health',
			officialName: 'Ministério da Saúde',
			kind: 'executive',
			level: 'national',
			seat: 'Lisbon',
			url: GOV_HEALTH,
			summary:
				'Government department responsible for health policy and the SNS; oversees the health institutes and inspectorate.',
			responsibilities: [
				'Health policy, SNS planning and budget',
				'Oversees DE-SNS, ACSS, SPMS, DGS, Infarmed, INSA, INEM and IGAS',
				'Legality oversight of the health professional orders'
			],
			obligations: ['Lei de Bases da Saúde (Lei 95/2019)', 'Government organic law'],
			accountableTo: ['portugal-government', 'assembleia-da-republica'],
			overlaps: [],
			sources: [GOV_HEALTH, LEI_BASES]
		},
		{
			id: 'sns',
			name: 'National Health Service',
			officialName: 'Serviço Nacional de Saúde',
			acronym: 'SNS',
			kind: 'agency',
			level: 'national',
			founded: '1979',
			url: 'https://www.sns.gov.pt/',
			summary:
				'Universal, tax-funded public health service: the hospitals, health centres and services that give care to residents.',
			responsibilities: [
				'Primary, hospital, emergency and long-term care',
				'Free or low-cost at point of use (most user fees abolished 2020-2022)',
				'SNS 24 phone and digital services'
			],
			obligations: [
				'Constitution (CRP) art. 64',
				'Lei de Bases da Saúde, Base 20',
				'Estatuto do SNS (Decreto-Lei 52/2022)'
			],
			accountableTo: ['ministry-health', 'assembleia-da-republica'],
			overlaps: [],
			sources: ['https://www.sns.gov.pt/', LEI_BASES, ESTATUTO_SNS]
		},
		{
			id: 'de-sns',
			name: 'SNS Executive Directorate',
			officialName: 'Direção Executiva do Serviço Nacional de Saúde',
			acronym: 'DE-SNS',
			kind: 'agency',
			level: 'national',
			founded: '2022',
			seat: 'Porto',
			url: 'https://www.sns.gov.pt/',
			summary:
				'Public institute that runs the SNS as a network: coordinates care delivery, access and waiting times, and appoints ULS boards.',
			responsibilities: [
				'Coordinates SNS care delivery and the ULS network',
				'Manages access to care and waiting lists',
				'Designates ULS management bodies'
			],
			obligations: ['Estatuto do SNS (Decreto-Lei 52/2022)', 'Orgânica: Decreto-Lei 61/2022'],
			accountableTo: ['ministry-health'],
			overlaps: [
				{
					with: 'acss',
					note: 'DE-SNS runs care delivery, ACSS money and contracts; an October 2026 government plan reported in the press would merge ACSS into a reshaped DE-SNS (not adopted as of the as-of date).'
				}
			],
			sources: [
				ESTATUTO_SNS,
				'https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2022-201414031',
				REFORM_2026
			]
		},
		{
			id: 'ulss',
			name: 'Local Health Units (39)',
			officialName: 'Unidades Locais de Saúde',
			acronym: 'ULS',
			kind: 'agency',
			level: 'regional',
			founded: '2024 (all SNS providers)',
			url: 'https://www.sns.gov.pt/',
			summary:
				'Public enterprises that since January 2024 run both the hospitals and the health centres of an area; your ULS is where you get SNS care.',
			responsibilities: [
				'Hospital, primary and community care for their area',
				'Citizen offices and complaint books',
				'Host medical and nursing training posts'
			],
			obligations: [
				'Decreto-Lei 102/2023 (generalised the ULS model)',
				'Contracts with ACSS; boards designated by DE-SNS'
			],
			accountableTo: ['de-sns', 'ministry-health'],
			overlaps: [],
			sources: [DL_ULS, ESTATUTO_SNS]
		},
		{
			id: 'acss',
			name: 'Central Administration of the Health System',
			officialName: 'Administração Central do Sistema de Saúde, I.P.',
			acronym: 'ACSS',
			kind: 'agency',
			level: 'national',
			founded: '2007',
			seat: 'Lisbon',
			url: 'https://www.acss.min-saude.pt/',
			summary:
				'Public institute that manages SNS finances, provider contracts, human resources and facilities planning.',
			responsibilities: [
				'Contracts and pays SNS providers (contratos-programa)',
				'SNS human resources planning and medical internships',
				'Health facilities and equipment planning'
			],
			obligations: [
				'Public institute statute (Lei-quadro dos institutos públicos)',
				'Under the Minister of Health'
			],
			accountableTo: ['ministry-health'],
			overlaps: [
				{
					with: 'de-sns',
					note: 'Split between money (ACSS) and care delivery (DE-SNS); merger planned in Oct 2026 press reports.'
				}
			],
			sources: ['https://www.acss.min-saude.pt/', REFORM_2026]
		},
		{
			id: 'spms',
			name: 'Shared Services of the Ministry of Health',
			officialName: 'Serviços Partilhados do Ministério da Saúde, E.P.E.',
			acronym: 'SPMS',
			kind: 'agency',
			level: 'national',
			founded: '2010',
			seat: 'Lisbon',
			url: 'https://www.spms.min-saude.pt/',
			summary:
				'Public enterprise providing IT, central purchasing and shared services to the SNS, including the SNS 24 line and app.',
			responsibilities: [
				'SNS information systems and electronic prescriptions',
				'Central procurement for SNS bodies',
				'SNS 24 contact centre and digital services'
			],
			obligations: [
				'Public enterprise regime (E.P.E.)',
				'Under the Ministries of Health and Finance'
			],
			accountableTo: ['ministry-health'],
			overlaps: [],
			sources: ['https://www.spms.min-saude.pt/', 'https://www.sns24.gov.pt/']
		},
		{
			id: 'dgs',
			name: 'Directorate-General of Health',
			officialName: 'Direção-Geral da Saúde',
			acronym: 'DGS',
			kind: 'agency',
			level: 'national',
			founded: '1899 (as Direção-Geral de Saúde e Beneficência Pública)',
			seat: 'Lisbon',
			url: 'https://www.dgs.pt/',
			summary:
				'National public health authority: issues clinical norms, runs the vaccination programme and disease reporting, home of the Director-General of Health.',
			responsibilities: [
				'National Health Plan and National Vaccination Programme',
				'Clinical guidelines (normas) for the health system',
				'Disease notification (SINAVE) and IHR National Focal Point'
			],
			obligations: ['Ministry of Health organic law', 'International Health Regulations'],
			accountableTo: ['ministry-health'],
			overlaps: [
				{
					with: 'insa',
					note: 'DGS decides public-health measures, INSA provides the lab and epidemiology evidence; a merger into one public health agency was reported as planned in Oct 2026.'
				}
			],
			sources: ['https://www.dgs.pt/', REFORM_2026]
		},
		{
			id: 'infarmed',
			name: 'National Authority of Medicines and Health Products',
			officialName: 'INFARMED - Autoridade Nacional do Medicamento e Produtos de Saúde, I.P.',
			acronym: 'Infarmed',
			kind: 'agency',
			level: 'national',
			founded: '1993',
			seat: 'Lisbon',
			url: 'https://www.infarmed.pt/',
			summary:
				'Medicines and medical-devices regulator; also decides prices and SNS reimbursement of medicines.',
			responsibilities: [
				'National marketing authorisations and inspection of manufacturers and pharmacies',
				'Health technology assessment (SiNATS) for SNS pricing and reimbursement',
				'Pharmacovigilance and supply monitoring'
			],
			obligations: [
				'Decreto-Lei 46/2012 (orgânica)',
				'Decreto-Lei 97/2015 (SiNATS)',
				'EU medicines law'
			],
			accountableTo: ['ministry-health'],
			overlaps: [
				{
					with: 'ema',
					note: 'EU-wide vs national authorisation; Infarmed experts also act as rapporteurs in EMA committees.'
				}
			],
			sources: [
				'https://www.infarmed.pt/',
				'https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2012-108117387'
			]
		},
		{
			id: 'ers',
			name: 'Health Regulatory Authority',
			officialName: 'Entidade Reguladora da Saúde',
			acronym: 'ERS',
			kind: 'agency',
			level: 'national',
			founded: '2003',
			seat: 'Porto',
			url: 'https://www.ers.pt/',
			summary:
				'Independent regulator of all health-care providers, public, private and social: access, quality, patient rights and complaints.',
			responsibilities: [
				'Registers and licenses health establishments',
				'Handles complaints and the complaints book for health providers',
				'Enforces patient rights and fair access to the SNS'
			],
			obligations: [
				'Statutes: Decreto-Lei 126/2014',
				'Framework law for independent regulators (Lei 67/2013)'
			],
			accountableTo: ['assembleia-da-republica (annual report, hearings)'],
			overlaps: [
				{
					with: 'ordem-dos-medicos',
					note: 'ERS judges the provider, the Ordem the individual doctor; one complaint can go to both.'
				},
				{
					with: 'igas',
					note: 'Both inspect; ERS regulates all providers independently, IGAS inspects bodies under the Ministry of Health.'
				}
			],
			sources: [
				'https://www.ers.pt/',
				'https://diariodarepublica.pt/dr/detalhe/decreto-lei/126-2014-56304800'
			]
		},
		{
			id: 'insa',
			name: 'National Health Institute Doutor Ricardo Jorge',
			officialName: 'Instituto Nacional de Saúde Doutor Ricardo Jorge, I.P.',
			acronym: 'INSA',
			kind: 'agency',
			level: 'national',
			founded: '1899',
			seat: 'Lisbon',
			url: 'https://www.insa.min-saude.pt/',
			summary:
				'National public health laboratory and research institute; reference lab for infectious diseases and genetics.',
			responsibilities: [
				'National reference laboratory (including the National Influenza Centre)',
				'Epidemiological surveillance and genomic sequencing',
				'Food and nutrition safety research'
			],
			obligations: ['Public institute under the Ministry of Health'],
			accountableTo: ['ministry-health'],
			overlaps: [
				{
					with: 'dgs',
					note: 'Evidence (INSA) vs public-health authority (DGS); merger reported as planned in Oct 2026.'
				}
			],
			sources: ['https://www.insa.min-saude.pt/', REFORM_2026]
		},
		{
			id: 'inem',
			name: 'National Institute for Medical Emergencies',
			officialName: 'Instituto Nacional de Emergência Médica, I.P.',
			acronym: 'INEM',
			kind: 'agency',
			level: 'national',
			founded: '1981',
			seat: 'Lisbon',
			url: 'https://www.inem.pt/',
			summary:
				'Runs pre-hospital emergency care: answers medical 112 calls in its CODU centres and dispatches ambulances and medical teams.',
			responsibilities: [
				'Medical emergency call centres (CODU)',
				'Emergency vehicles and helicopters, with fire brigades and Red Cross',
				'New organic law approved by the Council of Ministers in May 2026'
			],
			obligations: ['Public institute under the Ministry of Health'],
			accountableTo: ['ministry-health'],
			overlaps: [],
			sources: [
				'https://www.inem.pt/',
				'https://eco.sapo.pt/2026/05/07/conselho-de-ministros-aprova-nova-lei-organica-do-inem/'
			]
		},
		{
			id: 'igas',
			name: 'Inspectorate-General of Health Activities',
			officialName: 'Inspeção-Geral das Atividades em Saúde',
			acronym: 'IGAS',
			kind: 'agency',
			level: 'national',
			seat: 'Lisbon',
			url: 'https://www.igas.min-saude.pt/',
			summary:
				'Inspectorate of the Ministry of Health: audits and disciplinary inquiries in SNS bodies.',
			responsibilities: [
				'Inspections and audits of SNS and ministry bodies',
				'Disciplinary inquiries; reports possible crimes to prosecutors'
			],
			obligations: ['Ministry of Health organic law'],
			accountableTo: ['ministry-health'],
			overlaps: [
				{
					with: 'ers',
					note: 'IGAS inspects the state side; ERS regulates every provider.'
				}
			],
			sources: ['https://www.igas.min-saude.pt/']
		},
		{
			id: 'ordem-dos-medicos',
			name: 'Portuguese Medical Association',
			officialName: 'Ordem dos Médicos',
			acronym: 'OM',
			kind: 'agency',
			level: 'national',
			founded: '1938',
			seat: 'Lisbon',
			url: 'https://ordemdosmedicos.pt/',
			summary:
				'Public professional association of doctors: registration, ethics code and discipline, and specialist titles.',
			responsibilities: [
				'Registers doctors; no practice without membership',
				'Code of ethics and disciplinary proceedings',
				'Specialist colleges and accreditation of training posts'
			],
			obligations: [
				'Statute: Lei 117/2015 (amended)',
				'General regime for public professional associations (Lei 2/2013, amended by Lei 12/2023)'
			],
			accountableTo: ['ministry-health (legality oversight)', 'Administrative courts'],
			overlaps: [
				{
					with: 'ers',
					note: 'Discipline of the doctor (Ordem) vs regulation of the provider (ERS).'
				}
			],
			sources: [
				'https://ordemdosmedicos.pt/',
				'https://diariodarepublica.pt/dr/detalhe/lei/117-2015-70139953'
			]
		},
		{
			id: 'ordem-dos-farmaceuticos',
			name: 'Portuguese Pharmaceutical Society',
			officialName: 'Ordem dos Farmacêuticos',
			acronym: 'OF',
			kind: 'agency',
			level: 'national',
			founded: '1972',
			seat: 'Lisbon',
			url: 'https://www.ordemfarmaceuticos.pt/',
			summary:
				'Public professional association of pharmacists: registration, ethics and discipline.',
			responsibilities: [
				'Registers pharmacists',
				'Professional standards for community and hospital pharmacy',
				'Disciplinary proceedings'
			],
			obligations: [
				'Statute: Lei 131/2015 (amended)',
				'Lei 2/2013 (public professional associations)'
			],
			accountableTo: ['ministry-health (legality oversight)'],
			overlaps: [
				{
					with: 'infarmed',
					note: 'Infarmed licenses and inspects pharmacies; the Ordem disciplines pharmacists.'
				}
			],
			sources: [
				'https://www.ordemfarmaceuticos.pt/',
				'https://diariodarepublica.pt/dr/detalhe/lei/131-2015-70186240'
			]
		},
		{
			id: 'ordem-dos-enfermeiros',
			name: 'Portuguese Nursing Council',
			officialName: 'Ordem dos Enfermeiros',
			acronym: 'OE',
			kind: 'agency',
			level: 'national',
			founded: '1998',
			seat: 'Lisbon',
			url: 'https://www.ordemenfermeiros.pt/',
			summary:
				'Public professional association of nurses: registration, ethics, discipline and specialist titles.',
			responsibilities: [
				'Registers nurses',
				'Code of ethics and disciplinary proceedings',
				'Nursing specialist titles'
			],
			obligations: [
				'Statute: Lei 156/2015 (amended)',
				'Lei 2/2013 (public professional associations)'
			],
			accountableTo: ['ministry-health (legality oversight)'],
			overlaps: [],
			sources: [
				'https://www.ordemenfermeiros.pt/',
				'https://diariodarepublica.pt/dr/detalhe/lei/156-2015-70309896'
			]
		},
		{
			id: 'ombudsman',
			name: 'Ombudsman',
			officialName: 'Provedor de Justiça',
			kind: 'agency',
			level: 'national',
			founded: '1975',
			seat: 'Lisbon',
			url: 'https://www.provedor-jus.pt/',
			summary:
				'Independent body handling free complaints against public administration, SNS bodies included; recommendations are non-binding.',
			responsibilities: [
				'Investigates complaints against SNS bodies and the ministry',
				'Issues non-binding recommendations'
			],
			obligations: ['Constitution (CRP) art. 23', 'Lei 9/91 (Estatuto)', 'Annual report to AR'],
			accountableTo: ['assembleia-da-republica'],
			overlaps: [
				{
					with: 'ers',
					note: 'Both take complaints about SNS care: ERS as the binding sector regulator, the Ombudsman on any public body, without binding powers.'
				}
			],
			sources: [
				'https://www.provedor-jus.pt/',
				'https://www.provedor-jus.pt/en/who-we-are/the-ombudsperson/'
			]
		},
		{
			id: 'apifarma',
			name: 'Portuguese Pharmaceutical Industry Association',
			officialName: 'Associação Portuguesa da Indústria Farmacêutica',
			acronym: 'APIFARMA',
			kind: 'nonprofit',
			level: 'national',
			seat: 'Lisbon',
			url: 'https://www.apifarma.pt/',
			summary:
				'Trade association of pharmaceutical companies in Portugal; negotiates spending agreements with the state.',
			responsibilities: [
				"Represents the industry's interests to the Government and Infarmed",
				'Signs agreements with the state on public spending on medicines',
				'Code of conduct for its members'
			],
			obligations: ['Private association law', 'Member of EFPIA'],
			accountableTo: ['Member companies'],
			overlaps: [],
			sources: ['https://www.apifarma.pt/']
		}
	],
	relations: [
		// Global
		{
			from: 'world-health-assembly',
			to: 'who',
			kind: 'oversees',
			label: 'sets policy and budget',
			detail: 'Decision-making body of WHO; appoints the Director-General and adopts the budget.',
			sources: ['https://www.who.int/about/governance/world-health-assembly']
		},
		{
			from: 'world-health-assembly',
			to: 'who',
			kind: 'appoints',
			label: 'appoints Director-General',
			detail: 'On the nomination of the Executive Board.',
			sources: ['https://www.who.int/about/governance/constitution']
		},
		{
			from: 'who-europe',
			to: 'who',
			kind: 'part-of',
			label: 'regional office',
			detail: 'One of six WHO regional offices.',
			sources: ['https://www.who.int/europe/about-us/about-who-europe']
		},
		{
			from: 'portugal-government',
			to: 'who',
			kind: 'member-of',
			label: 'member state',
			detail: 'Portugal votes in the World Health Assembly and pays assessed contributions.',
			sources: ['https://www.who.int/countries/prt']
		},
		{
			from: 'portugal-government',
			to: 'who-europe',
			kind: 'member-of',
			label: 'European Region',
			detail: 'Portugal sits in the WHO Regional Committee for Europe.',
			sources: ['https://www.who.int/europe/about-us/governance/regional-committee']
		},
		{
			from: 'portugal-government',
			to: 'world-health-assembly',
			kind: 'member-of',
			label: 'delegation',
			detail: 'Each member state sends a delegation, usually led by its health minister.',
			sources: ['https://www.who.int/about/governance/world-health-assembly']
		},
		{
			from: 'who',
			to: 'gavi',
			kind: 'partners',
			label: 'core partner, Board seat',
			detail: 'WHO holds a permanent Gavi Board seat and sets the vaccine norms Gavi relies on.',
			sources: ['https://www.gavi.org/our-alliance/governance/gavi-board']
		},
		{
			from: 'who',
			to: 'global-fund',
			kind: 'partners',
			label: 'technical partner',
			detail: 'WHO guidelines shape the programmes the Global Fund finances.',
			sources: ['https://www.theglobalfund.org/en/board/']
		},
		{
			from: 'who',
			to: 'cepi',
			kind: 'partners',
			label: 'priority pathogens',
			detail: 'CEPI works from WHO-identified priority pathogens.',
			sources: ['https://cepi.net/about-cepi']
		},
		{
			from: 'who',
			to: 'ich',
			kind: 'partners',
			label: 'observer',
			detail: 'WHO is an ICH observer.',
			sources: ['https://www.ich.org/page/members-observers']
		},
		{
			from: 'gavi',
			to: 'global-fund',
			kind: 'partners',
			label: 'joint health-system grants',
			detail: 'The two coordinate health-system support in countries where both invest.',
			sources: ['https://www.gavi.org/our-alliance/about']
		},
		{
			from: 'european-commission',
			to: 'gavi',
			kind: 'funds',
			label: 'pledged €360 million',
			detail:
				'The Commission pledged €360 million at the Gavi pledging summit it co-hosted in Brussels on 25 June 2025.',
			sources: [
				'https://commission.europa.eu/topics/public-health/advancing-global-health-gavi-pledging-summit_en'
			]
		},
		{
			from: 'european-commission',
			to: 'global-fund',
			kind: 'funds',
			label: 'donor',
			detail: 'The Commission pledges to each Global Fund replenishment.',
			sources: ['https://www.theglobalfund.org/en/government/']
		},
		{
			from: 'european-commission',
			to: 'cepi',
			kind: 'funds',
			label: 'investor',
			detail: 'The EU funds CEPI through its research programmes.',
			sources: ['https://cepi.net/cepi-board']
		},
		{
			from: 'european-commission',
			to: 'who',
			kind: 'funds',
			label: 'voluntary contributions',
			detail: 'The EU is among the larger voluntary funders of WHO programmes.',
			sources: ['https://www.who.int/about/funding/contributors/european-union']
		},
		{
			from: 'european-commission',
			to: 'ich',
			kind: 'member-of',
			label: 'founding regulatory member',
			detail:
				'The EU (Commission, with EMA providing experts) is a founding ICH regulatory member.',
			sources: ['https://www.ich.org/page/members-observers']
		},
		{
			from: 'ema',
			to: 'ich',
			kind: 'implements',
			label: 'adopts ICH guidelines',
			detail: 'ICH guidelines become EU scientific guidelines through EMA.',
			sources: [
				'https://www.ema.europa.eu/en/human-regulatory-overview/research-development/scientific-guidelines/ich-guidelines'
			]
		},
		{
			from: 'ema',
			to: 'who',
			kind: 'partners',
			label: 'regulatory cooperation',
			detail:
				'EMA and WHO cooperate on medicines evaluation and on opinions for medicines used outside the EU (EU-M4all).',
			sources: [
				'https://www.ema.europa.eu/en/partners-networks/international-activities/multilateral-coalitions-initiatives/world-health-organization-who'
			]
		},
		{
			from: 'ecdc',
			to: 'who-europe',
			kind: 'partners',
			label: 'joint surveillance',
			detail:
				'ECDC and WHO/Europe run joint European surveillance and reports (e.g. tuberculosis, HIV); they renewed their cooperation agreement on 29 Jan 2026.',
			sources: [
				'https://www.ecdc.europa.eu/en/news-events/ecdc-and-whoeurope-renew-joint-commitment-strengthen-european-health-security-and'
			]
		},
		{
			from: 'dgs',
			to: 'who',
			kind: 'implements',
			label: 'IHR National Focal Point',
			detail: 'DGS notifies WHO of events under the International Health Regulations.',
			sources: [
				'https://www.who.int/europe/news-room/photo-stories/item/meet-the-disease-detectives--the-international-health-regulations-focal-points-protecting-our-region-from-health-threats',
				'https://www.dgs.pt/'
			]
		},
		{
			from: 'insa',
			to: 'who',
			kind: 'partners',
			label: 'National Influenza Centre',
			detail:
				"INSA's National Influenza Centre is part of WHO's Global Influenza Surveillance and Response System.",
			sources: ['https://www.insa.min-saude.pt/']
		},

		// EU institutions
		{
			from: 'european-commission',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU institution',
			detail: 'One of the seven EU institutions listed in Art. 13 TEU.',
			sources: ['https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:12016M/TXT']
		},
		{
			from: 'european-parliament',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU institution',
			detail: 'One of the seven EU institutions listed in Art. 13 TEU.',
			sources: ['https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:12016M/TXT']
		},
		{
			from: 'council-of-the-eu',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU institution',
			detail: 'One of the seven EU institutions listed in Art. 13 TEU.',
			sources: ['https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:12016M/TXT']
		},
		{
			from: 'ema',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU agency',
			detail: 'Decentralised EU agency.',
			sources: [EU_BODIES]
		},
		{
			from: 'ecdc',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU agency',
			detail: 'Decentralised EU agency.',
			sources: [EU_BODIES]
		},
		{
			from: 'efsa',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU agency',
			detail: 'Decentralised EU agency.',
			sources: [EU_BODIES]
		},
		{
			from: 'dg-sante',
			to: 'european-commission',
			kind: 'part-of',
			label: 'Commission department',
			detail: 'Directorate-General under the Commissioner for Health and Animal Welfare.',
			sources: [
				'https://commission.europa.eu/about/departments-and-executive-agencies/health-and-food-safety_en'
			]
		},
		{
			from: 'hera',
			to: 'european-commission',
			kind: 'part-of',
			label: 'Commission department',
			detail: 'Set up in 2021 as a Commission directorate-general, not a separate agency.',
			sources: ['https://health.ec.europa.eu/health-emergency-preparedness-and-response-hera_en']
		},
		{
			from: 'european-commission',
			to: 'hadea',
			kind: 'oversees',
			label: 'executive agency',
			detail: 'Executive agencies carry out programmes the Commission delegates to them.',
			sources: ['https://hadea.ec.europa.eu']
		},
		{
			from: 'dg-sante',
			to: 'ema',
			kind: 'oversees',
			label: 'parent DG',
			detail:
				'DG SANTE is the partner Commission department for EMA and sits on its Management Board.',
			sources: ['https://www.ema.europa.eu/en/about-us/who-we-are/management-board']
		},
		{
			from: 'dg-sante',
			to: 'ecdc',
			kind: 'oversees',
			label: 'parent DG',
			detail: 'The Commission is represented on the ECDC Management Board.',
			sources: [
				'https://www.ecdc.europa.eu/en/about-us/who-we-are/governance/management-board/management-board-composition'
			]
		},
		{
			from: 'dg-sante',
			to: 'efsa',
			kind: 'oversees',
			label: 'parent DG',
			detail:
				'The Commission sits on the EFSA Management Board and manages the risks EFSA assesses.',
			sources: ['https://www.efsa.europa.eu/en/about/about-efsa']
		},
		{
			from: 'dg-sante',
			to: 'hera',
			kind: 'partners',
			label: 'health policy and crisis',
			detail: 'DG SANTE drafts health law; HERA handles emergency countermeasures.',
			sources: ['https://health.ec.europa.eu/health-emergency-preparedness-and-response-hera_en']
		},
		{
			from: 'dg-sante',
			to: 'eu4health',
			kind: 'oversees',
			label: 'programme owner',
			detail: 'DG SANTE sets the EU4Health annual work programmes adopted by the Commission.',
			sources: [
				'https://health.ec.europa.eu/funding/eu4health-programme-2021-2027-vision-healthier-european-union_en'
			]
		},
		{
			from: 'european-parliament',
			to: 'eu4health',
			kind: 'funds',
			label: 'adopts programme and budget',
			detail: 'EU4Health was adopted by Parliament and Council (Regulation 2021/522).',
			sources: ['https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32021R0522']
		},
		{
			from: 'council-of-the-eu',
			to: 'eu4health',
			kind: 'funds',
			label: 'adopts programme and budget',
			detail: 'EU4Health was adopted by Parliament and Council (Regulation 2021/522).',
			sources: ['https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32021R0522']
		},
		{
			from: 'hadea',
			to: 'eu4health',
			kind: 'implements',
			label: 'runs calls and grants',
			detail: 'HaDEA manages most EU4Health calls for proposals and tenders.',
			sources: ['https://hadea.ec.europa.eu/programmes/eu4health_en']
		},
		{
			from: 'hera',
			to: 'eu4health',
			kind: 'implements',
			label: 'crisis-preparedness strand',
			detail: "EU4Health funds part of HERA's stockpiling and preparedness actions.",
			sources: [
				'https://health.ec.europa.eu/funding/eu4health-programme-2021-2027-vision-healthier-european-union_en'
			]
		},
		{
			from: 'european-parliament',
			to: 'ema',
			kind: 'oversees',
			label: 'hearings and discharge',
			detail:
				'Parliament hears the candidate Executive Director and grants budget discharge to EMA.',
			sources: [
				'https://www.ema.europa.eu/en/about-us/who-we-are/management-board',
				'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32004R0726'
			]
		},
		{
			from: 'european-parliament',
			to: 'ecdc',
			kind: 'oversees',
			label: 'board members and discharge',
			detail: 'Parliament appoints two members of the ECDC Management Board and grants discharge.',
			sources: ['https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022R2370']
		},
		{
			from: 'european-parliament',
			to: 'european-commission',
			kind: 'oversees',
			label: 'scrutiny and censure',
			detail: 'Parliament can censure the Commission and questions the Health Commissioner.',
			sources: ['https://www.europarl.europa.eu/about-parliament/en/powers-and-procedures']
		},
		{
			from: 'ema',
			to: 'european-commission',
			kind: 'supplies',
			label: 'opinions for authorisation',
			detail:
				'EMA committees give scientific opinions; the Commission issues the legally binding marketing authorisation, usually within 67 days.',
			sources: ['https://www.ema.europa.eu/en/about-us/what-we-do/authorisation-medicines']
		},
		{
			from: 'hma',
			to: 'ema',
			kind: 'partners',
			label: 'European medicines regulatory network',
			detail:
				'National agencies (HMA), EMA and the Commission form one network and share a strategy.',
			sources: [
				'https://www.ema.europa.eu/en/about-us/how-we-work/european-medicines-regulatory-network'
			]
		},
		{
			from: 'infarmed',
			to: 'hma',
			kind: 'member-of',
			label: 'national agency',
			detail: 'Infarmed is the Portuguese member of the Heads of Medicines Agencies.',
			sources: ['https://www.hma.eu/about-hma.html']
		},
		{
			from: 'infarmed',
			to: 'ema',
			kind: 'partners',
			label: 'committee members and rapporteurs',
			detail: 'Infarmed experts sit on EMA committees and assess applications as rapporteurs.',
			sources: [
				'https://www.ema.europa.eu/en/about-us/how-we-work/european-medicines-regulatory-network'
			]
		},
		{
			from: 'infarmed',
			to: 'european-commission',
			kind: 'partners',
			label: 'EU health technology assessment',
			detail:
				'Since January 2025 joint clinical assessments are prepared by the Member State Coordination Group on HTA; national bodies still decide price and reimbursement.',
			sources: [
				'https://health.ec.europa.eu/health-technology-assessment/regulation-health-technology-assessment_en',
				'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32021R2282',
				'https://health.ec.europa.eu/health-technology-assessment/implementation-regulation-health-technology-assessment/joint-clinical-assessments_en'
			]
		},
		{
			from: 'efsa',
			to: 'ecdc',
			kind: 'partners',
			label: 'zoonoses and food outbreaks',
			detail:
				'EFSA and ECDC publish the joint One Health zoonoses report and investigate foodborne outbreaks together.',
			sources: ['https://www.efsa.europa.eu/en/about/about-efsa']
		},
		{
			from: 'ema',
			to: 'ecdc',
			kind: 'partners',
			label: 'vaccines and resistance',
			detail: 'Cooperate on vaccine monitoring and antimicrobial resistance.',
			sources: ['https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022R2370']
		},
		{
			from: 'efsa',
			to: 'ema',
			kind: 'partners',
			label: 'antimicrobial resistance',
			detail: 'EFSA, EMA and ECDC issue joint analyses of antimicrobial use and resistance.',
			sources: ['https://www.efsa.europa.eu/en/about/about-efsa']
		},
		{
			from: 'hera',
			to: 'ecdc',
			kind: 'partners',
			label: 'threat assessment',
			detail: 'ECDC assesses threats; HERA plans countermeasures.',
			sources: ['https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022R2371']
		},
		{
			from: 'hera',
			to: 'ema',
			kind: 'partners',
			label: 'shortages and crisis products',
			detail: 'HERA and EMA work together on critical medicines and countermeasure shortages.',
			sources: ['https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32022R0123']
		},
		{
			from: 'dgs',
			to: 'ecdc',
			kind: 'partners',
			label: 'national coordinating body',
			detail: 'Member states report notifiable diseases to ECDC and sit on its Advisory Forum.',
			sources: ['https://www.ecdc.europa.eu/en/about-ecdc']
		},
		{
			from: 'insa',
			to: 'ecdc',
			kind: 'partners',
			label: 'lab networks',
			detail: 'National reference laboratories feed ECDC surveillance networks.',
			sources: ['https://www.insa.min-saude.pt/']
		},
		{
			from: 'ministry-health',
			to: 'council-of-the-eu',
			kind: 'member-of',
			label: 'EPSCO health ministers',
			detail: 'The Health Minister represents Portugal when EPSCO meets on health.',
			sources: ['https://www.consilium.europa.eu/en/council-eu/configurations/epsco/']
		},
		{
			from: 'european-union',
			to: 'portugal-government',
			kind: 'regulates',
			label: 'medicines and cross-border threats law',
			detail:
				'EU law binds Portugal on medicines and health threats; running the SNS stays national (Art. 168(7) TFEU).',
			sources: [TFEU]
		},

		// Portugal
		{
			from: 'ministry-health',
			to: 'portugal-government',
			kind: 'part-of',
			label: 'ministry',
			detail: 'One of the ministries of the XXV Government.',
			sources: [GOV_HEALTH]
		},
		{
			from: 'assembleia-da-republica',
			to: 'portugal-government',
			kind: 'oversees',
			label: 'political responsibility',
			detail: 'The Government answers to Parliament, which can censure it.',
			sources: ['https://www.parlamento.pt/Legislacao/Paginas/ConstituicaoRepublicaPortuguesa.aspx']
		},
		{
			from: 'assembleia-da-republica',
			to: 'sns',
			kind: 'funds',
			label: 'state budget',
			detail: 'The SNS is funded mainly by the state budget voted by Parliament.',
			sources: [LEI_BASES]
		},
		{
			from: 'assembleia-da-republica',
			to: 'ers',
			kind: 'oversees',
			label: 'reports and hearings',
			detail: 'Independent regulators report to and are heard by Parliament.',
			sources: ['https://diariodarepublica.pt/dr/detalhe/decreto-lei/126-2014-56304800']
		},
		{
			from: 'assembleia-da-republica',
			to: 'ordem-dos-medicos',
			kind: 'regulates',
			label: 'sets its statute by law',
			detail: 'The statutes of public professional associations are approved by law of Parliament.',
			sources: ['https://diariodarepublica.pt/dr/detalhe/lei/117-2015-70139953']
		},
		{
			from: 'assembleia-da-republica',
			to: 'ordem-dos-enfermeiros',
			kind: 'regulates',
			label: 'sets its statute by law',
			detail: 'Statute approved by Lei 156/2015, as amended.',
			sources: [
				'https://www.ordemenfermeiros.pt/',
				'https://diariodarepublica.pt/dr/detalhe/lei/156-2015-70309896'
			]
		},
		{
			from: 'assembleia-da-republica',
			to: 'ordem-dos-farmaceuticos',
			kind: 'regulates',
			label: 'sets its statute by law',
			detail: 'Statute approved by Lei 131/2015, as amended.',
			sources: [
				'https://www.ordemfarmaceuticos.pt/',
				'https://diariodarepublica.pt/dr/detalhe/lei/131-2015-70186240'
			]
		},
		{
			from: 'assembleia-da-republica',
			to: 'ombudsman',
			kind: 'appoints',
			label: 'elects Ombudsman',
			detail: 'The Ombudsman is elected by two-thirds of AR deputies and reports to it annually.',
			sources: ['https://www.provedor-jus.pt/']
		},
		{
			from: 'portugal-government',
			to: 'ers',
			kind: 'appoints',
			label: 'appoints board',
			detail:
				'The Government appoints the ERS board after a parliamentary hearing, for a single six-year term.',
			sources: ['https://diariodarepublica.pt/dr/detalhe/decreto-lei/126-2014-56304800']
		},
		{
			from: 'ministry-health',
			to: 'sns',
			kind: 'oversees',
			label: 'runs health policy',
			detail: 'The Minister of Health is responsible for the SNS.',
			sources: [LEI_BASES, ESTATUTO_SNS]
		},
		{
			from: 'ministry-health',
			to: 'de-sns',
			kind: 'oversees',
			label: 'supervision',
			detail: 'DE-SNS is a public institute under the Minister of Health.',
			sources: ['https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2022-201414031']
		},
		{
			from: 'ministry-health',
			to: 'acss',
			kind: 'oversees',
			label: 'supervision',
			detail: 'Public institute under the Minister of Health.',
			sources: ['https://www.acss.min-saude.pt/']
		},
		{
			from: 'ministry-health',
			to: 'spms',
			kind: 'oversees',
			label: 'supervision',
			detail: 'Public enterprise under the Ministry of Health.',
			sources: ['https://www.spms.min-saude.pt/']
		},
		{
			from: 'ministry-health',
			to: 'dgs',
			kind: 'oversees',
			label: 'directorate-general',
			detail: 'Directorate-general of the Ministry of Health.',
			sources: ['https://www.dgs.pt/']
		},
		{
			from: 'ministry-health',
			to: 'infarmed',
			kind: 'oversees',
			label: 'supervision',
			detail: 'Special-regime public institute under the Minister of Health.',
			sources: ['https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2012-108117387']
		},
		{
			from: 'ministry-health',
			to: 'insa',
			kind: 'oversees',
			label: 'supervision',
			detail: 'Public institute under the Minister of Health.',
			sources: ['https://www.insa.min-saude.pt/']
		},
		{
			from: 'ministry-health',
			to: 'inem',
			kind: 'oversees',
			label: 'supervision',
			detail: 'Public institute under the Minister of Health; new organic law approved May 2026.',
			sources: [
				'https://www.inem.pt/',
				'https://eco.sapo.pt/2026/05/07/conselho-de-ministros-aprova-nova-lei-organica-do-inem/'
			]
		},
		{
			from: 'ministry-health',
			to: 'igas',
			kind: 'oversees',
			label: 'inspectorate',
			detail: "The ministry's own inspectorate.",
			sources: ['https://www.igas.min-saude.pt/']
		},
		{
			from: 'ministry-health',
			to: 'ordem-dos-medicos',
			kind: 'oversees',
			label: 'legality oversight',
			detail:
				'Public professional associations are under administrative oversight of the sector minister, limited to legality.',
			sources: ['https://diariodarepublica.pt/dr/detalhe/lei/117-2015-70139953']
		},
		{
			from: 'ministry-health',
			to: 'ordem-dos-enfermeiros',
			kind: 'oversees',
			label: 'legality oversight',
			detail: 'Administrative oversight limited to legality.',
			sources: [
				'https://www.ordemenfermeiros.pt/',
				'https://diariodarepublica.pt/dr/detalhe/lei/156-2015-70309896'
			]
		},
		{
			from: 'ministry-health',
			to: 'ordem-dos-farmaceuticos',
			kind: 'oversees',
			label: 'legality oversight',
			detail: 'Administrative oversight limited to legality.',
			sources: [
				'https://www.ordemfarmaceuticos.pt/',
				'https://diariodarepublica.pt/dr/detalhe/lei/131-2015-70186240'
			]
		},
		{
			from: 'de-sns',
			to: 'sns',
			kind: 'part-of',
			label: 'runs the network',
			detail: 'DE-SNS coordinates the SNS response and its providers.',
			sources: [ESTATUTO_SNS]
		},
		{
			from: 'ulss',
			to: 'sns',
			kind: 'part-of',
			label: 'SNS providers',
			detail: 'Since January 2024 nearly all SNS hospitals and health centres are grouped in ULS.',
			sources: [DL_ULS]
		},
		{
			from: 'inem',
			to: 'sns',
			kind: 'part-of',
			label: 'pre-hospital emergency',
			detail: "INEM coordinates the SNS's integrated medical emergency system.",
			sources: ['https://www.inem.pt/']
		},
		{
			from: 'de-sns',
			to: 'ulss',
			kind: 'oversees',
			label: 'coordinates, designates boards',
			detail: 'DE-SNS coordinates the ULS and designates their management bodies.',
			sources: [ESTATUTO_SNS, 'https://diariodarepublica.pt/dr/detalhe/despacho/530-2025-902932747']
		},
		{
			from: 'acss',
			to: 'ulss',
			kind: 'funds',
			label: 'contracts and pays',
			detail: 'ULS are paid under contratos-programa managed by ACSS.',
			sources: ['https://www.acss.min-saude.pt/']
		},
		{
			from: 'acss',
			to: 'de-sns',
			kind: 'partners',
			label: 'money and contracts vs care delivery',
			detail:
				'ACSS holds the money and contracts; DE-SNS organises the care. Merger planned per Oct 2026 press reports.',
			sources: [REFORM_2026]
		},
		{
			from: 'spms',
			to: 'ulss',
			kind: 'supplies',
			label: 'IT and central purchasing',
			detail: 'SPMS runs SNS information systems and central procurement.',
			sources: ['https://www.spms.min-saude.pt/']
		},
		{
			from: 'spms',
			to: 'sns',
			kind: 'supplies',
			label: 'SNS 24 line and app',
			detail: 'The SNS 24 contact centre (808 24 24 24) and app are run by SPMS.',
			sources: ['https://www.sns24.gov.pt/']
		},
		{
			from: 'inem',
			to: 'ulss',
			kind: 'partners',
			label: 'brings patients to A&E',
			detail: 'INEM teams take patients to SNS emergency departments.',
			sources: ['https://www.inem.pt/']
		},
		{
			from: 'dgs',
			to: 'ulss',
			kind: 'regulates',
			label: 'clinical norms, vaccination',
			detail:
				'DGS issues clinical guidelines and runs the national vaccination programme delivered by health centres.',
			sources: ['https://www.dgs.pt/']
		},
		{
			from: 'insa',
			to: 'dgs',
			kind: 'supplies',
			label: 'lab and surveillance data',
			detail: 'INSA provides reference-lab results and epidemiology to the health authority.',
			sources: ['https://www.insa.min-saude.pt/']
		},
		{
			from: 'ers',
			to: 'ulss',
			kind: 'regulates',
			label: 'access, quality, complaints',
			detail: 'ERS regulates all providers, SNS ones included, and can issue binding instructions.',
			sources: [
				'https://www.ers.pt/',
				'https://diariodarepublica.pt/dr/detalhe/decreto-lei/126-2014-56304800'
			]
		},
		{
			from: 'igas',
			to: 'ulss',
			kind: 'oversees',
			label: 'inspects',
			detail: 'IGAS audits and inspects SNS bodies.',
			sources: ['https://www.igas.min-saude.pt/']
		},
		{
			from: 'ombudsman',
			to: 'ulss',
			kind: 'oversees',
			label: 'complaints',
			detail: 'Takes complaints about SNS bodies; recommendations are non-binding.',
			sources: ['https://www.provedor-jus.pt/']
		},
		{
			from: 'ordem-dos-medicos',
			to: 'ulss',
			kind: 'regulates',
			label: 'accredits training posts',
			detail: 'The Ordem recognises which services can train specialists (idoneidade formativa).',
			sources: ['https://ordemdosmedicos.pt/']
		},
		{
			from: 'ordem-dos-enfermeiros',
			to: 'ulss',
			kind: 'regulates',
			label: 'nursing practice standards',
			detail: 'Sets professional standards for nurses working in SNS units.',
			sources: ['https://www.ordemenfermeiros.pt/']
		},
		{
			from: 'infarmed',
			to: 'sns',
			kind: 'supplies',
			label: 'reimbursement decisions',
			detail: 'Infarmed assesses medicines (SiNATS) and decides their price and SNS reimbursement.',
			sources: ['https://www.infarmed.pt/']
		},
		{
			from: 'infarmed',
			to: 'ordem-dos-farmaceuticos',
			kind: 'partners',
			label: 'pharmacy licensing vs professional discipline',
			detail: 'Infarmed licenses and inspects pharmacies; the Ordem regulates pharmacists.',
			sources: ['https://www.infarmed.pt/', 'https://www.ordemfarmaceuticos.pt/']
		},
		{
			from: 'portugal-government',
			to: 'de-sns',
			kind: 'appoints',
			label: 'appoints executive director',
			detail:
				'The executive director is appointed by Council of Ministers resolution (Decreto-Lei 61/2022, annex I, art. 5(2)).',
			sources: ['https://diariodarepublica.pt/dr/legislacao-consolidada/decreto-lei/2022-201414031']
		},
		{
			from: 'european-commission',
			to: 'who-europe',
			kind: 'funds',
			label: 'largest voluntary contributor',
			detail: 'The Commission is the largest voluntary funder of WHO/Europe.',
			sources: [
				'https://www.who.int/europe/about-us/partnerships/the-eu-and-who-partners-for-global-health/partners-for-global-health'
			]
		},
		{
			from: 'ordem-dos-medicos',
			to: 'acss',
			kind: 'partners',
			label: 'specialist training places',
			detail:
				'ACSS publishes the medical internship vacancies, within the training capacities the Ordem recognises.',
			sources: ['https://www.acss.min-saude.pt/', 'https://ordemdosmedicos.pt/']
		},
		{
			from: 'apifarma',
			to: 'ministry-health',
			kind: 'partners',
			label: 'medicine-spending agreements',
			detail:
				'The industry association signs agreements with the state on public spending on medicines.',
			sources: ['https://www.apifarma.pt/']
		},
		{
			from: 'apifarma',
			to: 'infarmed',
			kind: 'partners',
			label: 'industry interlocutor',
			detail: 'Represents companies in pricing and reimbursement policy discussions.',
			sources: ['https://www.apifarma.pt/']
		}
	],
	parts: [
		{
			id: 'medicines',
			title: 'Medicines: approval, price and safety',
			ids: [
				'ich',
				'who',
				'ema',
				'hma',
				'european-union',
				'european-commission',
				'dg-sante',
				'european-parliament',
				'council-of-the-eu',
				'hera',
				'efsa',
				'ecdc',
				'infarmed',
				'ministry-health',
				'sns',
				'ordem-dos-farmaceuticos',
				'apifarma'
			]
		},
		{
			id: 'public-health',
			title: 'Public health and epidemics',
			ids: [
				'who',
				'world-health-assembly',
				'who-europe',
				'gavi',
				'global-fund',
				'cepi',
				'european-union',
				'european-commission',
				'dg-sante',
				'hera',
				'ecdc',
				'efsa',
				'ema',
				'eu4health',
				'hadea',
				'european-parliament',
				'council-of-the-eu',
				'portugal-government',
				'ministry-health',
				'dgs',
				'insa'
			]
		},
		{
			id: 'care',
			title: 'Care in Portugal: the SNS and the professions',
			ids: [
				'portugal-government',
				'assembleia-da-republica',
				'ministry-health',
				'sns',
				'de-sns',
				'ulss',
				'acss',
				'spms',
				'inem',
				'dgs',
				'insa',
				'infarmed',
				'ers',
				'igas',
				'ordem-dos-medicos',
				'ordem-dos-enfermeiros',
				'ordem-dos-farmaceuticos',
				'ombudsman'
			]
		}
	],
	routes: [
		{
			id: 'complaint',
			title: 'I want to complain about my care',
			steps: [
				{
					id: 'ulss',
					note: "Start with the hospital or health centre: its citizen's office or the complaints book."
				},
				{
					id: 'ers',
					note: 'The health regulator receives complaints about any provider and can order changes.'
				},
				{
					id: 'ordem-dos-medicos',
					note: "About a doctor's conduct: the Ordem can open disciplinary proceedings."
				},
				{
					id: 'igas',
					note: 'Inspects SNS bodies and runs inquiries into serious failures.'
				},
				{
					id: 'ombudsman',
					note: 'Free complaint about any public body; its recommendations are not binding.'
				}
			]
		},
		{
			id: 'new-medicine',
			title: 'A new medicine reaches Portuguese patients',
			steps: [
				{
					id: 'ema',
					note: 'The company applies; EMA committees assess quality, safety and efficacy.'
				},
				{
					id: 'european-commission',
					note: 'Grants the marketing authorisation, valid in every member state.'
				},
				{
					id: 'infarmed',
					note: 'Assesses value for money and sets the price and SNS reimbursement.'
				},
				{
					id: 'sns',
					note: 'Reimbursed medicines are prescribed and paid for through the SNS.'
				},
				{
					id: 'ordem-dos-farmaceuticos',
					note: 'Pharmacists, regulated by their Ordem, dispense it.'
				}
			]
		},
		{
			id: 'outbreak',
			title: 'An outbreak is detected',
			steps: [
				{
					id: 'insa',
					note: 'The national reference lab confirms cases and sequences the pathogen.'
				},
				{
					id: 'dgs',
					note: 'The health authority decides national measures and notifies the EU and WHO.'
				},
				{
					id: 'ecdc',
					note: 'Assesses the risk for the EU and can send its Health Task Force.'
				},
				{
					id: 'who',
					note: 'Can declare a public health emergency of international concern under the IHR.'
				},
				{
					id: 'hera',
					note: 'Secures vaccines, treatments and stockpiles for the EU.'
				}
			]
		}
	]
};
