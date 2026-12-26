import { defineConfig } from '@playwright/test';
import { SITE } from './lib.mjs';

// LABEL names the set of records (one per theme). MODE=baseline writes them,
// anything else compares the site against them.
const label = process.env.LABEL || 'twentytwentyfive';
const baseline = 'baseline' === process.env.MODE;

export default defineConfig( {
	testDir: '.',
	testMatch: 'record.spec.mjs',
	globalSetup: './global-setup.mjs',
	timeout: 120000,
	workers: 4,
	fullyParallel: true,
	retries: 0,
	updateSnapshots: baseline ? 'all' : 'none',
	snapshotPathTemplate: `records/${ label }/{arg}{ext}`,
	outputDir: 'report/output',
	reporter: [ [ 'list' ], [ 'html', { outputFolder: 'report/html', open: 'never' } ], [ 'json', { outputFile: 'report/results.json' } ] ],
	expect: {
		toHaveScreenshot: { animations: 'disabled', caret: 'hide' },
	},
	use: {
		baseURL: SITE,
		// CHANNEL=chrome runs the installed Chrome, when the browsers of Playwright are not on this computer.
		channel: process.env.CHANNEL,
		deviceScaleFactor: 1,
		reducedMotion: 'reduce',
	},
} );
