import type { Context } from '../types';

const TEU = 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:12016M/TXT';
const EU_BODIES =
	'https://european-union.europa.eu/institutions-law-budget/institutions-and-bodies/types-institutions-and-bodies_en';
const REG_1025 = 'https://eur-lex.europa.eu/eli/reg/2012/1025/oj';
const HARMONISED =
	'https://single-market-economy.ec.europa.eu/single-market/goods/european-standards/harmonised-standards_en';
const WSC = 'https://www.worldstandardscooperation.org/';
const IPQ_CEN =
	'https://www.cencenelec.eu/news-events/news/2023/brief-news/2023-11-17-knowledge-valorisation-campaign/';
const NIS2 = 'https://eur-lex.europa.eu/eli/dir/2022/2555/oj';
const PT_CYBER_REG = 'https://files.diariodarepublica.pt/2s/2026/06/118000000/0003200120.pdf';
const PT_CYBER_LAW =
	'https://www.mlgts.pt/en/knowledge/legal-alerts/Legal-Alert-New-legal-framework-for-cybersecurity-Transposition-of-NIS2-Directive/26435/';

export const internetStandards: Context = {
	id: 'internet-standards',
	title: 'Internet and standards',
	summary:
		"Who runs the internet's names and numbers, who writes its protocols and web standards, the formal standards bodies (ISO, IEC, ITU and Europe's CEN, CENELEC and ETSI), and the EU and Portuguese telecom and cyber regulators.",
	asOf: '2026-12-06',
	institutions: [
		{
			id: 'icann',
			name: 'Internet Corporation for Assigned Names and Numbers',
			acronym: 'ICANN',
			kind: 'nonprofit',
			level: 'global',
			founded: '1998',
			seat: 'Los Angeles',
			url: 'https://www.icann.org',
			summary:
				'Nonprofit that coordinates the global domain-name system and the top of the IP address and protocol registries.',
			responsibilities: [
				'Policy for generic top-level domains (.com, .org, new gTLDs)',
				'Contracts with gTLD registries and accredits registrars',
				'Owns PTI, which performs the IANA functions',
				'Multistakeholder policy through supporting organisations and advisory committees'
			],
			obligations: [
				'ICANN Bylaws (California public-benefit corporation)',
				'Must duly take GAC advice into account, or explain why not',
				'Since the 2016 IANA transition, answerable to the Empowered Community, not the US Government'
			],
			accountableTo: [
				'Empowered Community (its supporting organisations and advisory committees)',
				'Independent Review Process'
			],
			overlaps: [
				{
					with: 'itu',
					note: 'Governments have long debated a bigger ITU role in internet naming; ICANN keeps the DNS, ITU keeps telephone numbering and spectrum.'
				}
			],
			sources: [
				'https://www.icann.org/resources/pages/governance/bylaws-en',
				'https://www.icann.org/stewardship'
			]
		},
		{
			id: 'pti',
			name: 'Public Technical Identifiers (IANA)',
			acronym: 'PTI',
			kind: 'nonprofit',
			level: 'global',
			founded: '2016',
			seat: 'Los Angeles',
			url: 'https://pti.icann.org/',
			summary:
				'ICANN affiliate that performs the IANA functions: the DNS root zone, IP address pools and protocol parameter registries.',
			responsibilities: [
				'Manages changes to the DNS root zone (who runs each top-level domain)',
				'Allocates IPv4, IPv6 and AS-number blocks to the five regional internet registries',
				'Keeps the protocol parameter registries the IETF defines'
			],
			obligations: [
				'IANA naming-function contract with ICANN',
				'Service-level agreements with the IETF (protocols) and the RIRs (numbers)'
			],
			accountableTo: ['icann', 'Customer Standing Committee (ccTLD and gTLD registries)'],
			overlaps: [],
			sources: ['https://pti.icann.org/', 'https://www.iana.org/about']
		},
		{
			id: 'icann-gac',
			name: 'ICANN Governmental Advisory Committee',
			acronym: 'GAC',
			kind: 'intergovernmental',
			level: 'global',
			founded: '1999',
			url: 'https://gac.icann.org/',
			summary:
				'Committee of governments and intergovernmental organisations that advises ICANN on public policy.',
			responsibilities: [
				'Advice to the ICANN Board on public-policy aspects of the DNS',
				'Communiqués after each ICANN meeting (e.g. on DNS abuse and registration data)',
				'Takes part in the Empowered Community'
			],
			obligations: ['ICANN Bylaws (Article 12)', 'GAC Operating Principles'],
			accountableTo: ['Member governments'],
			overlaps: [
				{
					with: 'itu',
					note: 'Both gather governments on internet issues; GAC advises ICANN only, ITU makes treaty-level telecom rules.'
				}
			],
			sources: [
				'https://gac.icann.org/about',
				'https://www.icann.org/resources/pages/governance/bylaws-en'
			]
		},
		{
			id: 'verisign',
			name: 'Verisign',
			kind: 'company',
			level: 'private',
			founded: '1995',
			seat: 'Reston, Virginia',
			url: 'https://www.verisign.com',
			summary:
				'US company that runs the .com and .net registries and maintains the DNS root zone file for ICANN.',
			responsibilities: [
				'Registry operator for .com and .net',
				'Root Zone Maintainer: publishes root-zone changes PTI approves',
				'Operates two of the 13 root server identities (A and J)'
			],
			obligations: [
				'.com Registry Agreement with ICANN',
				'Cooperative Agreement with NTIA (.com wholesale prices)',
				'Root Zone Maintainer Service Agreement with ICANN'
			],
			accountableTo: ['icann', 'ntia'],
			overlaps: [],
			sources: [
				'https://www.verisign.com/en_US/company-information/index.xhtml',
				'https://root-servers.org/',
				'https://www.icann.org/iana_imp_docs/63-root-zone-maintainer-agreement-v-28sep16'
			]
		},
		{
			id: 'ntia',
			name: 'National Telecommunications and Information Administration',
			acronym: 'NTIA',
			kind: 'agency',
			level: 'national',
			founded: '1978',
			seat: 'Washington, D.C.',
			url: 'https://www.ntia.gov',
			summary:
				'US Commerce Department agency that oversaw the IANA functions until 2016 and still holds the .com cooperative agreement.',
			responsibilities: [
				'US policy on the domain-name system and internet governance',
				'Cooperative Agreement with Verisign (.com)',
				'Federal spectrum management'
			],
			obligations: ['NTIA Organization Act', 'US Department of Commerce'],
			accountableTo: ['US Secretary of Commerce', 'US Congress'],
			overlaps: [],
			sources: [
				'https://www.ntia.gov/category/domain-name-system',
				'https://www.ntia.gov/page/verisign-cooperative-agreement'
			]
		},
		{
			id: 'ripe-ncc',
			name: 'RIPE Network Coordination Centre',
			acronym: 'RIPE NCC',
			kind: 'nonprofit',
			level: 'global',
			founded: '1992',
			seat: 'Amsterdam',
			url: 'https://www.ripe.net',
			summary:
				'Regional internet registry for Europe, the Middle East and parts of Central Asia: hands out IP addresses and AS numbers.',
			responsibilities: [
				'Allocates IPv4, IPv6 and AS numbers to its members (LIRs)',
				'Keeps the RIPE Database of who holds which addresses',
				'Operates the K-root name server'
			],
			obligations: [
				'Policies set by the open RIPE community',
				'Membership association under Dutch law',
				'Global address policy through the NRO and ICANN ASO'
			],
			accountableTo: ['Its members (General Meeting)', 'RIPE community'],
			overlaps: [],
			sources: [
				'https://www.ripe.net/about-us/what-we-do/',
				'https://www.ripe.net/manage-ips-and-asns/',
				'https://root-servers.org/'
			]
		},
		{
			id: 'dns-pt',
			name: '.pt registry',
			officialName: 'Associação DNS.PT',
			acronym: 'DNS.PT',
			kind: 'nonprofit',
			level: 'national',
			founded: '2013',
			seat: 'Lisbon',
			url: 'https://www.pt.pt/en/',
			summary:
				'Private nonprofit association that runs the .pt country-code domain, founded by FCT, ACEPI and DECO.',
			responsibilities: [
				'Registry for .pt, .com.pt and other .pt second-level domains',
				'Sets the .pt registration rules',
				'Accredits registrars'
			],
			obligations: ['IANA delegation of .pt', 'Its .pt domain-name rules', 'ccNSO member at ICANN'],
			accountableTo: ['Its associates (General Assembly)'],
			overlaps: [],
			sources: [
				'https://pt.pt/en/news/dns-pt-association-is-formally-constituted/',
				'https://www.iana.org/domains/root/db/pt.html'
			]
		},
		{
			id: 'arbitrare',
			name: 'Arbitration Centre for Industrial Property, Domain Names, Firms and Company Names',
			officialName:
				'ARBITRARE - Centro de Arbitragem para a Propriedade Industrial, Nomes de Domínio, Firmas e Denominações',
			acronym: 'ARBITRARE',
			kind: 'court',
			level: 'national',
			founded: '2008',
			seat: 'Lisbon',
			url: 'https://www.arbitrare.pt/',
			summary:
				'Arbitration centre authorised by the Ministry of Justice that settles .pt domain-name and industrial-property disputes out of court.',
			responsibilities: [
				'Arbitration of .pt domain-name disputes',
				'Disputes on trademarks, firms and company names',
				'Mediation'
			],
			obligations: [
				'Voluntary arbitration law (Lei 63/2011)',
				'Registrants can accept its jurisdiction when registering a .pt name'
			],
			accountableTo: ['Ministry of Justice (authorisation)'],
			overlaps: [],
			sources: [
				'https://pt.pt/en/domain/arbitrare/',
				'https://www.gov.pt/servicos/pedir-arbitragem-atraves-do-centro-de-arbitragem-para-a-propriedade-industrial-nomes-de-dominio-firmas-e-denominacoes'
			]
		},
		{
			id: 'eurid',
			name: 'EURid',
			acronym: 'EURid',
			kind: 'nonprofit',
			level: 'european',
			founded: '2003',
			seat: 'Diegem (Brussels)',
			url: 'https://eurid.eu/en/',
			summary:
				'Nonprofit that runs the .eu top-level domain under contract with the European Commission.',
			responsibilities: [
				'Registry for .eu (and .ею, .ευ)',
				'Accredits .eu registrars',
				'Checks eligibility (EU/EEA residents and organisations)'
			],
			obligations: ['Regulation (EU) 2019/517 on .eu', 'Service contract with the Commission'],
			accountableTo: ['european-commission'],
			overlaps: [],
			sources: [
				'https://www.eurid.eu/en/about-eurid/',
				'https://eur-lex.europa.eu/eli/reg/2019/517/oj'
			]
		},
		{
			id: 'internet-governance-forum',
			name: 'Internet Governance Forum',
			acronym: 'IGF',
			kind: 'intergovernmental',
			level: 'global',
			founded: '2006',
			url: 'https://www.intgovforum.org',
			summary:
				'UN forum where governments, companies, the technical community and civil society discuss internet policy; made permanent in December 2025.',
			responsibilities: [
				'Annual global meeting on internet public policy',
				'Hosts national and regional IGFs and dialogues',
				'Makes no binding decisions'
			],
			obligations: [
				'Tunis Agenda (WSIS 2005)',
				'UN General Assembly resolution A/RES/80/173 (WSIS+20, permanent mandate)'
			],
			accountableTo: ['united-nations (Secretary-General, General Assembly)'],
			overlaps: [],
			sources: [
				'https://digitallibrary.un.org/record/4097834/files/A_RES_80_173-EN.pdf',
				'https://www.itu.int/net/wsis/docs2/tunis/off/6rev1.html'
			]
		},
		{
			id: 'united-nations',
			name: 'United Nations',
			acronym: 'UN',
			kind: 'intergovernmental',
			level: 'global',
			founded: '1945',
			seat: 'New York',
			url: 'https://www.un.org',
			summary:
				'Global organisation of 193 states; convenes the IGF and the WSIS process, and the ITU is one of its specialised agencies.',
			responsibilities: [
				'General Assembly reviews the World Summit on the Information Society',
				'Secretary-General convenes the IGF',
				'Coordinates specialised agencies such as the ITU'
			],
			obligations: ['UN Charter'],
			accountableTo: ['Member states (General Assembly)'],
			overlaps: [],
			sources: ['https://www.un.org/en/about-us/un-system']
		},
		{
			id: 'ietf',
			name: 'Internet Engineering Task Force',
			acronym: 'IETF',
			kind: 'standards-body',
			level: 'global',
			founded: '1986',
			url: 'https://www.ietf.org',
			summary:
				'Open community of engineers that writes the internet protocols (IP, TCP, HTTP, TLS, DNS) as RFCs.',
			responsibilities: [
				'Internet standards through open working groups',
				'Internet Engineering Steering Group (IESG) approves standards',
				'Defines the protocol registries PTI keeps'
			],
			obligations: [
				'Internet Standards Process (RFC 2026)',
				'Rough consensus; anyone may take part, no membership'
			],
			accountableTo: ['iab (appeals, architecture)', 'isoc (organisational home)'],
			overlaps: [
				{
					with: 'itu',
					note: 'ITU-T also standardises networks; the two agree on who does what through liaisons (RFC 6756).'
				},
				{
					with: 'w3c',
					note: 'IETF writes the transport protocols (HTTP, TLS, URIs), W3C the web platform on top.'
				}
			],
			sources: [
				'https://www.ietf.org/about/',
				'https://www.rfc-editor.org/rfc/rfc2026',
				'https://www.ietf.org/process/process/'
			]
		},
		{
			id: 'iab',
			name: 'Internet Architecture Board',
			acronym: 'IAB',
			kind: 'standards-body',
			level: 'global',
			founded: '1984',
			url: 'https://www.iab.org',
			summary:
				'Committee of the IETF and adviser to ISOC that oversees internet architecture, the standards process and IANA.',
			responsibilities: [
				'Architectural oversight of internet protocols',
				'Hears appeals against IESG decisions',
				'Oversees the RFC series and the IANA protocol registries',
				'Liaisons with other standards bodies'
			],
			obligations: ['IAB Charter (RFC 2850)'],
			accountableTo: ['isoc (confirms its members)', 'IETF community (NomCom selects members)'],
			overlaps: [],
			sources: ['https://www.iab.org/about/', 'https://www.rfc-editor.org/rfc/rfc2850']
		},
		{
			id: 'isoc',
			name: 'Internet Society',
			acronym: 'ISOC',
			kind: 'nonprofit',
			level: 'global',
			founded: '1992',
			seat: 'Reston, Virginia and Geneva',
			url: 'https://www.internetsociety.org',
			summary:
				'Global nonprofit that promotes an open internet and is the organisational and financial home of the IETF.',
			responsibilities: [
				'Sole member of the IETF Administration LLC, which it funds',
				'Confirms IAB members',
				'Advocacy and a network of national chapters'
			],
			obligations: ['US nonprofit law', 'IETF LLC agreement (RFC 8711)'],
			accountableTo: ['Board of Trustees', 'Chapters and organisation members'],
			overlaps: [],
			sources: [
				'https://www.internetsociety.org/about-internet-society/',
				'https://www.rfc-editor.org/rfc/rfc8711'
			]
		},
		{
			id: 'w3c',
			name: 'World Wide Web Consortium',
			acronym: 'W3C',
			kind: 'standards-body',
			level: 'global',
			founded: '1994',
			url: 'https://www.w3.org',
			summary:
				'Member-funded nonprofit (since 2023) that develops web standards such as CSS, accessibility guidelines and web APIs.',
			responsibilities: [
				'Web Recommendations (CSS, WCAG accessibility, WebAuthn and more)',
				'Royalty-free patent policy',
				'Works with WHATWG, which maintains HTML and DOM'
			],
			obligations: ['W3C Process Document', 'W3C Patent Policy'],
			accountableTo: ['Its members (Advisory Committee)', 'Board of Directors'],
			overlaps: [
				{
					with: 'ietf',
					note: 'W3C specifies the web platform; the protocols it runs over come from the IETF.'
				}
			],
			sources: [
				'https://www.w3.org/about/',
				'https://www.w3.org/press-releases/2023/w3c-le-launched/',
				'https://www.w3.org/2019/04/WHATWG-W3C-MOU.html'
			]
		},
		{
			id: 'ieee-sa',
			name: 'IEEE Standards Association',
			acronym: 'IEEE SA',
			kind: 'standards-body',
			level: 'global',
			url: 'https://standards.ieee.org',
			summary:
				'Standards arm of the IEEE engineering society; writes the 802 family (Ethernet, Wi-Fi) among many others.',
			responsibilities: [
				'IEEE 802.3 Ethernet and 802.11 Wi-Fi',
				'Standards in power, health devices, AI ethics',
				'Works with the IETF on shared network topics'
			],
			obligations: ['IEEE SA Standards Board bylaws', 'IEEE patent policy'],
			accountableTo: ['IEEE Board of Directors'],
			overlaps: [],
			sources: ['https://standards.ieee.org/about/', 'https://www.ieee802.org/11/']
		},
		{
			id: '3gpp',
			name: '3rd Generation Partnership Project',
			acronym: '3GPP',
			kind: 'standards-body',
			level: 'global',
			founded: '1998',
			seat: 'Sophia Antipolis (support team at ETSI)',
			url: 'https://www.3gpp.org',
			summary:
				'Partnership of seven regional standards bodies that writes the mobile-network specifications (4G, 5G).',
			responsibilities: [
				'Specifications for radio access, core network and services',
				'Releases (5G Advanced, then 6G work)',
				'Submits its 5G specs to ITU as IMT-2020'
			],
			obligations: ['3GPP Partnership Project Agreement', 'Rules of the organisational partners'],
			accountableTo: ['Organisational partners (ARIB, ATIS, CCSA, ETSI, TSDSI, TTA, TTC)'],
			overlaps: [],
			sources: [
				'https://www.3gpp.org/about-us/introducing-3gpp',
				'https://www.3gpp.org/about-us/partners'
			]
		},
		{
			id: 'nist',
			name: 'National Institute of Standards and Technology',
			acronym: 'NIST',
			kind: 'agency',
			level: 'national',
			founded: '1901',
			seat: 'Gaithersburg, Maryland',
			url: 'https://www.nist.gov',
			summary:
				'US Commerce standards laboratory; its cryptography standards (AES, post-quantum ML-KEM) are used worldwide.',
			responsibilities: [
				'Federal cryptography standards (FIPS), incl. post-quantum FIPS 203-205 (Aug 2024)',
				'Coordinates US government work in standards bodies',
				'Cybersecurity Framework'
			],
			obligations: ['NIST Organic Act', 'National Technology Transfer and Advancement Act'],
			accountableTo: ['US Department of Commerce'],
			overlaps: [],
			sources: [
				'https://www.nist.gov/news-events/news/2024/08/nist-releases-first-3-finalized-post-quantum-encryption-standards',
				'https://www.nist.gov/artificial-intelligence/ai-standards'
			]
		},
		{
			id: 'iso',
			name: 'International Organization for Standardization',
			acronym: 'ISO',
			kind: 'standards-body',
			level: 'global',
			founded: '1947',
			seat: 'Geneva',
			url: 'https://www.iso.org',
			summary:
				'Federation of national standards bodies, one per country, that publishes international standards in almost every field.',
			responsibilities: [
				'International standards (e.g. ISO 9001, ISO/IEC 27001)',
				'Technical committees run by national members',
				'Joint committee JTC 1 with IEC for IT'
			],
			obligations: ['ISO Statutes', 'ISO/IEC Directives (drafting and voting rules)'],
			accountableTo: ['National member bodies (General Assembly)'],
			overlaps: [
				{
					with: 'cen',
					note: 'CEN adopts many ISO standards as European ones under the Vienna Agreement, so work is not duplicated.'
				}
			],
			sources: ['https://www.iso.org/about', WSC]
		},
		{
			id: 'iec',
			name: 'International Electrotechnical Commission',
			acronym: 'IEC',
			kind: 'standards-body',
			level: 'global',
			founded: '1906',
			seat: 'Geneva',
			url: 'https://www.iec.ch',
			summary:
				'Global standards body for electrical and electronic technologies, made of national committees.',
			responsibilities: [
				'Electrotechnical standards (plugs, batteries, electrical safety)',
				'Conformity assessment schemes (IECEE, IECEx)',
				'Joint committee JTC 1 with ISO'
			],
			obligations: ['IEC Statutes and Rules of Procedure', 'ISO/IEC Directives'],
			accountableTo: ['National committees (Council)'],
			overlaps: [
				{
					with: 'cenelec',
					note: 'CENELEC adopts IEC standards as European ones under the Frankfurt Agreement.'
				}
			],
			sources: ['https://www.iec.ch/about-us', WSC]
		},
		{
			id: 'iso-iec-jtc1',
			name: 'ISO/IEC Joint Technical Committee 1',
			acronym: 'JTC 1',
			kind: 'standards-body',
			level: 'global',
			founded: '1987',
			url: 'https://jtc1info.org/',
			summary:
				'Joint ISO and IEC committee for information technology: security, AI, cloud, coding and more.',
			responsibilities: [
				'IT standards, e.g. ISO/IEC 27001 (SC 27) and ISO/IEC 42001 AI management (SC 42)',
				'Transposes outside specifications through the PAS process (e.g. WCAG 2.2 as ISO/IEC 40500:2025)',
				'Character coding, programming languages'
			],
			obligations: ['ISO/IEC Directives, JTC 1 Supplement'],
			accountableTo: ['iso', 'iec'],
			overlaps: [],
			sources: ['https://jtc1info.org/', 'https://www.iso.org/committee/45020.html']
		},
		{
			id: 'itu',
			name: 'International Telecommunication Union',
			acronym: 'ITU',
			kind: 'standards-body',
			level: 'global',
			founded: '1865',
			seat: 'Geneva',
			url: 'https://www.itu.int',
			summary:
				'UN specialised agency for telecoms: spectrum, satellite orbits, technical standards and development.',
			responsibilities: [
				'Radio Regulations: spectrum and satellite orbits (ITU-R)',
				'Telecom standards, the ITU-T Recommendations',
				'Development assistance (ITU-D); co-organised WSIS'
			],
			obligations: ['ITU Constitution and Convention', 'Radio Regulations (a treaty)'],
			accountableTo: ['Plenipotentiary Conference (member states)'],
			overlaps: [
				{
					with: 'ietf',
					note: 'Both standardise networks; ITU-T works through governments and sector members, the IETF through open participation.'
				}
			],
			sources: [
				'https://www.itu.int/en/about/Pages/default.aspx',
				'https://www.itu.int/en/ITU-T/about/Pages/default.aspx',
				'https://www.itu.int/pub/R-REG-RR'
			]
		},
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
				'Union of 27 member states; its laws set the rules for telecoms, cybersecurity and the European standards system.',
			responsibilities: [
				'European Electronic Communications Code and NIS2',
				'Regulation 1025/2012 on European standardisation',
				'The .eu top-level domain'
			],
			obligations: ['Treaties (TEU, TFEU)', 'Charter of Fundamental Rights'],
			accountableTo: ['Member-state citizens and governments'],
			overlaps: [],
			sources: [TEU, REG_1025]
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
				'EU executive: asks the European standards bodies for harmonised standards, funds them and runs .eu policy.',
			responsibilities: [
				'Standardisation requests to CEN, CENELEC and ETSI',
				'Cites harmonised standards in the Official Journal',
				'Designates the .eu registry',
				'Represents the EU in ICANN GAC'
			],
			obligations: ['Regulation 1025/2012', 'Treaties (Art. 17 TEU)'],
			accountableTo: ['european-parliament', 'council-of-the-eu'],
			overlaps: [],
			sources: [HARMONISED, REG_1025]
		},
		{
			id: 'dg-cnect',
			name: 'Directorate-General for Communications Networks, Content and Technology',
			acronym: 'DG CNECT',
			kind: 'executive',
			level: 'european',
			seat: 'Brussels',
			url: 'https://commission.europa.eu/about/departments-and-executive-agencies/communications-networks-content-and-technology_en',
			summary:
				'Commission department for telecoms, cybersecurity, internet governance and the .eu domain.',
			responsibilities: [
				'Telecoms rules (European Electronic Communications Code)',
				'Cybersecurity policy (NIS2, Cybersecurity Act)',
				'Oversees the .eu registry contract'
			],
			obligations: ['Commission mandates under EU digital law'],
			accountableTo: ['european-commission'],
			overlaps: [],
			sources: [
				'https://commission.europa.eu/about/departments-and-executive-agencies/communications-networks-content-and-technology_en'
			]
		},
		{
			id: 'european-parliament',
			name: 'European Parliament',
			acronym: 'EP',
			kind: 'legislature',
			level: 'european',
			founded: '1952',
			seat: 'Strasbourg',
			url: 'https://www.europarl.europa.eu',
			summary:
				'Directly elected EU legislature; co-adopts telecom, cyber and standardisation laws and can object to harmonised standards.',
			responsibilities: [
				'Co-legislates with the Council',
				'Formal objections to harmonised standards (Art. 11, Reg. 1025/2012)',
				'Scrutinises the Commission'
			],
			obligations: ['Treaties (Art. 14 TEU)'],
			accountableTo: ['EU citizens (elections every five years)'],
			overlaps: [],
			sources: [TEU, REG_1025]
		},
		{
			id: 'council-of-the-eu',
			name: 'Council of the European Union',
			acronym: 'Council',
			kind: 'legislature',
			level: 'european',
			founded: '1958',
			seat: 'Brussels',
			url: 'https://www.consilium.europa.eu/en/council-eu/',
			summary: 'National ministers who co-legislate EU telecom, cyber and standardisation laws.',
			responsibilities: [
				'Co-legislates with Parliament',
				'Telecommunications Council configuration'
			],
			obligations: ['Treaties (Art. 16 TEU)'],
			accountableTo: ['National parliaments (via each minister)'],
			overlaps: [],
			sources: [TEU, 'https://www.consilium.europa.eu/en/council-eu/']
		},
		{
			id: 'cen',
			name: 'European Committee for Standardization',
			acronym: 'CEN',
			kind: 'standards-body',
			level: 'european',
			founded: '1961',
			seat: 'Brussels',
			url: 'https://www.cencenelec.eu',
			summary:
				'European standards body of the national standards bodies of 34 countries; mirrors ISO in Europe.',
			responsibilities: [
				'European Standards (EN) across most sectors',
				'Harmonised standards on Commission request',
				'Adopts ISO standards under the Vienna Agreement'
			],
			obligations: [
				'Recognised in Regulation 1025/2012',
				'Members must adopt each EN and withdraw conflicting national standards'
			],
			accountableTo: ['National members (General Assembly)'],
			overlaps: [
				{
					with: 'iso',
					note: 'Vienna Agreement: a standard is written once, at ISO or CEN, and adopted by both.'
				}
			],
			sources: ['https://www.cencenelec.eu/about-cen/', REG_1025]
		},
		{
			id: 'cenelec',
			name: 'European Committee for Electrotechnical Standardization',
			acronym: 'CENELEC',
			kind: 'standards-body',
			level: 'european',
			founded: '1973',
			seat: 'Brussels',
			url: 'https://www.cencenelec.eu',
			summary:
				'European standards body for electrotechnology; shares a management centre with CEN and mirrors the IEC.',
			responsibilities: [
				'Electrotechnical European Standards',
				'Harmonised standards for the Low Voltage and EMC Directives',
				'Adopts IEC standards under the Frankfurt Agreement'
			],
			obligations: ['Recognised in Regulation 1025/2012'],
			accountableTo: ['National members (General Assembly)'],
			overlaps: [
				{
					with: 'iec',
					note: 'Frankfurt Agreement: most CENELEC standards start as IEC standards.'
				}
			],
			sources: [
				'https://www.cencenelec.eu/about-cenelec/',
				'https://www.cencenelec.eu/european-standardization/international-cooperation/iso-and-iec/'
			]
		},
		{
			id: 'etsi',
			name: 'European Telecommunications Standards Institute',
			acronym: 'ETSI',
			kind: 'standards-body',
			level: 'european',
			founded: '1988',
			seat: 'Sophia Antipolis',
			url: 'https://www.etsi.org',
			summary:
				'European standards body for ICT, with direct membership of companies, regulators and research bodies from many countries.',
			responsibilities: [
				'Telecom and ICT standards (GSM came from ETSI)',
				'Harmonised standards for the Radio Equipment Directive',
				'Organisational partner of 3GPP and host of its support team'
			],
			obligations: ['Recognised in Regulation 1025/2012', 'ETSI IPR Policy (FRAND licensing)'],
			accountableTo: ['Its members (General Assembly)'],
			overlaps: [
				{
					with: 'itu',
					note: 'Both write telecom standards; ETSI for Europe and as 3GPP partner, ITU-T globally.'
				}
			],
			sources: ['https://www.etsi.org/about', 'https://www.etsi.org/standards']
		},
		{
			id: 'enisa',
			name: 'European Union Agency for Cybersecurity',
			acronym: 'ENISA',
			kind: 'agency',
			level: 'european',
			founded: '2004',
			seat: 'Athens',
			url: 'https://www.enisa.europa.eu',
			summary:
				'EU cybersecurity agency: certification schemes, NIS2 support and the network of national CSIRTs.',
			responsibilities: [
				'Prepares EU cybersecurity certification schemes',
				'Secretariat of the CSIRTs Network',
				'Supports NIS2 and Cyber Resilience Act'
			],
			obligations: ['Cybersecurity Act (EU) 2019/881', 'NIS2 Directive (EU) 2022/2555'],
			accountableTo: ['european-commission', 'european-parliament'],
			overlaps: [
				{
					with: 'cncs',
					note: 'ENISA supports and coordinates; supervision of companies stays with national authorities such as the CNCS.'
				}
			],
			sources: [
				'https://www.enisa.europa.eu/about-enisa/who-we-are',
				'https://eur-lex.europa.eu/eli/reg/2019/881/oj'
			]
		},
		{
			id: 'berec',
			name: 'Body of European Regulators for Electronic Communications',
			acronym: 'BEREC',
			kind: 'agency',
			level: 'european',
			founded: '2010',
			seat: 'Riga (BEREC Office)',
			url: 'https://www.berec.europa.eu',
			summary:
				'Board of the national telecom regulators that advises the Commission and keeps EU telecom rules applied consistently.',
			responsibilities: [
				'Opinions on national market regulation',
				'Guidelines (e.g. open internet / net neutrality)',
				'Advice to the Commission, Parliament and Council'
			],
			obligations: [
				'BEREC Regulation (EU) 2018/1971',
				'European Electronic Communications Code (Directive 2018/1972)'
			],
			accountableTo: ['european-parliament', 'council-of-the-eu'],
			overlaps: [],
			sources: [
				'https://www.berec.europa.eu/en/about-berec',
				'https://eur-lex.europa.eu/eli/reg/2018/1971/oj'
			]
		},
		{
			id: 'anacom',
			name: 'National Communications Authority',
			officialName: 'Autoridade Nacional de Comunicações',
			acronym: 'ANACOM',
			kind: 'agency',
			level: 'national',
			founded: '1989',
			seat: 'Lisbon',
			url: 'https://www.anacom.pt/',
			summary:
				'Portuguese telecom and postal regulator; manages spectrum and supervises cybersecurity in communications.',
			responsibilities: [
				'Electronic communications and postal regulation',
				'Spectrum management under the ITU Radio Regulations',
				'Sectoral cybersecurity authority for communications under the 2025 cybersecurity law',
				'Member of BEREC'
			],
			obligations: [
				'Electronic Communications Law (Lei 16/2022)',
				'Framework law for regulators (Lei 67/2013)'
			],
			accountableTo: ['assembleia-da-republica', 'portugal-government'],
			overlaps: [
				{
					with: 'cncs',
					note: 'CNCS is the national cybersecurity authority; ANACOM supervises the communications sector under it.'
				}
			],
			sources: [
				'https://www.anacom.pt/',
				'https://www.berec.europa.eu/en/about-berec',
				'https://www.jornaldenegocios.pt/empresas/telecomunicacoes/detalhe/anacom-assume-competencias-de-ciberseguranca-para-as-comunicacoes-e-servico-postal'
			]
		},
		{
			id: 'cncs',
			name: 'National Cybersecurity Centre',
			officialName: 'Centro Nacional de Cibersegurança',
			acronym: 'CNCS',
			kind: 'agency',
			level: 'national',
			founded: '2014',
			seat: 'Lisbon',
			url: 'https://www.cncs.gov.pt/',
			summary:
				"Portugal's national cybersecurity authority and CSIRT (CERT.PT), part of the National Security Office.",
			responsibilities: [
				'National cybersecurity authority under Decree-Law 125/2025 (NIS2)',
				'Registers essential and important entities and receives incident notifications',
				'CERT.PT national incident response team'
			],
			obligations: [
				'Decree-Law 125/2025 (NIS2 transposition)',
				'CNCS Regulation 756/2026 implementing it'
			],
			accountableTo: ['portugal-government (via the National Security Office, GNS)'],
			overlaps: [
				{
					with: 'anacom',
					note: 'Sectoral authorities such as ANACOM supervise their sectors under the national framework the CNCS leads.'
				}
			],
			sources: ['https://www.cncs.gov.pt/', PT_CYBER_REG, PT_CYBER_LAW]
		},
		{
			id: 'ipq',
			name: 'Portuguese Institute for Quality',
			officialName: 'Instituto Português da Qualidade',
			acronym: 'IPQ',
			kind: 'agency',
			level: 'national',
			founded: '1986',
			seat: 'Caparica',
			url: 'https://www.ipq.pt/',
			summary:
				"Portugal's national standards body and metrology institute; publishes European standards as NP EN.",
			responsibilities: [
				'National standards body: ISO, CEN and CENELEC member for Portugal',
				'Publishes Portuguese standards (NP) and adopts ENs',
				'National metrology and the Portuguese Quality System'
			],
			obligations: [
				'Organic law Decree-Law 71/2012',
				'Regulation 1025/2012 (national body duties)'
			],
			accountableTo: ['portugal-government (Ministry of Economy)'],
			overlaps: [],
			sources: [
				'https://www.ipq.pt/normalizacao/organismo-nacional-de-normalizacao/',
				'https://www.gov.pt/entidades/instituto-portugues-da-qualidade',
				'https://www.iso.org/member/2054.html'
			]
		},
		{
			id: 'arte',
			name: 'Agency for the Technological Reform of the State (ex-AMA)',
			officialName: 'Agência para a Reforma Tecnológica do Estado',
			acronym: 'ARTE',
			kind: 'agency',
			level: 'national',
			founded: '2025',
			seat: 'Lisbon',
			url: 'https://www.arte.gov.pt/',
			summary:
				'State digital agency (successor of AMA): gov.pt, digital identity and monitoring of public websites for accessibility.',
			responsibilities: [
				'gov.pt portal and Chave Móvel Digital',
				'Monitors public-sector website accessibility (Decree-Law 83/2018)',
				'State IT standards and interoperability'
			],
			obligations: [
				'Decree-Law 96/2025',
				'Decree-Law 83/2018 (Web Accessibility Directive 2016/2102)'
			],
			accountableTo: ['portugal-government'],
			overlaps: [],
			sources: [
				'https://www.arte.gov.pt/wp-content/uploads/2026/04/Decreto-Lei-Atribuicoes.pdf',
				'https://diariodarepublica.pt/dr/detalhe/decreto-lei/83-2018-116734769'
			]
		},
		{
			id: 'portugal-government',
			name: 'Government of Portugal (XXV Constitutional Government)',
			officialName: 'XXV Governo Constitucional',
			kind: 'executive',
			level: 'national',
			founded: '2025',
			seat: 'Lisbon',
			url: 'https://www.portugal.gov.pt/',
			summary:
				'The Portuguese executive: appoints the regulators and oversees the standards, cyber and digital agencies.',
			responsibilities: [
				'Appoints the ANACOM board (after a parliamentary hearing)',
				'Oversees IPQ, ARTE and, through the National Security Office, the CNCS',
				'Authorises arbitration centres such as ARBITRARE (Ministry of Justice)'
			],
			obligations: ['Constitution of the Portuguese Republic', 'Lei 67/2013 for regulators'],
			accountableTo: ['Assembly of the Republic'],
			overlaps: [],
			sources: [
				'https://www.portugal.gov.pt/',
				'https://diariodarepublica.pt/dr/detalhe/lei/67-2013-499239'
			]
		}
	],
	relations: [
		// Names and numbers
		{
			from: 'pti',
			to: 'icann',
			kind: 'part-of',
			label: 'ICANN affiliate',
			detail:
				'PTI was set up in the 2016 IANA stewardship transition to perform the IANA functions for ICANN.',
			sources: ['https://pti.icann.org/', 'https://www.icann.org/stewardship']
		},
		{
			from: 'icann-gac',
			to: 'icann',
			kind: 'part-of',
			label: 'advisory committee',
			detail:
				'ICANN must duly take GAC advice into account; if it acts otherwise it must say why and seek a solution with the GAC.',
			sources: [
				'https://gac.icann.org/about',
				'https://www.icann.org/resources/pages/governance/bylaws-en'
			]
		},
		{
			from: 'european-commission',
			to: 'icann-gac',
			kind: 'member-of',
			label: 'represents the EU in',
			detail: 'Commission officials hold GAC roles, e.g. on DNS abuse and registration data.',
			sources: ['https://gac.icann.org/activity/gac-appointments']
		},
		{
			from: 'verisign',
			to: 'icann',
			kind: 'supplies',
			label: 'maintains the root zone for',
			detail:
				'Under the Root Zone Maintainer Service Agreement, Verisign publishes the root-zone changes PTI has processed.',
			sources: ['https://www.icann.org/iana_imp_docs/63-root-zone-maintainer-agreement-v-28sep16']
		},
		{
			from: 'icann',
			to: 'verisign',
			kind: 'regulates',
			label: '.com registry agreement',
			sources: ['https://www.icann.org/resources/agreement/com-2012-12-01-en']
		},
		{
			from: 'ntia',
			to: 'verisign',
			kind: 'regulates',
			label: 'Cooperative Agreement on .com',
			detail: 'NTIA must approve changes to .com wholesale prices under the Cooperative Agreement.',
			sources: ['https://www.ntia.gov/page/verisign-cooperative-agreement']
		},
		{
			from: 'ntia',
			to: 'icann',
			kind: 'partners',
			label: 'handed over IANA stewardship (2016)',
			detail:
				'NTIA contracted the IANA functions until 1 October 2016, when the contract expired and stewardship passed to the multistakeholder community.',
			sources: [
				'https://www.icann.org/stewardship',
				'https://www.ntia.gov/category/domain-name-system'
			]
		},
		{
			from: 'pti',
			to: 'ripe-ncc',
			kind: 'supplies',
			label: 'allocates address blocks to',
			detail:
				'IANA hands IPv4, IPv6 and AS-number blocks to the five regional internet registries.',
			sources: ['https://www.iana.org/numbers', 'https://www.ripe.net/manage-ips-and-asns/']
		},
		{
			from: 'ripe-ncc',
			to: 'icann',
			kind: 'partners',
			label: 'address policy via the ASO',
			detail:
				'The regional registries, through the Number Resource Organization, act as ICANN Address Supporting Organization.',
			sources: ['https://aso.icann.org/', 'https://www.nro.net/about/']
		},
		{
			from: 'pti',
			to: 'dns-pt',
			kind: 'supplies',
			label: 'delegates .pt to',
			sources: ['https://www.iana.org/domains/root/db/pt.html']
		},
		{
			from: 'pti',
			to: 'eurid',
			kind: 'supplies',
			label: 'delegates .eu to',
			sources: ['https://www.iana.org/domains/root/db/eu.html']
		},
		{
			from: 'dns-pt',
			to: 'icann',
			kind: 'member-of',
			label: 'ccNSO member',
			detail:
				'Country-code registries take part in ICANN through the Country Code Names Supporting Organization.',
			sources: ['https://ccnso.icann.org/node/18134']
		},
		{
			from: 'dns-pt',
			to: 'arbitrare',
			kind: 'partners',
			label: 'sends domain disputes to',
			detail:
				'When registering a .pt name, a registrant can accept arbitration by ARBITRARE for disputes over it.',
			sources: ['https://pt.pt/en/domain/arbitrare/']
		},
		{
			from: 'portugal-government',
			to: 'arbitrare',
			kind: 'oversees',
			label: 'authorises (Ministry of Justice)',
			detail:
				'ARBITRARE was created as an institutional arbitration centre authorised by the Ministry of Justice.',
			sources: [
				'https://www.gov.pt/servicos/pedir-arbitragem-atraves-do-centro-de-arbitragem-para-a-propriedade-industrial-nomes-de-dominio-firmas-e-denominacoes'
			]
		},
		{
			from: 'european-commission',
			to: 'eurid',
			kind: 'appoints',
			label: 'designates as .eu registry',
			sources: [
				'https://eur-lex.europa.eu/eli/reg/2019/517/oj',
				'https://www.eurid.eu/en/about-eurid/'
			]
		},
		{
			from: 'dg-cnect',
			to: 'eurid',
			kind: 'oversees',
			label: 'supervises the .eu contract',
			sources: [
				'https://eur-lex.europa.eu/eli/reg/2019/517/oj',
				'https://commission.europa.eu/about/departments-and-executive-agencies/communications-networks-content-and-technology_en'
			]
		},
		{
			from: 'internet-governance-forum',
			to: 'united-nations',
			kind: 'part-of',
			label: 'permanent UN forum',
			detail:
				'Created by the Tunis Agenda in 2005 with a time-limited mandate; made permanent by the General Assembly on 17 December 2025.',
			sources: [
				'https://digitallibrary.un.org/record/4097834/files/A_RES_80_173-EN.pdf',
				'https://www.itu.int/net/wsis/docs2/tunis/off/6rev1.html'
			]
		},
		{
			from: 'icann',
			to: 'internet-governance-forum',
			kind: 'partners',
			label: 'takes part in',
			sources: [
				'https://www.icann.org/en/blogs/details/a-permanent-internet-governance-forum-the-work-ahead-24-06-2026-en'
			]
		},
		{
			from: 'isoc',
			to: 'internet-governance-forum',
			kind: 'partners',
			label: 'takes part in',
			sources: ['https://www.internetsociety.org/?p=242654']
		},
		{
			from: 'ripe-ncc',
			to: 'internet-governance-forum',
			kind: 'partners',
			label: 'takes part in',
			sources: [
				'https://www.ripe.net/about-us/news/wsis20-adopted-strengthening-multistakeholder-cooperation-for-a-scalable-secure-and-resilient-internet'
			]
		},
		{
			from: 'itu',
			to: 'united-nations',
			kind: 'part-of',
			label: 'UN specialised agency',
			sources: ['https://www.un.org/en/about-us/un-system']
		},
		// Protocols
		{
			from: 'iab',
			to: 'ietf',
			kind: 'oversees',
			label: 'architectural oversight of',
			sources: ['https://www.rfc-editor.org/rfc/rfc2850']
		},
		{
			from: 'ietf',
			to: 'iab',
			kind: 'appeals-to',
			label: 'process appeals go to',
			detail:
				'An appeal against an IESG decision goes to the IAB, whose decision is final on process.',
			sources: ['https://www.rfc-editor.org/rfc/rfc2026']
		},
		{
			from: 'isoc',
			to: 'ietf',
			kind: 'funds',
			label: 'organisational home and funder of',
			detail: 'ISOC is the sole member of the IETF Administration LLC and commits funding to it.',
			sources: [
				'https://www.rfc-editor.org/rfc/rfc8711',
				'https://www.ietf.org/about/administration/'
			]
		},
		{
			from: 'isoc',
			to: 'iab',
			kind: 'appoints',
			label: 'confirms members of',
			detail: 'The IETF NomCom selects IAB members and the ISOC Board of Trustees confirms them.',
			sources: ['https://www.rfc-editor.org/rfc/rfc8713']
		},
		{
			from: 'iab',
			to: 'isoc',
			kind: 'partners',
			label: 'advises',
			detail: 'The IAB is chartered both as an IETF committee and as an advisory body of ISOC.',
			sources: ['https://www.rfc-editor.org/rfc/rfc2850']
		},
		{
			from: 'iab',
			to: 'pti',
			kind: 'oversees',
			label: 'oversees protocol registries kept by',
			sources: ['https://www.rfc-editor.org/rfc/rfc2850', 'https://www.rfc-editor.org/rfc/rfc6220']
		},
		{
			from: 'pti',
			to: 'ietf',
			kind: 'supplies',
			label: 'keeps protocol parameter registries for',
			detail:
				'The IETF-IANA memorandum of understanding (RFC 2860) covers the technical work of IANA.',
			sources: ['https://www.rfc-editor.org/rfc/rfc2860', 'https://www.iana.org/protocols']
		},
		{
			from: 'itu',
			to: 'ietf',
			kind: 'partners',
			label: 'liaisons with',
			sources: ['https://www.rfc-editor.org/rfc/rfc6756']
		},
		{
			from: 'ieee-sa',
			to: 'ietf',
			kind: 'partners',
			label: 'coordinates with',
			detail:
				'IEEE 802 and the IETF coordinate on topics that touch both, such as Ethernet and Wi-Fi.',
			sources: ['https://www.rfc-editor.org/rfc/rfc7241']
		},
		{
			from: '3gpp',
			to: 'ietf',
			kind: 'partners',
			label: 'uses protocols from',
			detail:
				'3GPP mobile networks build on IETF protocols (e.g. SIP for IMS); the two coordinate formally.',
			sources: ['https://www.rfc-editor.org/rfc/rfc3113']
		},
		{
			from: 'etsi',
			to: '3gpp',
			kind: 'member-of',
			label: 'organisational partner',
			detail: 'ETSI is one of the seven organisational partners and hosts the 3GPP support team.',
			sources: [
				'https://www.3gpp.org/about-us/partners',
				'https://www.3gpp.org/about-us/introducing-3gpp'
			]
		},
		{
			from: '3gpp',
			to: 'itu',
			kind: 'supplies',
			label: '5G specs submitted as IMT-2020',
			sources: ['https://www.itu.int/en/ITU-R/study-groups/rsg5/rwp5d/imt-2020/Pages/default.aspx']
		},
		{
			from: 'nist',
			to: 'ietf',
			kind: 'supplies',
			label: 'post-quantum algorithms taken up by',
			detail: 'NIST standardised ML-KEM (FIPS 203) in August 2024; IETF drafts add it to TLS.',
			sources: [
				'https://www.nist.gov/news-events/news/2024/08/nist-releases-first-3-finalized-post-quantum-encryption-standards',
				'https://datatracker.ietf.org/doc/draft-ietf-tls-mlkem/'
			]
		},
		{
			from: 'nist',
			to: 'iso-iec-jtc1',
			kind: 'partners',
			label: 'takes part in international AI standards at',
			sources: ['https://www.nist.gov/artificial-intelligence/ai-standards']
		},
		{
			from: 'w3c',
			to: 'iso-iec-jtc1',
			kind: 'supplies',
			label: 'WCAG 2.2 approved as ISO/IEC 40500:2025',
			sources: [
				'https://www.w3.org/WAI/standards-guidelines/wcag/',
				'https://www.iso.org/standard/58625.html'
			]
		},
		// Formal standards
		{
			from: 'iso-iec-jtc1',
			to: 'iso',
			kind: 'part-of',
			label: 'joint committee of',
			sources: ['https://jtc1info.org/', 'https://www.iso.org/committee/45020.html']
		},
		{
			from: 'iso-iec-jtc1',
			to: 'iec',
			kind: 'part-of',
			label: 'joint committee of',
			sources: ['https://jtc1info.org/']
		},
		{
			from: 'iso',
			to: 'iec',
			kind: 'partners',
			label: 'World Standards Cooperation',
			sources: [WSC]
		},
		{
			from: 'iso',
			to: 'itu',
			kind: 'partners',
			label: 'World Standards Cooperation',
			sources: [WSC]
		},
		{
			from: 'iec',
			to: 'itu',
			kind: 'partners',
			label: 'World Standards Cooperation',
			sources: [WSC]
		},
		{
			from: 'cen',
			to: 'iso',
			kind: 'partners',
			label: 'Vienna Agreement',
			detail:
				'Work is done once, at ISO or CEN, and the result adopted at both levels by parallel vote.',
			sources: [
				'https://www.cencenelec.eu/european-standardization/international-cooperation/iso-and-iec/'
			]
		},
		{
			from: 'cenelec',
			to: 'iec',
			kind: 'partners',
			label: 'Frankfurt Agreement',
			sources: [
				'https://www.cencenelec.eu/european-standardization/international-cooperation/iso-and-iec/'
			]
		},
		{
			from: 'cen',
			to: 'cenelec',
			kind: 'partners',
			label: 'share a management centre',
			sources: ['https://www.cencenelec.eu/about-cen/', 'https://www.cencenelec.eu/about-cenelec/']
		},
		{
			from: 'etsi',
			to: 'cen',
			kind: 'partners',
			label: 'joint standards (e.g. EN 301 549 accessibility)',
			sources: ['https://www.etsi.org/standards', 'https://eur-lex.europa.eu/eli/dir/2016/2102/oj']
		},
		{
			from: 'cen',
			to: 'european-commission',
			kind: 'implements',
			label: 'drafts harmonised standards requested by',
			detail:
				'The Commission issues a standardisation request; once cited in the Official Journal, a harmonised standard gives a presumption of conformity with EU law.',
			sources: [HARMONISED, REG_1025]
		},
		{
			from: 'cenelec',
			to: 'european-commission',
			kind: 'implements',
			label: 'drafts harmonised standards requested by',
			sources: [HARMONISED, REG_1025]
		},
		{
			from: 'etsi',
			to: 'european-commission',
			kind: 'implements',
			label: 'drafts harmonised standards requested by',
			sources: [HARMONISED, REG_1025]
		},
		{
			from: 'european-commission',
			to: 'cen',
			kind: 'funds',
			label: 'grants for standardisation work',
			detail: 'Regulation 1025/2012 lets the Union finance the European standards organisations.',
			sources: [REG_1025]
		},
		{
			from: 'european-commission',
			to: 'cenelec',
			kind: 'funds',
			label: 'grants for standardisation work',
			sources: [REG_1025]
		},
		{
			from: 'european-commission',
			to: 'etsi',
			kind: 'funds',
			label: 'grants for standardisation work',
			sources: [REG_1025]
		},
		{
			from: 'ipq',
			to: 'iso',
			kind: 'member-of',
			label: 'Portuguese member body',
			sources: ['https://www.iso.org/member/2054.html']
		},
		{
			from: 'ipq',
			to: 'cen',
			kind: 'member-of',
			label: 'Portuguese national member',
			sources: [IPQ_CEN]
		},
		{
			from: 'ipq',
			to: 'cenelec',
			kind: 'member-of',
			label: 'Portuguese national member',
			sources: [IPQ_CEN]
		},
		{
			from: 'european-parliament',
			to: 'european-commission',
			kind: 'oversees',
			label: 'can object to harmonised standards of',
			detail:
				'Under Art. 11 of Regulation 1025/2012 Parliament or a member state can formally object to a harmonised standard; the Commission then decides on its citation.',
			sources: [REG_1025]
		},
		{
			from: 'council-of-the-eu',
			to: 'european-parliament',
			kind: 'partners',
			label: 'co-legislates with',
			sources: [TEU]
		},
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
			from: 'portugal-government',
			to: 'ipq',
			kind: 'oversees',
			label: 'oversees (Ministry of Economy)',
			sources: ['https://www.gov.pt/entidades/instituto-portugues-da-qualidade']
		},
		{
			from: 'arte',
			to: 'w3c',
			kind: 'implements',
			label: 'checks public websites against WCAG from',
			detail:
				'Decree-Law 83/2018 requires public-sector sites to meet EN 301 549, which builds on W3C WCAG.',
			sources: [
				'https://diariodarepublica.pt/dr/detalhe/decreto-lei/83-2018-116734769',
				'https://www.w3.org/WAI/standards-guidelines/wcag/'
			]
		},
		{
			from: 'arte',
			to: 'etsi',
			kind: 'implements',
			label: 'applies EN 301 549 from',
			sources: [
				'https://diariodarepublica.pt/dr/detalhe/decreto-lei/83-2018-116734769',
				'https://eur-lex.europa.eu/eli/dir/2016/2102/oj'
			]
		},
		// Regulation
		{
			from: 'dg-cnect',
			to: 'european-commission',
			kind: 'part-of',
			label: 'Commission department',
			sources: [
				'https://commission.europa.eu/about/departments-and-executive-agencies/communications-networks-content-and-technology_en'
			]
		},
		{
			from: 'enisa',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU agency',
			sources: [EU_BODIES]
		},
		{
			from: 'berec',
			to: 'european-union',
			kind: 'part-of',
			label: 'EU body',
			sources: [EU_BODIES, 'https://eur-lex.europa.eu/eli/reg/2018/1971/oj']
		},
		{
			from: 'dg-cnect',
			to: 'enisa',
			kind: 'oversees',
			label: 'parent DG; Commission sits on its board',
			sources: ['https://eur-lex.europa.eu/eli/reg/2019/881/oj']
		},
		{
			from: 'berec',
			to: 'dg-cnect',
			kind: 'partners',
			label: 'advises the Commission through',
			detail:
				'The Commission must take utmost account of BEREC opinions on national market measures.',
			sources: [
				'https://eur-lex.europa.eu/eli/dir/2018/1972/oj',
				'https://www.berec.europa.eu/en/about-berec'
			]
		},
		{
			from: 'enisa',
			to: 'european-commission',
			kind: 'supplies',
			label: 'prepares certification schemes for',
			detail:
				'ENISA drafts candidate cybersecurity certification schemes; the Commission adopts them.',
			sources: ['https://eur-lex.europa.eu/eli/reg/2019/881/oj']
		},
		{
			from: 'anacom',
			to: 'berec',
			kind: 'member-of',
			label: 'Portuguese member of the Board of Regulators',
			sources: [
				'https://eur-lex.europa.eu/eli/reg/2018/1971/oj',
				'https://www.berec.europa.eu/en/about-berec'
			]
		},
		{
			from: 'anacom',
			to: 'european-union',
			kind: 'implements',
			label: 'applies the Electronic Communications Code',
			detail:
				'The Code (Directive 2018/1972) was transposed by Lei 16/2022, which ANACOM enforces.',
			sources: ['https://eur-lex.europa.eu/eli/dir/2018/1972/oj', 'https://www.anacom.pt/']
		},
		{
			from: 'anacom',
			to: 'itu',
			kind: 'implements',
			label: 'plans spectrum under the Radio Regulations of',
			sources: ['https://www.itu.int/pub/R-REG-RR', 'https://www.anacom.pt/']
		},
		{
			from: 'portugal-government',
			to: 'anacom',
			kind: 'appoints',
			label: 'appoints the board of',
			detail:
				'Board members are appointed by the Council of Ministers after a hearing in the Assembly of the Republic.',
			sources: ['https://diariodarepublica.pt/dr/detalhe/lei/67-2013-499239']
		},
		{
			from: 'cncs',
			to: 'european-union',
			kind: 'implements',
			label: 'applies NIS2',
			detail:
				'Decree-Law 125/2025 transposed NIS2 and made the CNCS the national cybersecurity authority.',
			sources: [NIS2, PT_CYBER_LAW]
		},
		{
			from: 'portugal-government',
			to: 'cncs',
			kind: 'oversees',
			label: 'oversees (via the National Security Office)',
			sources: [PT_CYBER_LAW, 'https://www.cncs.gov.pt/']
		},
		{
			from: 'cncs',
			to: 'anacom',
			kind: 'partners',
			label: 'cyber supervision of communications with',
			detail:
				'Under the 2025 cybersecurity law ANACOM is the sectoral authority for communications and postal services.',
			sources: [
				'https://www.jornaldenegocios.pt/empresas/telecomunicacoes/detalhe/anacom-assume-competencias-de-ciberseguranca-para-as-comunicacoes-e-servico-postal',
				PT_CYBER_REG
			]
		},
		{
			from: 'cncs',
			to: 'enisa',
			kind: 'partners',
			label: 'CSIRTs Network and NIS cooperation with',
			sources: [NIS2, 'https://www.enisa.europa.eu/about-enisa/who-we-are']
		},
		{
			from: 'portugal-government',
			to: 'arte',
			kind: 'oversees',
			label: 'oversees',
			sources: ['https://www.arte.gov.pt/wp-content/uploads/2026/04/Decreto-Lei-Atribuicoes.pdf']
		},
		{
			from: 'arte',
			to: 'european-union',
			kind: 'implements',
			label: 'applies the Web Accessibility Directive',
			sources: [
				'https://eur-lex.europa.eu/eli/dir/2016/2102/oj',
				'https://diariodarepublica.pt/dr/detalhe/decreto-lei/83-2018-116734769'
			]
		},
		{
			from: 'european-parliament',
			to: 'enisa',
			kind: 'oversees',
			label: 'receives reports from',
			detail:
				'ENISA reports to Parliament and the Council; its Executive Director can be invited to hearings.',
			sources: ['https://eur-lex.europa.eu/eli/reg/2019/881/oj']
		},
		{
			from: 'european-parliament',
			to: 'berec',
			kind: 'oversees',
			label: 'scrutinises',
			sources: ['https://eur-lex.europa.eu/eli/reg/2018/1971/oj']
		},
		{
			from: 'itu',
			to: 'internet-governance-forum',
			kind: 'partners',
			label: 'co-organised WSIS, which created',
			detail:
				'The World Summit on the Information Society (Geneva 2003, Tunis 2005), organised with ITU, asked the UN Secretary-General to convene the IGF.',
			sources: ['https://www.itu.int/net/wsis/docs2/tunis/off/6rev1.html']
		},
		{
			from: 'icann',
			to: 'pti',
			kind: 'funds',
			label: 'funds and approves the budget of',
			sources: [
				'https://www.icann.org/resources/pages/governance/bylaws-en',
				'https://pti.icann.org/'
			]
		},
		{
			from: 'verisign',
			to: 'pti',
			kind: 'supplies',
			label: 'publishes root-zone changes processed by',
			sources: ['https://www.icann.org/iana_imp_docs/63-root-zone-maintainer-agreement-v-28sep16']
		},
		{
			from: 'ipq',
			to: 'cen',
			kind: 'implements',
			label: 'publishes European Standards of',
			detail:
				'Each EN is adopted in Portugal as NP EN, and conflicting national standards are withdrawn.',
			sources: ['https://www.ipq.pt/normalizacao/organismo-nacional-de-normalizacao/', REG_1025]
		},
		{
			from: 'ipq',
			to: 'cenelec',
			kind: 'implements',
			label: 'publishes European Standards of',
			sources: ['https://www.ipq.pt/normalizacao/organismo-nacional-de-normalizacao/', REG_1025]
		},
		{
			from: '3gpp',
			to: 'etsi',
			kind: 'supplies',
			label: 'specs published as ETSI deliverables by',
			detail:
				'Organisational partners transpose 3GPP specifications into their own standards; only then do they have formal standing.',
			sources: ['https://www.3gpp.org/about-us/partners']
		},
		{
			from: 'ieee-sa',
			to: 'iso',
			kind: 'partners',
			label: 'PSDO agreement (joint ISO/IEEE standards)',
			sources: ['https://www.iso.org/news/2008/04/Ref1125.html']
		},
		{
			from: 'european-commission',
			to: 'anacom',
			kind: 'oversees',
			label: 'can veto market measures of',
			detail:
				'National regulators notify market measures to the Commission and BEREC, and the Commission can require some to be withdrawn (EECC Art. 32-33).',
			sources: ['https://eur-lex.europa.eu/eli/dir/2018/1972/oj']
		},
		{
			from: 'council-of-the-eu',
			to: 'enisa',
			kind: 'oversees',
			label: 'receives reports from',
			sources: ['https://eur-lex.europa.eu/eli/reg/2019/881/oj']
		},
		{
			from: 'council-of-the-eu',
			to: 'berec',
			kind: 'oversees',
			label: 'scrutinises',
			sources: ['https://eur-lex.europa.eu/eli/reg/2018/1971/oj']
		},
		{
			from: 'eurid',
			to: 'european-union',
			kind: 'implements',
			label: 'runs .eu under Regulation 2019/517',
			sources: ['https://eur-lex.europa.eu/eli/reg/2019/517/oj']
		},
		{
			from: 'united-nations',
			to: 'internet-governance-forum',
			kind: 'oversees',
			label: 'Secretary-General convenes',
			detail:
				'The General Assembly asked the Secretary-General to strengthen the IGF Secretariat and propose sustainable funding.',
			sources: ['https://digitallibrary.un.org/record/4097834/files/A_RES_80_173-EN.pdf']
		}
	],
	parts: [
		{
			id: 'names',
			title: 'Domain names and addresses',
			ids: [
				'icann',
				'pti',
				'icann-gac',
				'verisign',
				'ntia',
				'ripe-ncc',
				'dns-pt',
				'arbitrare',
				'eurid',
				'european-commission',
				'dg-cnect',
				'portugal-government',
				'internet-governance-forum',
				'united-nations',
				'isoc',
				'itu'
			]
		},
		{
			id: 'protocols',
			title: 'Internet and web protocols',
			ids: [
				'ietf',
				'iab',
				'isoc',
				'pti',
				'icann',
				'w3c',
				'ieee-sa',
				'3gpp',
				'etsi',
				'itu',
				'nist',
				'iso-iec-jtc1',
				'arte'
			]
		},
		{
			id: 'formal-standards',
			title: 'Formal standards: ISO, IEC, ITU and Europe',
			ids: [
				'iso',
				'iec',
				'iso-iec-jtc1',
				'itu',
				'united-nations',
				'cen',
				'cenelec',
				'etsi',
				'3gpp',
				'w3c',
				'nist',
				'ipq',
				'arte',
				'portugal-government',
				'european-union',
				'european-commission',
				'european-parliament',
				'council-of-the-eu'
			]
		},
		{
			id: 'regulation',
			title: 'Telecoms and cyber regulation',
			ids: [
				'european-union',
				'european-commission',
				'dg-cnect',
				'european-parliament',
				'council-of-the-eu',
				'berec',
				'enisa',
				'anacom',
				'cncs',
				'arte',
				'portugal-government',
				'itu',
				'etsi',
				'w3c'
			]
		}
	],
	routes: [
		{
			id: 'register-pt',
			title: 'Registering (or disputing) a .pt domain',
			steps: [
				{
					id: 'dns-pt',
					note: 'Runs the .pt registry and its rules; you register through an accredited registrar.'
				},
				{
					id: 'arbitrare',
					note: 'If someone else holds a name you have a right to, arbitration here is faster than court.'
				},
				{
					id: 'pti',
					note: 'Keeps .pt delegated to DNS.PT in the root zone.'
				},
				{
					id: 'icann',
					note: 'Sets global DNS policy; country-code domains like .pt set most of their own rules.'
				}
			]
		},
		{
			id: 'protocol-standard',
			title: 'How an internet protocol becomes a standard',
			steps: [
				{
					id: 'ietf',
					note: 'Anyone can write a draft; a working group reaches rough consensus and the IESG approves it as an RFC.'
				},
				{
					id: 'iab',
					note: 'Watches the architecture and hears appeals if the process was not followed.'
				},
				{
					id: 'isoc',
					note: 'Funds the IETF and confirms IAB members.'
				},
				{
					id: 'pti',
					note: 'Registers the numbers and names the new protocol needs.'
				},
				{
					id: 'w3c',
					note: 'Web standards then build on the protocol (HTTP, TLS) for browsers.'
				}
			]
		},
		{
			id: 'harmonised-standard',
			title: 'A product needs a European harmonised standard',
			steps: [
				{
					id: 'european-commission',
					note: 'Sends a standardisation request under an EU law (e.g. for CE marking).'
				},
				{
					id: 'cen',
					note: 'Drafts the European Standard with national experts, often in parallel with ISO.'
				},
				{
					id: 'iso',
					note: 'Under the Vienna Agreement the same text can be an ISO standard worldwide.'
				},
				{
					id: 'ipq',
					note: 'Publishes it in Portugal as NP EN and withdraws conflicting national standards.'
				},
				{
					id: 'european-parliament',
					note: 'Can object before the Commission cites it in the Official Journal; once cited, it gives a presumption of conformity.'
				}
			]
		}
	]
};
