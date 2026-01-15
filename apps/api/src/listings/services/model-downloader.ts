import * as https from 'https';
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

const writeFile = promisify(fs.writeFile);
const mkdir = promisify(fs.mkdir);

/**
 * Download file using Node's built-in https module
 * This bypasses fetch issues in TensorFlow
 */
export async function downloadFile(url: string, destPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;

    const request = client.get(url, (response) => {
      // Handle redirects
      if (response.statusCode === 301 || response.statusCode === 302) {
        const redirectUrl = response.headers.location;
        if (redirectUrl) {
          return downloadFile(redirectUrl, destPath).then(resolve).catch(reject);
        }
      }

      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download: ${response.statusCode}`));
        return;
      }

      const chunks: Buffer[] = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', async () => {
        try {
          await writeFile(destPath, Buffer.concat(chunks));
          resolve();
        } catch (error) {
          reject(error);
        }
      });
    });

    request.on('error', reject);
    request.setTimeout(30000, () => {
      request.destroy();
      reject(new Error('Download timeout'));
    });
  });
}

/**
 * Download NSFW.js model files to local directory
 */
export async function downloadNSFWModel(modelDir: string): Promise<boolean> {
  try {
    // Create model directory
    await mkdir(modelDir, { recursive: true });

    // Model URLs (try multiple sources)
    const modelSources = [
      {
        name: 'Quant Model (Recommended)',
        baseUrl: 'https://raw.githubusercontent.com/gantman/nsfw_model/master/nsfw_mobilenet/quant_nsfw_mobilenet/',
        files: ['model.json', 'group1-shard1of1.bin'],
      },
      {
        name: 'MobileNet v2',
        baseUrl: 'https://raw.githubusercontent.com/gantman/nsfw_model/master/nsfw_mobilenet/mobilenet_v2/',
        files: ['model.json', 'group1-shard1of1.bin'],
      },
    ];

    for (const source of modelSources) {
      console.log(`Trying to download from: ${source.name}...`);

      try {
        for (const file of source.files) {
          const url = `${source.baseUrl}${file}`;
          const destPath = path.join(modelDir, file);

          console.log(`  Downloading ${file}...`);
          await downloadFile(url, destPath);
          console.log(`  ✅ Downloaded ${file}`);
        }

        console.log(`✅ Successfully downloaded ${source.name} model`);
        return true;
      } catch (error) {
        console.log(`  ❌ Failed to download ${source.name}: ${error instanceof Error ? error.message : String(error)}`);
        continue;
      }
    }

    return false;
  } catch (error) {
    console.error('Failed to download NSFW model:', error);
    return false;
  }
}
