import type { Reference } from '#lib/ui/index.js';

/** The work behind Phase Planes: a short reference, its link, and what it changed here. */
export const REFERENCES: readonly Reference[] = [
	{
		cite: 'Strogatz, S. H. (2024).',
		title: 'Nonlinear Dynamics and Chaos (3rd ed.).',
		venue: 'CRC Press.',
		href: 'https://www.routledge.com/Nonlinear-Dynamics-and-Chaos-With-Applications-to-Physics-Biology-Chemistry-and-Engineering/Strogatz/p/book/9780367026509',
		impact: 'The trace–determinant classification, nullclines and most presets.'
	},
	{
		cite: 'Hirsch, M. W., Smale, S. & Devaney, R. L. (2013).',
		title: 'Differential Equations, Dynamical Systems, and an Introduction to Chaos.',
		venue: 'Academic Press.',
		href: 'https://doi.org/10.1016/C2009-0-61160-0',
		impact: 'The trace–determinant plane as a map of linear systems.'
	},
	{
		cite: 'Hartman, P. (1960).',
		title: 'A lemma in the theory of structural stability of differential equations.',
		venue: 'Proc. AMS 11(4).',
		href: 'https://doi.org/10.1090/S0002-9939-1960-0121542-7',
		impact: 'Why only hyperbolic equilibria get a type from their linearisation.'
	},
	{
		cite: 'Dormand, J. R. & Prince, P. J. (1980).',
		title: 'A family of embedded Runge–Kutta formulae.',
		venue: 'J. Comput. Appl. Math. 6(1).',
		href: 'https://doi.org/10.1016/0771-050X(80)90013-3',
		impact: 'The adaptive solver behind every trajectory.'
	},
	{
		cite: 'Lorensen, W. E. & Cline, H. E. (1987).',
		title: 'Marching cubes.',
		venue: 'ACM SIGGRAPH Computer Graphics 21(4).',
		href: 'https://doi.org/10.1145/37402.37422',
		impact: 'Its 2D case, marching squares, draws the nullclines.'
	}
];
