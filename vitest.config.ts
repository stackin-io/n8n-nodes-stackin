import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		coverage: {
			provider: 'v8',
			include: ['nodes/**/*.ts'],
			thresholds: { lines: 90, statements: 90, functions: 90, branches: 85 },
		},
	},
});
