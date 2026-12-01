import type { InfoTopic } from '#lib/ui/info.js';

/** The JWT Parser's ⓘ texts. */
export const HELP = {
	decoded: {
		title: 'Decoding',
		text: [
			"Anyone can read a JWT's header and payload: they are base64url-encoded, not encrypted.",
			"Don't put secrets in them.",
			'Times such as exp and iat show as dates under the payload.'
		]
	},
	verify: {
		title: 'Signature check',
		text: [
			'A match means the token is unchanged since someone signed it.',
			'Signing it took this secret, or the private key behind this public key.',
			'Nothing leaves your browser.'
		]
	}
} satisfies Record<string, InfoTopic>;
