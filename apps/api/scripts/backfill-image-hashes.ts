import * as dotenv from 'dotenv';
import * as path from 'path';
import * as https from 'https';
import * as http from 'http';
import sharp from 'sharp';
import { Media, AppDataSource } from '@apartments/database';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

/**
 * Download image from URL
 */
function downloadImage(url: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const protocol = url.startsWith('https') ? https : http;
      protocol.get(url, (response) => {
        if (response.statusCode !== 200) {
          reject(new Error(`Failed to download image: ${response.statusCode}`));
          return;
        }
        const chunks: Buffer[] = [];
        response.on('data', (chunk) => chunks.push(chunk));
        response.on('end', () => resolve(Buffer.concat(chunks)));
        response.on('error', reject);
      }).on('error', reject);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Generate dHash for an image
 */
async function generateImageHash(imageUrl: string): Promise<string | null> {
  try {
    const imageBuffer = await downloadImage(imageUrl);
    if (!imageBuffer) {
      return null;
    }

    // Resize to 9x8 for dHash
    const resized = await sharp(imageBuffer)
      .resize(9, 8, { fit: 'fill' })
      .grayscale()
      .raw()
      .toBuffer();

    // Calculate difference hash
    let hash = '';
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const left = resized[row * 9 + col];
        const right = resized[row * 9 + col + 1];
        hash += left < right ? '1' : '0';
      }
    }

    // Convert binary to hex
    const hexHash = BigInt('0b' + hash).toString(16).padStart(16, '0');
    return hexHash;
  } catch (error) {
    console.error(`Error generating hash for ${imageUrl}:`, error);
    return null;
  }
}

async function backfillImageHashes() {
  // Initialize database connection
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
  
  const mediaRepository = AppDataSource.getRepository(Media);

  console.log('🔄 Starting image hash backfill...\n');

  // Find all media records without image hashes
  const mediaWithoutHashes = await mediaRepository.find({
    where: [
      { imageHash: null },
      { imageHash: '' },
    ],
  });

  console.log(`📊 Found ${mediaWithoutHashes.length} media records without hashes\n`);

  let successCount = 0;
  let errorCount = 0;

  for (const media of mediaWithoutHashes) {
    if (!media.url || media.type !== 'image') {
      continue;
    }

    try {
      console.log(`Processing media ${media.id} (listing: ${media.listingId})...`);
      
      // Generate hash from URL
      const hash = await generateImageHash(media.url);
      
      if (hash) {
        media.imageHash = hash;
        await mediaRepository.save(media);
        console.log(`✅ Generated hash for media ${media.id}: ${hash.substring(0, 8)}...`);
        successCount++;
      } else {
        console.warn(`⚠️ Failed to generate hash for media ${media.id}`);
        errorCount++;
      }
    } catch (error: any) {
      console.error(`❌ Error processing media ${media.id}:`, error.message);
      errorCount++;
    }
  }

  console.log(`\n✅ Backfill complete!`);
  console.log(`   Success: ${successCount}`);
  console.log(`   Errors: ${errorCount}`);
  console.log(`   Total: ${mediaWithoutHashes.length}`);

  await AppDataSource.destroy();
}

backfillImageHashes().catch(console.error);

