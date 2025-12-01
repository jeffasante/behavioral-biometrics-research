import inquirer from 'inquirer';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const bots = [
  { name: 'Puppeteer (Basic)', file: 'puppeteer-basic.js' },
  { name: 'Puppeteer (Stealth Plugin)', file: 'puppeteer-stealth.js' },
  { name: 'Playwright (Chromium)', file: 'playwright-bot.js' },
  { name: 'Selenium (Chrome)', file: 'selenium-bot.js' },
  { name: 'Brave Browser (Headful)', file: 'brave-bot.js' },
];

async function runBot(filename) {
  return new Promise((resolve, reject) => {
    const process = spawn('node', [filename], { stdio: 'inherit', cwd: __dirname });
    
    process.on('close', (code) => {
      resolve();
    });
  });
}

async function main() {
  console.clear();
  console.log('HEADLESS HUNTER - ATTACK CONSOLE');
  console.log('========================================');
  
  // Print numbered list
  bots.forEach((bot, index) => {
    console.log(`${index + 1}. ${bot.name}`);
  });
  console.log(`${bots.length + 1}. Exit`);
  console.log('');

  try {
    const { choice } = await inquirer.prompt([
      {
        type: 'number',
        name: 'choice',
        message: 'Enter the number of the attack to run:',
        default: 1,
        validate: (value) => {
          if (value >= 1 && value <= bots.length + 1) return true;
          return 'Please enter a valid number';
        }
      }
    ]);

    if (choice === bots.length + 1) {
      console.log('Exiting...');
      process.exit(0);
    }

    const selectedBot = bots[choice - 1];
    
    if (selectedBot) {
      console.log(`\nLaunching ${selectedBot.name}...\n`);
      await runBot(selectedBot.file);
      
      console.log('\nAttack complete. Press any key to return to menu...');
      process.stdin.setRawMode(true);
      process.stdin.resume();
      process.stdin.once('data', () => {
        process.stdin.setRawMode(false);
        main();
      });
    }
  } catch (error) {
    if (error.isTtyError) {
      // Prompt couldn't be rendered in the current environment
      console.log("Error: Cannot render prompt in this environment.");
    } else if (error.name === 'ExitPromptError') {
      console.log("\nExiting...");
      process.exit(0);
    } else {
      console.error(error);
    }
  }
}

main();
