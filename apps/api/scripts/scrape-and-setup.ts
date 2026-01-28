import * as dotenv from 'dotenv';
import * as path from 'path';
import { spawn } from 'child_process';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Master script to:
 * 1. Scrape at least 400 listings across all categories
 * 2. Approve all pending listings
 * 3. Create 30 promotions (10 VIP, 10 Premium, 10 Highlight)
 */
async function scrapeAndSetup() {
  const scriptDir = path.resolve(__dirname);
  const apiDir = path.resolve(__dirname, '../');

  try {
    console.log('🚀 Starting complete setup process...\n');

    // Step 1: Scrape listings - run directly instead of through npm
    console.log('📥 Step 1: Scraping listings from bina.az...');
    console.log('   This will scrape ~420 listings across all categories');
    console.log('   This may take 30-60 minutes, please be patient...\n');
    
    await runScript('scrape-all-types.ts');
    
    console.log('✅ Scraping completed\n');

    // Step 2: Approve all pending listings
    console.log('✅ Step 2: Approving all pending listings...\n');
    
    await runScript('approve-all-pending-listings.ts');
    
    console.log('✅ Approval completed\n');

    // Step 3: Create promotions
    console.log('🌟 Step 3: Creating promotions (10 VIP, 10 Premium, 10 Highlight)...\n');
    
    await runScript('create-promotions.ts');
    
    console.log('✅ Promotions created\n');

    console.log('🎉 Setup complete!');
    console.log('📊 Summary:');
    console.log('   - ~420 listings scraped across all categories');
    console.log('   - All listings approved and published');
    console.log('   - 30 promotions created (10 VIP + 10 Premium + 10 Highlight)');
    console.log('   - Total: ~450 listings ready for testing\n');

    process.exit(0);
  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  }
}

// Helper function to run a script and wait for it to complete
function runScript(scriptName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(__dirname, scriptName);
    const child = spawn('npx', ['ts-node', '-r', 'tsconfig-paths/register', scriptPath], {
      cwd: path.resolve(__dirname, '../'),
      stdio: 'inherit', // Pass through stdout/stderr so we see the output
      shell: true,
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Script ${scriptName} exited with code ${code}`));
      }
    });

    child.on('error', (error) => {
      reject(error);
    });
  });
}

scrapeAndSetup();
