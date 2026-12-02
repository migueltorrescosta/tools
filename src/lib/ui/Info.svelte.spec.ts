import { page, userEvent } from 'vitest/browser';
import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Info from './Info.svelte';

const topic = { title: 'Inputs', text: ["The numbers you're unsure about."] };

describe('Info', () => {
	it('opens its topic on a press and closes on Escape, giving the focus back', async () => {
		render(Info, { topic });
		const button = page.getByRole('button', { name: 'About Inputs' });
		await button.click();
		await expect.element(page.getByRole('dialog', { name: 'Inputs' })).toBeVisible();
		await expect.element(button).toHaveAttribute('aria-expanded', 'true');
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(button).toHaveFocus();
	});

	it('closes on a second press', async () => {
		render(Info, { topic });
		const button = page.getByRole('button', { name: 'About Inputs' });
		await button.click();
		await button.click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	});
});
