const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

puppeteer.use(StealthPlugin());

(async () => {
  console.log('Starting Stealth Bot...');
  
  // Launch the browser
  const browser = await puppeteer.launch({ 
    headless: "new",
    args: ['--no-sandbox'] 
  });
  
  const page = await browser.newPage();
  
  // Set a realistic viewport to avoid the 800x600 detection
  await page.setViewport({ width: 1920, height: 1080 });
  
  // Navigate to the local client
  console.log('Navigating to target...');
  await page.goto('http://localhost:5173');

  // Wait for the page to load
  await page.waitForSelector('.analyze-btn');

  console.log('Clicking "Run Analysis"...');
  await page.click('.analyze-btn');

  // Wait for results
  // We wait for the score display to appear
  try {
    await page.waitForSelector('.score-display', { timeout: 10000 });
    
    // Scrape the result
    const score = await page.$eval('.score-display', el => el.textContent);
    
    // Check for the verdict badge
    const verdict = await page.$eval('.sticker-badge:not(:first-child)', el => el.textContent);
    
    console.log('\n--- ATTACK REPORT ---');
    console.log(`Trust Score: ${score}`);
    console.log(`Verdict: ${verdict}`);
    
    // Check for flags
    const flags = await page.$$eval('.flag-row', rows => rows.map(row => row.textContent));
    if (flags.length > 0) {
        console.log('Detection Reasons:');
        flags.forEach(f => console.log(`- ${f}`));
    } else {
        console.log('No flags raised! Stealth successful?');
    }

  } catch (e) {
    console.log('Timed out waiting for results. The UI might have changed or the server is down.');
    console.error(e.message);
  }

  await browser.close();
})();
