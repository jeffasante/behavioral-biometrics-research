const { chromium } = require('playwright');

(async () => {
  console.log('Starting Playwright Bot...');
  
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  console.log('Navigating to target...');
  await page.goto('http://localhost:5173');

  await page.waitForSelector('.analyze-btn');
  console.log('Clicking "Run Analysis"...');
  await page.click('.analyze-btn');

  try {
    await page.waitForSelector('.score-display', { timeout: 5000 });
    const score = await page.textContent('.score-display');
    // Playwright selector for the second sticker badge (the result one)
    const verdict = await page.textContent('.sticker-badge:nth-of-type(2)'); 
    
    console.log('\n--- ATTACK REPORT ---');
    console.log(`Trust Score: ${score}`);
    console.log(`Verdict: ${verdict}`);
    
    const flags = await page.$$eval('.flag-row', rows => rows.map(row => row.textContent));
    if (flags.length > 0) {
        console.log('Detection Reasons:');
        flags.forEach(f => console.log(`- ${f}`));
    }

  } catch (e) {
    console.log('Timed out waiting for results.');
  }

  await browser.close();
})();
