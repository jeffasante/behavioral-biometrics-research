const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');

puppeteer.use(StealthPlugin());

(async () => {
  console.log('Starting Brave Browser Bot...');
  
  const browser = await puppeteer.launch({ 
    headless: false, // Brave usually needs to be visible
    executablePath: '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    args: ['--no-sandbox'] 
  });
  
  const page = await browser.newPage();
  
  // Set a normal viewport
  await page.setViewport({ width: 1280, height: 800 });
  
  console.log('Navigating to target...');
  await page.goto('http://localhost:5173');

  // Wait for the page to load
  await page.waitForSelector('.analyze-btn');

  console.log('Clicking "Run Analysis"...');
  await page.click('.analyze-btn');

  // Wait for results
  try {
    await page.waitForSelector('.score-display', { timeout: 10000 });
    
    const score = await page.$eval('.score-display', el => el.textContent);
    const verdict = await page.$eval('.sticker-badge:not(:first-child)', el => el.textContent);
    
    console.log('\n--- ATTACK REPORT ---');
    console.log(`Trust Score: ${score}`);
    console.log(`Verdict: ${verdict}`);
    
    const flags = await page.$$eval('.flag-row', rows => rows.map(row => row.textContent));
    if (flags.length > 0) {
        console.log('Detection Reasons:');
        flags.forEach(f => console.log(`- ${f}`));
    } else {
        console.log('No flags raised!');
    }

  } catch (e) {
    console.log('Timed out waiting for results.');
  }

  // Keep it open for a few seconds so you can see it
  await new Promise(r => setTimeout(r, 5000));
  await browser.close();
})();
