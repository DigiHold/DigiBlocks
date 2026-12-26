import { chromium } from '@playwright/test';
import { login } from './lib.mjs';

export default async function globalSetup() {
	const browser = await chromium.launch( { channel: process.env.CHANNEL } );
	await login( browser );
	await browser.close();
}
