const puppeteer = require('puppeteer');

(async () => {
  console.log('Starting Basic Puppeteer Bot (No Stealth)...');
  
  const browser = await puppeteer.launch({ 
    headless: "new",
    args: ['--no-sandbox'] 
  });
  
  const page = await browser.newPage();
  
  console.log('Navigating to target...');
  await page.goto('http://localhost:5173');

  await page.waitForSelector('.analyze-btn');
  console.log('Clicking "Run Analysis"...');
  await page.click('.analyze-btn');

  try {
    await page.waitForSelector('.score-display', { timeout: 5000 });
    const score = await page.$eval('.score-display', el => el.textContent);
    const verdict = await page.$eval('.sticker-badge:not(:first-child)', el => el.textContent);
    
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
