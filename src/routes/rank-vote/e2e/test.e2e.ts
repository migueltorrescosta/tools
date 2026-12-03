import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { HELP } from '../lib/help.js';

/** Wait until the page has mounted, so clicks are not lost to hydration. */
async function hydrated(page: Page) {
	await expect(page.locator('.container[data-hydrated]')).toBeVisible();
}

/** Create a 3-choice ballot and return its tally and vote URLs. */
async function createBallot(page: Page) {
	await page.goto('/rank-vote');
	await hydrated(page);
	await page.getByLabel('Title').fill('Lunch');
	// The form starts with two choice inputs; add a third and confirm it rendered
	const third = page.getByLabel('Option 3', { exact: true });
	await expect(async () => {
		if ((await third.count()) === 0) {
			await page.getByRole('button', { name: '+ Add option' }).click();
		}
		await expect(third).toBeVisible({ timeout: 1000 });
	}).toPass();
	await page.getByLabel('Option 1', { exact: true }).fill('Pizza');
	await page.getByLabel('Option 2', { exact: true }).fill('Sushi');
	await page.getByLabel('Option 3', { exact: true }).fill('Tacos');
	await page.getByRole('button', { name: 'Create ballot' }).click();
	await expect(page).toHaveURL(/#tally=/);
	await expect(page).toHaveTitle('Lunch — Rank Vote');
	const tallyURL = page.url();
	return { tallyURL, voteURL: tallyURL.replace('#tally=', '#vote=') };
}

/**
 * Open the vote link (ranking starts Pizza, Sushi, Tacos), move the choice in
 * 0-based row `row` (1 or 2) up one place, and return the resulting code.
 * Row 0's "Move up" is disabled by design.
 */
async function castVote(page: Page, voteURL: string, row: 1 | 2) {
	await page.goto(voteURL);
	await hydrated(page);
	const texts = page.getByRole('list', { name: 'Your ranking' }).getByTestId('ranked-choice');
	// A same-document hash navigation does not reset the ranking: reload to start fresh
	await page.reload();
	await hydrated(page);
	await expect(texts).toHaveText(['Pizza', 'Sushi', 'Tacos']);
	const expected = ['Pizza', 'Sushi', 'Tacos'];
	[expected[row - 1], expected[row]] = [expected[row], expected[row - 1]];
	const moveUp = page.getByRole('button', { name: 'Move up' }).nth(row);
	await expect(moveUp).toBeEnabled();
	await moveUp.click();
	await expect(texts).toHaveText(expected);
	const code = (await page.getByTestId('vote-code').textContent())?.trim() ?? '';
	expect(code).toMatch(/^[0-9A-Z]{2}$/);
	return code;
}

/** The Setup or Results step of the stepper. */
const step = (page: Page, name: 'Setup' | 'Results') =>
	page.getByRole('list', { name: 'Steps' }).getByRole('button', { name: new RegExp(name) });

/** Replace the paste box's text, going back to Setup first when Results shows. */
async function pasteVotes(page: Page, text: string) {
	// Wait for the tally to load: with saved votes it opens on Results
	await expect(step(page, 'Setup')).toBeVisible();
	if (!(await page.getByLabel('Votes, one per line').isVisible()))
		await step(page, 'Setup').click();
	const box = page.getByLabel('Votes, one per line');
	await expect(box).toBeVisible();
	await box.fill(text);
}

/** The cells of the first-ranked row in the First Past The Post table. */
const fptpFirstCells = (page: Page) =>
	page
		.getByRole('table', { name: 'First Past The Post' })
		.getByRole('row')
		.nth(1)
		.getByRole('cell');

/** Move from Setup to Results. */
const seeResults = (page: Page) => page.getByRole('button', { name: 'See results' }).click();

/** The answer card's heading ("Sushi wins"). */
const answerHeading = (page: Page) => page.getByRole('heading', { level: 3 }).first();

/** No share sheet, so Send my vote copies its message. */
async function withoutShareSheet(page: Page) {
	await page.addInitScript(() => {
		Object.defineProperty(Navigator.prototype, 'share', { value: undefined, configurable: true });
	});
}

test('create, vote, tally: the pasted code decides the winner', async ({ page }) => {
	const { voteURL } = await createBallot(page);
	// A new ballot opens on Setup, with Results out of reach until there is a vote
	await expect(page.getByLabel('Votes, one per line')).toBeVisible();
	await expect(step(page, 'Results')).toBeDisabled();
	await expect(page.getByRole('button', { name: 'See results' })).toBeDisabled();

	// Ranking starts Pizza, Sushi, Tacos; moving Sushi up puts it first
	const code = await castVote(page, voteURL, 1);

	await page.getByRole('link', { name: '← Tally' }).click();
	await expect(page).toHaveURL(/#tally=/);
	await pasteVotes(page, `Ann ${code}`);

	await expect(page.getByTestId('vote-count')).toHaveText('1 vote');
	await expect(page.getByTestId('voter-names')).toHaveText('· Ann');
	await seeResults(page);
	await expect(answerHeading(page)).toHaveText('Sushi wins');
	await expect(page.getByTestId('answer')).toHaveText(
		'Sushi beats every other option head to head.'
	);
	await expect(page.getByTestId('votes-summary')).toHaveText('1 vote · 3 options · ranked');

	// Count by method opens on First Past The Post
	await expect(fptpFirstCells(page).nth(0)).toHaveText('1');
	await expect(fptpFirstCells(page).nth(1)).toHaveText('Sushi');
});

test('shows "0 votes" and names the lines it cannot read', async ({ page }) => {
	const { voteURL, tallyURL } = await createBallot(page);
	await expect(page.getByTestId('vote-count')).toHaveText('0 votes');

	const code = await castVote(page, voteURL, 2);
	await page.goto(tallyURL);
	await hydrated(page);

	// Change the first character: the check symbol must catch it
	const typo = (code[0] === '0' ? '1' : '0') + code.slice(1);
	await pasteVotes(page, `Ann ${code}\n\nBob ${typo}\nthanks!`);
	await expect(page.getByTestId('paste-status')).toHaveText(
		'1 vote read · 2 lines not recognised (lines 3, 4)'
	);
	await expect(page.getByText(`Line 3: Bob ${typo}`)).toBeVisible();
	await expect(page.getByTestId('vote-count')).toHaveText('1 vote');

	// Fixing the line clears the warning
	await pasteVotes(page, `Ann ${code}\nBob ${code}`);
	await expect(page.getByTestId('paste-status')).toHaveText('2 votes read');
});

test('pasted votes survive a reload and a trip to the vote page', async ({ page }) => {
	const { voteURL, tallyURL } = await createBallot(page);
	const first = await castVote(page, voteURL, 1);
	const second = await castVote(page, voteURL, 2);

	await page.goto(tallyURL);
	await hydrated(page);
	const text = `Ann ${first}\nBob ${second}\nnot a vote`;
	await pasteVotes(page, text);
	await expect(page.getByTestId('vote-count')).toHaveText('2 votes');

	await page.reload();
	await hydrated(page);
	// With votes saved, the tally opens on Results
	await expect(page.getByTestId('votes-summary')).toHaveText(
		'2 votes · 3 options · ranked · 1 line not read'
	);
	await expect(page.getByLabel('Votes, one per line')).toBeHidden();
	await step(page, 'Setup').click();
	await expect(page.getByLabel('Votes, one per line')).toHaveValue(text);

	await page.goto(voteURL);
	await hydrated(page);
	await page.getByRole('link', { name: '← Tally' }).click();
	await expect(page.getByTestId('votes-summary')).toHaveText(
		'2 votes · 3 options · ranked · 1 line not read'
	);
});

test('Send my vote copies a message that the paste box reads back', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await withoutShareSheet(page);
	const { voteURL, tallyURL } = await createBallot(page);
	const code = await castVote(page, voteURL, 1);

	await page.getByRole('button', { name: 'Send my vote' }).click();
	const message = `My vote for Lunch: ${code}`;
	await expect(page.getByRole('status').filter({ hasText: 'Copied' })).toContainText(message);
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(message);

	// Pasted whole, with a chat prefix, and again later under the same name: one vote from Cat
	await page.goto(tallyURL);
	await hydrated(page);
	await pasteVotes(page, `${message}\nCat: ${message}\n[10:32] Cat: ${message}`);
	await expect(page.getByTestId('vote-count')).toHaveText('3 votes');
	await pasteVotes(page, `${message}\nCat: ${message}\nCat ${code}`);
	await expect(page.getByTestId('vote-count')).toHaveText('2 votes');
	await expect(page.getByTestId('voter-names')).toHaveText('· Voter 1, Cat');
	await expect(page.getByText('A later line replaces the earlier vote from Cat.')).toBeVisible();
	await seeResults(page);
	await expect(answerHeading(page)).toHaveText('Sushi wins');
});

test('Send my vote opens the share sheet when there is one', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(Navigator.prototype, 'share', {
			configurable: true,
			value: async (data: ShareData) => {
				(window as unknown as { shared: string }).shared = data.text ?? '';
			}
		});
	});
	const { voteURL } = await createBallot(page);
	const code = await castVote(page, voteURL, 2);
	await page.getByRole('button', { name: 'Send my vote' }).click();
	await expect
		.poll(() => page.evaluate(() => (window as unknown as { shared?: string }).shared))
		.toBe(`My vote for Lunch: ${code}`);
	await expect(page.getByText('Copied')).toHaveCount(0);
});

test('the copy icon copies the vote link and shows a tick', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	const { voteURL } = await createBallot(page);
	await expect(page.getByRole('button', { name: 'Vote yourself' })).toHaveCount(0);
	const copy = page.getByRole('button', { name: 'Copy vote link' });
	await copy.click();
	await expect(page.getByRole('status').filter({ hasText: /^Copied$/ })).toBeAttached();
	expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(voteURL);
	// The tick goes back to the copy icon after two seconds
	await expect(page.getByRole('status').filter({ hasText: /^Copied$/ })).toHaveCount(0, {
		timeout: 4000
	});
});

test('a corrupted ballot link shows an error', async ({ page }) => {
	const { tallyURL } = await createBallot(page);
	await page.goto(tallyURL.replace(/#tally=(.{4})/, '#tally=$1xx'));
	await hydrated(page);
	await expect(page.getByText('Invalid ballot link')).toBeVisible();
	await page.getByRole('link', { name: 'Create a new ballot' }).click();
	await expect(page).toHaveURL(/#create$/);
	await expect(page.getByLabel('Title')).toBeVisible();
});

test('duplicate choices cannot be submitted', async ({ page }) => {
	await page.goto('/rank-vote');
	await hydrated(page);
	await page.getByLabel('Title').fill('Dupes');
	await page.getByLabel('Option 1', { exact: true }).fill('Pizza');
	await page.getByLabel('Option 2', { exact: true }).fill(' pizza');
	await expect(page.getByRole('alert')).toContainText('Options must all be different.');
	await expect(page.getByRole('button', { name: 'Create ballot' })).toBeDisabled();
});

test('page heading and the QR dialog: Esc closes it and focus returns to the trigger', async ({
	page
}) => {
	await createBallot(page);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Rank Vote');
	const trigger = page.getByRole('button', { name: 'QR code' });
	await trigger.click();
	const dialog = page.getByRole('dialog', { name: 'Scan to vote' });
	await expect(dialog).toBeVisible();
	await expect(dialog.getByRole('img', { name: /QR code/ })).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(dialog).toBeHidden();
	await expect(trigger).toBeFocused();

	await trigger.click();
	await dialog.getByRole('button', { name: 'Close' }).click();
	await expect(dialog).toBeHidden();
	await expect(trigger).toBeFocused();
});

/** Open the ⓘ with this button name and check its popover's title, then close it. */
async function checkInfo(page: Page, name: string, title: string) {
	const button = page.getByRole('button', { name });
	await button.click();
	const pop = page.getByRole('dialog', { name: title });
	await expect(pop).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(pop).toBeHidden();
	await expect(button).toBeFocused();
}

test('each ⓘ opens its help', async ({ page }) => {
	await page.goto('/rank-vote');
	await hydrated(page);
	await checkInfo(page, 'About Ranked vote', HELP.ballot.title);
	const { voteURL } = await createBallot(page);
	await checkInfo(page, 'About Vote lines', HELP.votes.title);
	const code = await castVote(page, voteURL, 1);
	await page.getByRole('link', { name: '← Tally' }).click();
	await pasteVotes(page, `Ann ${code}`);
	await seeResults(page);
	await checkInfo(page, 'About Counting methods', HELP.methods.title);
	// Its More link opens How it works
	await page.getByRole('button', { name: 'About Counting methods' }).click();
	await page.getByRole('link', { name: 'More in How it works' }).click();
	await expect(page.locator('details#how')).toHaveAttribute('open', '');
});

test('icon buttons name themselves in a tooltip', async ({ page }) => {
	const { voteURL } = await createBallot(page);
	await page.getByRole('button', { name: 'Copy vote link' }).hover();
	await expect(page.getByRole('tooltip')).toHaveText('Copy vote link');
	await page.goto(voteURL);
	await page.reload();
	await hydrated(page);
	await page.getByRole('button', { name: 'Move down: Pizza' }).hover();
	await expect(page.getByRole('tooltip')).toHaveText('Move down: Pizza');
	await page.goto('/rank-vote#create');
	await page.reload();
	await hydrated(page);
	await page.getByRole('button', { name: '+ Add option' }).click();
	await page.getByRole('button', { name: 'Remove option 3' }).hover();
	await expect(page.getByRole('tooltip')).toHaveText('Remove option 3');
});

/** Open the page and pick a vote file with this name and text. */
async function uploadFile(page: Page, name: string, text: string) {
	await page.goto('/rank-vote#upload');
	await hydrated(page);
	await page.getByLabel('Vote file', { exact: true }).setInputFiles({
		name,
		mimeType: 'text/plain',
		buffer: Buffer.from(text)
	});
	await expect(page).toHaveURL(/#file$/);
	await expect(page.getByRole('heading', { name })).toBeVisible();
}

const TENNESSEE = `=Memph:[Memphis]
=Nash:[Nashville]
=Chat:[Chattanooga]
=Knox:[Knoxville]
42:Memph>Nash>Chat>Knox
26:Nash>Chat>Knox>Memph
15:Chat>Knox>Nash>Memph
17:Knox>Chat>Nash>Memph
`;

test('a vote file: checked, counted every way, and kept on reload', async ({ page }) => {
	await uploadFile(page, 'tennessee.abif', TENNESSEE);
	// Nothing is counted until Setup moves on to Results
	await expect(page.getByLabel('Format', { exact: true })).toHaveValue('lines');
	await expect(page.getByTestId('file-choices')).toHaveText(
		'Memphis, Nashville, Chattanooga, Knoxville'
	);
	await expect(page.getByTestId('file-kind')).toHaveText(
		'Ranked: each voter put the options in order.'
	);
	await expect(page.getByTestId('file-voters')).toHaveText('100');
	const preview = page.getByRole('table', { name: 'Ballots, as read' });
	await expect(preview.getByRole('row').nth(1)).toContainText(
		'42 × Memphis > Nashville > Chattanooga > Knoxville'
	);
	await expect(page.getByTestId('answer')).toHaveCount(0);
	await page.getByRole('button', { name: 'See results' }).click();

	await expect(page.getByRole('heading', { level: 3, name: 'Nashville wins' })).toBeVisible();
	await expect(page.getByRole('list', { name: 'Head to head' })).toBeVisible();
	const winners = page.getByRole('list', { name: 'Winners by method' }).getByRole('listitem');
	await expect(winners).toHaveCount(3);
	await expect(winners.first()).toContainText('Nashville');
	await expect(winners.filter({ hasText: 'Knoxville' })).toContainText('Instant Runoff');

	// A method name opens its full count, with a link that explains it
	await winners
		.filter({ hasText: 'Knoxville' })
		.getByRole('button', { name: 'Instant Runoff' })
		.click();
	await expect(page.getByLabel('Show the count for')).toHaveValue('irv');
	await expect(page.getByRole('link', { name: 'How Instant Runoff works' })).toHaveAttribute(
		'href',
		/wikipedia\.org/
	);
	await expect(page.getByRole('table', { name: 'Instant Runoff', exact: true })).toContainText(
		'Knoxville'
	);

	// Several seats: every Droop rule fills the 2 seats with Memphis and Nashville
	await page.getByText('Several seats', { exact: true }).click();
	await expect(
		page.getByRole('heading', { level: 3, name: 'Memphis and Nashville win' })
	).toBeVisible();
	await expect(page.getByTestId('seats-answer')).toHaveText(
		'Every STV rule fills the 2 seats this way.'
	);
	await expect(page.getByTestId('stv-elected')).toHaveText('Elected: Memphis and Nashville');
	// The Hare quota gives a seat to Knoxville instead (listed in the order elected)
	await page.getByText('Hare', { exact: true }).click();
	await expect(page.getByTestId('stv-elected')).toHaveText('Elected: Knoxville and Memphis');
	await page.getByText('Droop', { exact: true }).click();
	await page.getByLabel('Seats', { exact: true }).fill('3');
	await expect(page.getByTestId('stv-elected')).toContainText('Memphis, Nashville and');
	await page.getByLabel('Show the count for').selectOption('meek');
	await expect(page.getByRole('link', { name: 'How Meek works' })).toBeVisible();
	await page.getByText('One winner', { exact: true }).click();

	// A reload keeps the file and the count
	await page.reload();
	await hydrated(page);
	await expect(page.getByRole('heading', { level: 3, name: 'Nashville wins' })).toBeVisible();
});

test('a vote file: the check fixes a wrong guess', async ({ page }) => {
	// Numbers from 1 with no gaps read as ranks; as scores the winner changes
	const csv = 'Voter,Alice,Bob,Carol\nAnn,1,2,3\nBen,1,3,2\nCy,3,1,2\n';
	await uploadFile(page, 'votes.csv', csv);
	await expect(page.getByLabel('Marks mean')).toHaveValue('rank');
	await page.getByLabel('Marks mean').selectOption('score');
	await expect(page.getByTestId('file-kind')).toHaveText(
		'Scores: each voter gave each option a number.'
	);

	// A column set to "Not a vote" leaves the choices
	await page.getByText('Columns', { exact: true }).click();
	await page.getByLabel('Carol', { exact: true }).selectOption('ignore');
	await expect(page.getByTestId('file-choices')).toHaveText('Alice, Bob');
	await page.getByLabel('Carol', { exact: true }).selectOption('mark');

	await page.getByRole('button', { name: 'See results' }).click();
	await expect(page.getByRole('heading', { level: 3, name: 'Carol wins' })).toBeVisible();
	await expect(page.getByText('Spread of scores')).toBeVisible();
});

test('a file with no votes says why and cannot be counted', async ({ page }) => {
	await uploadFile(page, 'empty.csv', 'Timestamp\n2026-01-01\n');
	await expect(page.getByRole('status').filter({ hasText: 'No column holds votes' })).toBeVisible();
	await expect(page.getByRole('button', { name: 'See results' })).toBeDisabled();
});

// The a11y suite scans /rank-vote as it opens; the file screens need an upload first
for (const colorScheme of ['light', 'dark'] as const) {
	test(`a vote file: no WCAG 2.2 AA violations in ${colorScheme}, and no sideways scroll`, async ({
		page
	}) => {
		const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
		const scan = async () =>
			(await new AxeBuilder({ page }).withTags(tags).analyze()).violations.map(
				(v) =>
					`${v.id}: ${v.nodes.length} node(s) ${v.nodes.map((x) => x.target.join(' ') + ' ' + x.failureSummary).join('; ')}`
			);
		await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
		await page.setViewportSize({ width: 390, height: 844 });
		await uploadFile(page, 'scores.csv', 'voter;A;B;C\nAnn;5;3;0\nBen;4;5;1\nCy;0;2;5\n');
		await page.getByText('Columns', { exact: true }).click();
		expect(await scan()).toEqual([]);
		await page.getByRole('button', { name: 'See results' }).click();
		await expect(page.getByText('Spread of scores')).toBeVisible();
		expect(await scan()).toEqual([]);
		const fits = () => page.evaluate(() => document.documentElement.scrollWidth);
		expect(await fits()).toBeLessThanOrEqual(390);
		await uploadFile(page, 'tennessee.abif', TENNESSEE);
		await page.getByRole('button', { name: 'See results' }).click();
		await expect(page.getByRole('list', { name: 'Head to head' })).toBeVisible();
		expect(await scan()).toEqual([]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
			390
		);
	});
}

test('the start screen shows one way in at a time and keeps what was typed', async ({ page }) => {
	await page.goto('/rank-vote');
	await hydrated(page);
	await expect(page.getByLabel('Title')).toBeVisible();
	await expect(page.getByLabel('Vote file', { exact: true })).toHaveCount(0);
	await page.getByLabel('Title').fill('Lunch');
	await page.getByText('Count uploaded votes', { exact: true }).click();
	await expect(page).toHaveURL(/#upload$/);
	await expect(page.getByLabel('Vote file', { exact: true })).toBeVisible();
	await expect(page.getByLabel('Title')).toHaveCount(0);
	await page.getByText('Create a new ballot', { exact: true }).click();
	await expect(page.getByLabel('Title')).toHaveValue('Lunch');
});

test('a vote file: pick which lines to check', async ({ page }) => {
	const rows = Array.from(
		{ length: 20 },
		(_, i) => `V${i + 1},${i % 2 ? 'B' : 'A'},${i % 2 ? 'A' : 'B'}`
	);
	await uploadFile(page, 'many.csv', ['Voter,1st choice,2nd choice', ...rows].join('\n'));
	const table = page.getByRole('table', { name: 'Ballots, as read' });
	const lines = table.getByRole('row');
	// A header row and the first five ballots
	await expect(lines).toHaveCount(6);
	await page.getByRole('button', { name: 'Hide line 3' }).click();
	await expect(lines).toHaveCount(5);
	await page.getByRole('button', { name: 'See 3 more votes at random' }).click();
	await expect(lines).toHaveCount(8);
	await page.getByLabel('Show lines').fill('20-21, 99');
	await page.getByRole('button', { name: 'Show', exact: true }).click();
	await expect(page.getByText('No ballot on line 99')).toBeVisible();
	await expect(table.getByRole('row').filter({ hasText: 'V20, B, A' })).toContainText('B > A');
});
