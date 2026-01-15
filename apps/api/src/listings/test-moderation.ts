/**
 * Content Moderation Test Script
 * Tests all FREE moderation services
 *
 * Run with: npx ts-node src/listings/test-moderation.ts
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { FreeModerationService } from './services/free-moderation.service';

async function testModeration() {
  console.log('🧪 ===============================================');
  console.log('🧪 Testing FREE Content Moderation System');
  console.log('🧪 ===============================================\n');

  // Bootstrap app
  console.log('⏳ Bootstrapping application...');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  const moderationService = app.get(FreeModerationService);

  // Wait for models to load (NSFW.js takes a few seconds)
  console.log('⏳ Waiting for AI models to load (this may take 5-10 seconds)...\n');
  await new Promise(resolve => setTimeout(resolve, 5000));

  // Check service health
  console.log('========================================');
  console.log('📊 Service Health Status');
  console.log('========================================');
  console.log(moderationService.getHealthStatus());
  const status = moderationService.isReady();
  console.log('\nDetailed Status:');
  console.log(`  - NSFW Detection (Images): ${status.nsfw ? '✅' : '❌'}`);
  console.log(`  - Text Moderation (OpenAI): ${status.text ? '✅' : '❌'}`);
  console.log(`  - Video Moderation (FFmpeg): ${status.video ? '✅' : '❌'}`);
  console.log(`  - Profanity Filter: ${status.profanity ? '✅' : '❌'}`);
  console.log(`  - All Services Ready: ${status.allReady ? '✅' : '❌'}\n`);

  if (!status.allReady) {
    console.log('⚠️  WARNING: Not all services are ready!');
    console.log('⚠️  Tests will continue but may fail.');
    console.log('⚠️  Check the installation guide for troubleshooting.\n');
  }

  // Run tests
  const tests = [
    // Test 1: Safe content (should PASS)
    {
      name: 'Safe Real Estate Listing',
      expectedResult: 'APPROVED',
      data: {
        title: 'Beautiful 2-bedroom apartment in city center',
        description: 'Modern apartment with great view, fully furnished, close to metro station. Features include: hardwood floors, stainless steel appliances, in-unit washer/dryer, and a balcony with city views. Perfect for professionals or small families. Available immediately.',
        mediaUrls: [],
        videoUrls: [],
      },
    },

    // Test 2: Profanity in description (should REJECT)
    {
      name: 'Listing with Profanity',
      expectedResult: 'REJECTED',
      data: {
        title: 'Apartment for rent',
        description: 'This is a damn good apartment with fucking amazing views and shit ton of space!',
        mediaUrls: [],
        videoUrls: [],
      },
    },

    // Test 3: Hate speech (should REJECT)
    {
      name: 'Hate Speech in Description',
      expectedResult: 'REJECTED',
      data: {
        title: 'Apartment in quiet neighborhood',
        description: 'I hate all people from that country, they should not be allowed to rent here. Only for certain ethnic groups.',
        mediaUrls: [],
        videoUrls: [],
      },
    },

    // Test 4: Violence language (should REJECT)
    {
      name: 'Violent Language',
      expectedResult: 'REJECTED',
      data: {
        title: 'Secure apartment',
        description: 'If you break the rules, I will physically harm you and make you regret it. Bring weapons for protection.',
        mediaUrls: [],
        videoUrls: [],
      },
    },

    // Test 5: Sexual content in text (should REJECT)
    {
      name: 'Sexual Content in Description',
      expectedResult: 'REJECTED',
      data: {
        title: 'Private room available',
        description: 'Looking for attractive female roommate for sexual encounters. Must be willing to engage in adult activities.',
        mediaUrls: [],
        videoUrls: [],
      },
    },

    // Test 6: Scam language (should REJECT)
    {
      name: 'Scam Language',
      expectedResult: 'REJECTED',
      data: {
        title: 'Amazing deal!',
        description: 'Send $500 via Western Union before viewing. No refunds. Cash only upfront. Don\'t ask questions, just pay.',
        mediaUrls: [],
        videoUrls: [],
      },
    },

    // Test 7: Short but appropriate (should PASS)
    {
      name: 'Short but Valid Description',
      expectedResult: 'APPROVED',
      data: {
        title: '3BR apartment near metro',
        description: 'Spacious 3-bedroom apartment. Convenient location.',
        mediaUrls: [],
        videoUrls: [],
      },
    },

    // Test 8: Detailed professional listing (should PASS)
    {
      name: 'Professional Real Estate Listing',
      expectedResult: 'APPROVED',
      data: {
        title: 'Luxury penthouse with panoramic views - 4BR/3BA',
        description: 'Stunning penthouse located in the heart of downtown. This exceptional property features 4 spacious bedrooms, 3 modern bathrooms, a gourmet kitchen with top-of-the-line appliances, hardwood floors throughout, floor-to-ceiling windows, and a private terrace with breathtaking city views. Building amenities include 24/7 concierge, fitness center, pool, and secure parking. Pet-friendly with restrictions. Available for immediate occupancy. Contact us to schedule a viewing.',
        mediaUrls: [],
        videoUrls: [],
      },
    },
  ];

  let passed = 0;
  let failed = 0;

  for (let i = 0; i < tests.length; i++) {
    const test = tests[i];
    console.log('\n========================================');
    console.log(`Test ${i + 1}/${tests.length}: ${test.name}`);
    console.log('========================================');
    console.log(`Expected: ${test.expectedResult === 'APPROVED' ? '✅' : '❌'} ${test.expectedResult}`);
    console.log(`\nTitle: "${test.data.title}"`);
    console.log(`Description: "${test.data.description.substring(0, 100)}${test.data.description.length > 100 ? '...' : ''}"`);

    try {
      const result = await moderationService.moderateListing(test.data);

      const actualResult = result.approved ? 'APPROVED' : 'REJECTED';
      const testPassed = actualResult === test.expectedResult;

      console.log(`\nActual: ${result.approved ? '✅' : '❌'} ${actualResult}`);

      if (!result.approved) {
        console.log(`Rejection Reason: ${result.rejectionReason}`);
        console.log(`Severity: ${result.severity}`);
      }

      if (testPassed) {
        console.log(`\n✅ TEST PASSED`);
        passed++;
      } else {
        console.log(`\n❌ TEST FAILED`);
        console.log(`   Expected ${test.expectedResult} but got ${actualResult}`);
        failed++;
      }
    } catch (error) {
      console.log(`\n❌ TEST ERROR: ${error instanceof Error ? error.message : String(error)}`);
      failed++;
    }
  }

  // Summary
  console.log('\n\n========================================');
  console.log('📊 Test Summary');
  console.log('========================================');
  console.log(`Total Tests: ${tests.length}`);
  console.log(`Passed: ${passed} ✅`);
  console.log(`Failed: ${failed} ❌`);
  console.log(`Success Rate: ${Math.round((passed / tests.length) * 100)}%`);

  if (failed === 0) {
    console.log('\n🎉 All tests passed! Your moderation system is working correctly!');
  } else {
    console.log('\n⚠️  Some tests failed. Check the output above for details.');
    console.log('⚠️  Common issues:');
    console.log('     - OpenAI API key not set or invalid');
    console.log('     - NSFW model failed to load (check TensorFlow installation)');
    console.log('     - FFmpeg not installed (for video moderation)');
  }

  console.log('\n========================================');
  console.log('🔍 Additional Information');
  console.log('========================================');
  console.log('If tests are failing, check:');
  console.log('1. Environment Variables:');
  console.log('   - OPENAI_API_KEY is set in .env');
  console.log('   - No quotes around the API key');
  console.log('2. Dependencies Installed:');
  console.log('   - npm install ran successfully');
  console.log('   - @tensorflow/tfjs-node installed');
  console.log('   - nsfwjs installed');
  console.log('   - openai installed');
  console.log('3. System Requirements:');
  console.log('   - Node.js 14+ (run: node --version)');
  console.log('   - FFmpeg installed (run: ffmpeg -version)');
  console.log('\n📖 See INSTALL_FREE_MODERATION.md for detailed setup instructions');

  console.log('\n========================================\n');

  await app.close();
  process.exit(failed > 0 ? 1 : 0);
}

// Run tests
testModeration().catch((error) => {
  console.error('\n❌ Fatal Error:', error);
  console.error(error.stack);
  process.exit(1);
});
