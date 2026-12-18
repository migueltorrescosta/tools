import { deflateRawSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
	columnIndex,
	etabFunction,
	etabItem,
	onsHouseholds,
	onsXlsxLink,
	parseJsonStat,
	readXlsxSheet,
	yearOf
} from './national.ts';

/** A minimal zip archive (deflated entries) of the given files. */
function zip(files: Record<string, string>): Buffer {
	const locals: Buffer[] = [];
	const central: Buffer[] = [];
	let offset = 0;
	for (const [name, text] of Object.entries(files)) {
		const data = deflateRawSync(Buffer.from(text));
		const n = Buffer.from(name);
		const local = Buffer.alloc(30);
		local.writeUInt32LE(0x04034b50, 0);
		local.writeUInt16LE(8, 8);
		local.writeUInt32LE(data.length, 18);
		local.writeUInt32LE(text.length, 22);
		local.writeUInt16LE(n.length, 26);
		const dir = Buffer.alloc(46);
		dir.writeUInt32LE(0x02014b50, 0);
		dir.writeUInt16LE(8, 10);
		dir.writeUInt32LE(data.length, 20);
		dir.writeUInt32LE(text.length, 24);
		dir.writeUInt16LE(n.length, 28);
		dir.writeUInt32LE(offset, 42);
		locals.push(local, n, data);
		central.push(dir, n);
		offset += local.length + n.length + data.length;
	}
	const dir = Buffer.concat(central);
	const end = Buffer.alloc(22);
	end.writeUInt32LE(0x06054b50, 0);
	end.writeUInt16LE(Object.keys(files).length, 8);
	end.writeUInt16LE(Object.keys(files).length, 10);
	end.writeUInt32LE(dir.length, 12);
	end.writeUInt32LE(offset, 16);
	return Buffer.concat([...locals, dir, end]);
}

describe('PxWeb JSON-stat', () => {
	// An eTab 501.021 answer, cut down: two years, two items.
	const text = JSON.stringify({
		dataset: {
			dimension: {
				Jahr: {
					category: { index: { '2011': 0, '2023': 1 }, label: { '2011': '2011', '2023': '2023' } }
				},
				Art: {
					category: { index: { '0': 0, '1': 1 }, label: { '0': 'Einnahmen', '1': ' - Steuern' } }
				},
				Teilsektor: { category: { index: { '0': 0 }, label: { '0': 'S.13 Staat' } } },
				id: ['Jahr', 'Art', 'Teilsektor'],
				size: [2, 2, 1]
			},
			value: [1723.9, 827.3, 2106.6, null]
		}
	});
	it('labels every cell and skips missing ones', () => {
		expect(parseJsonStat('\uFEFF' + text)).toEqual([
			{ dims: { Jahr: '2011', Art: 'Einnahmen', Teilsektor: 'S.13 Staat' }, value: 1723.9 },
			{ dims: { Jahr: '2011', Art: ' - Steuern', Teilsektor: 'S.13 Staat' }, value: 827.3 },
			{ dims: { Jahr: '2023', Art: 'Einnahmen', Teilsektor: 'S.13 Staat' }, value: 2106.6 }
		]);
	});
	it('reads a category index given as an array of codes, or left out for one category', () => {
		const cube = {
			dataset: {
				dimension: {
					Jahr: {
						category: { index: ['2023', '2011'], label: { '2011': '2011', '2023': '2023' } }
					},
					Art: { category: { label: { '0': 'Einnahmen' } } },
					id: ['Jahr', 'Art'],
					size: [2, 1]
				},
				value: [2106.6, 1723.9]
			}
		};
		expect(parseJsonStat(JSON.stringify(cube))).toEqual([
			{ dims: { Jahr: '2023', Art: 'Einnahmen' }, value: 2106.6 },
			{ dims: { Jahr: '2011', Art: 'Einnahmen' }, value: 1723.9 }
		]);
	});
	it('reads eTab item and function labels and reference dates', () => {
		expect(etabItem(' ... Direkte Steuern')).toBe('Direkte Steuern');
		expect(etabItem(' -  Arbeitnehmerentgelt')).toBe('Arbeitnehmerentgelt');
		expect(etabFunction(' 1 Allgemeine öffentliche Verwaltung')).toBe('GF01');
		expect(etabFunction('10 Soziale Sicherung')).toBe('GF10');
		expect(etabFunction('Ausgaben')).toBe('TOTAL');
		expect(() => etabFunction('Total')).toThrow();
		expect(yearOf('31.12.2020')).toBe('2020');
		expect(yearOf('2024')).toBe('2024');
	});
});

describe('ONS workbook', () => {
	const workbook = zip({
		'xl/workbook.xml':
			'<workbook><sheets><sheet name="Contents" sheetId="1" r:id="rId1"/><sheet name="5" sheetId="2" r:id="rId2"/></sheets></workbook>',
		'xl/_rels/workbook.xml.rels':
			'<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Target="worksheets/sheet2.xml"/></Relationships>',
		'xl/sharedStrings.xml':
			'<sst><si><t>Households by size</t></si><si><t>2025 Estimate</t></si><si><t>2025 CI +/-</t></si><si><r><t>2024 </t></r><r><t>Estimate</t></r></si><si><t>All households</t></si></sst>',
		'xl/worksheets/sheet1.xml': '<worksheet><sheetData/></worksheet>',
		'xl/worksheets/sheet2.xml':
			'<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row>' +
			'<row r="12"><c r="B12" t="s"><v>1</v></c><c r="C12" t="s"><v>2</v></c><c r="D12" t="s"><v>3</v></c></row>' +
			'<row r="13"><c r="A13" t="s"><v>4</v></c><c r="B13"><v>29003</v></c><c r="C13"><v>120</v></c><c r="D13"><v>28609</v></c></row>' +
			'</sheetData></worksheet>'
	});
	it('reads the "All households" row under the year estimates', () => {
		expect(onsHouseholds(readXlsxSheet(workbook, '5'))).toEqual({ '2024': 28609, '2025': 29003 });
	});
	it('fails on a missing sheet or row', () => {
		expect(() => readXlsxSheet(workbook, '6')).toThrow(/no sheet/);
		expect(() => onsHouseholds(readXlsxSheet(workbook, 'Contents'))).toThrow(/All households/);
	});
	it('finds the single workbook link on the dataset page', () => {
		const page =
			'<a href="/file?uri=/x/current/fh2025.xlsx">xlsx</a> <a href="/file?uri=/x/current/fh2025.xlsx">again</a>';
		expect(onsXlsxLink(page)).toBe('https://www.ons.gov.uk/file?uri=/x/current/fh2025.xlsx');
		expect(() => onsXlsxLink(page + '<a href="/b.xlsx">')).toThrow();
	});
	it('numbers columns', () => {
		expect([columnIndex('A1'), columnIndex('Z9'), columnIndex('AB12')]).toEqual([0, 25, 27]);
	});
});
