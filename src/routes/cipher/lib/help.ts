import type { InfoTopic } from '#lib/ui/index.js';

/** The ⓘ texts of the Encrypter/Decrypter, each within `INFO_LIMITS`. */
export const HELP = {
	password: {
		title: 'Password',
		text: [
			'Anyone with the password can read the message, so send it separately.',
			'Generate makes a strong random one.'
		]
	},
	keyPair: {
		title: 'Key pair',
		text: [
			'The public key encrypts and only its private key decrypts.',
			'Share the public key freely and keep the private one secret.'
		],
		more: { href: '#how', label: 'More in How it works' }
	},
	algorithm: {
		title: 'Algorithm',
		text: ['Pick how the message is scrambled.'],
		points: [
			'AES-GCM, the default, or AES-CBC: a shared password',
			'RSA-OAEP: a key pair, for short messages',
			'Base64, Hex, ROT13: encodings anyone can reverse'
		],
		more: { href: '#how', label: 'More in How it works' }
	}
} satisfies Record<string, InfoTopic>;
