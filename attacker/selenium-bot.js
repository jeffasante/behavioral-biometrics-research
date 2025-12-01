const { Builder, By, until } = require('selenium-webdriver');
const chrome = require('selenium-webdriver/chrome');

(async function example() {
  console.log('Starting Selenium Bot...');
  
  let options = new chrome.Options();
  options.addArguments('--headless=new'); 
  options.addArguments('--no-sandbox');

  let driver = await new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  try {
    console.log('Navigating to target...');
    await driver.get('http://localhost:5173');

    let button = await driver.wait(until.elementLocated(By.css('.analyze-btn')), 5000);
    console.log('Clicking "Run Analysis"...');
    await button.click();

    await driver.wait(until.elementLocated(By.css('.score-display')), 5000);
    
    let scoreElement = await driver.findElement(By.css('.score-display'));
    let score = await scoreElement.getText();
    
    // Selenium CSS selectors can be tricky with pseudo-classes, so we might grab all badges
    let badges = await driver.findElements(By.css('.sticker-badge'));
    let verdict = "Unknown";
    if (badges.length > 1) {
        verdict = await badges[1].getText();
    }

    console.log('\n--- ATTACK REPORT ---');
    console.log(`Trust Score: ${score}`);
    console.log(`Verdict: ${verdict}`);

    let flags = await driver.findElements(By.css('.flag-row'));
    if (flags.length > 0) {
        console.log('Detection Reasons:');
        for (let flag of flags) {
            console.log(`- ${await flag.getText()}`);
        }
    }

  } catch (e) {
    console.log('Error or Timeout: ' + e.message);
  } finally {
    await driver.quit();
  }
})();
