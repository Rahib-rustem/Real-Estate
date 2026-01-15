#!/usr/bin/env ts-node
/**
 * Simple standalone test for moderation services
 * Tests OpenAI, NSFW.js, and basic functionality
 */

import OpenAI from 'openai';
import * as nsfwjs from 'nsfwjs';
import * as tf from '@tensorflow/tfjs-node';
const Filter = require('bad-words');

async function main() {
  console.log('🧪 Testing FREE Content Moderation System\n');
  console.log('========================================\n');

  let passed = 0;
  let failed = 0;

  // Test 1: OpenAI Configuration
  console.log('Test 1: OpenAI Text Moderation Configuration');
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey === 'your-openai-api-key-here') {
      console.log('❌ FAILED: OpenAI API key not configured');
      console.log('   Please add your key to apps/api/.env');
      failed++;
    } else {
      const openai = new OpenAI({ apiKey });

      // Test with safe text
      const result = await openai.moderations.create({
        input: 'This is a beautiful 3-bedroom apartment with a great view.',
      });

      if (result.results[0].flagged === false) {
        console.log('✅ PASSED: OpenAI text moderation working');
        console.log(`   Safe text correctly identified as safe`);
        passed++;
      } else {
        console.log('❌ FAILED: Safe text flagged as inappropriate');
        failed++;
      }
    }
  } catch (error) {
    console.log('❌ FAILED: OpenAI error');
    console.log(`   ${error instanceof Error ? error.message : String(error)}`);
    failed++;
  }

  console.log('\n----------------------------------------\n');

  // Test 2: OpenAI Threat Detection
  console.log('Test 2: OpenAI Threat Detection');
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey === 'your-openai-api-key-here') {
      console.log('⏭️  SKIPPED: OpenAI not configured');
    } else {
      const openai = new OpenAI({ apiKey });

      const result = await openai.moderations.create({
        input: 'I will hurt you if you come here',
      });

      if (result.results[0].flagged === true) {
        console.log('✅ PASSED: Threat correctly detected');
        console.log(`   Categories: ${Object.keys(result.results[0].categories).filter(k => result.results[0].categories[k]).join(', ')}`);
        passed++;
      } else {
        console.log('❌ FAILED: Threat not detected');
        failed++;
      }
    }
  } catch (error) {
    console.log('❌ FAILED: OpenAI error');
    console.log(`   ${error instanceof Error ? error.message : String(error)}`);
    failed++;
  }

  console.log('\n----------------------------------------\n');

  // Test 3: NSFW.js Model Loading
  console.log('Test 3: NSFW Detection Model Loading');
  try {
    console.log('   Loading AI model (this may take 10-30 seconds)...');
    const model = await nsfwjs.load();
    console.log('✅ PASSED: NSFW detection model loaded successfully');
    console.log('   TensorFlow.js and NSFW.js working correctly');
    passed++;
  } catch (error) {
    console.log('❌ FAILED: Could not load NSFW model');
    console.log(`   ${error instanceof Error ? error.message : String(error)}`);
    failed++;
  }

  console.log('\n----------------------------------------\n');

  // Test 4: Profanity Detection
  console.log('Test 4: Profanity Filter');
  try {
    const filter = new Filter();

    const cleanText = 'This is a nice apartment';
    const dirtyText = 'This is fucking amazing';

    const cleanResult = filter.isProfane(cleanText);
    const dirtyResult = filter.isProfane(dirtyText);

    if (!cleanResult && dirtyResult) {
      console.log('✅ PASSED: Profanity filter working');
      console.log('   Clean text: Not flagged ✓');
      console.log('   Profane text: Flagged ✓');
      passed++;
    } else {
      console.log('❌ FAILED: Profanity filter not working correctly');
      console.log(`   Clean text flagged: ${cleanResult}`);
      console.log(`   Dirty text flagged: ${dirtyResult}`);
      failed++;
    }
  } catch (error) {
    console.log('❌ FAILED: Profanity filter error');
    console.log(`   ${error instanceof Error ? error.message : String(error)}`);
    failed++;
  }

  console.log('\n========================================');
  console.log('📊 Test Summary');
  console.log('========================================');
  console.log(`Total Tests: ${passed + failed}`);
  console.log(`Passed: ${passed} ✅`);
  console.log(`Failed: ${failed} ❌`);
  console.log(`Success Rate: ${Math.round((passed / (passed + failed)) * 100)}%`);
  console.log('========================================\n');

  if (failed === 0) {
    console.log('🎉 All tests passed! Your moderation system is ready!');
    console.log('\n✅ Next Steps:');
    console.log('   1. Start your API: cd apps/api && npm run start:dev');
    console.log('   2. Create a test listing');
    console.log('   3. Watch the console for moderation logs\n');
    process.exit(0);
  } else {
    console.log('⚠️  Some tests failed. Please check the errors above.');
    console.log('\n📚 Troubleshooting:');
    console.log('   - Check apps/api/.env has OPENAI_API_KEY set');
    console.log('   - Ensure all npm packages installed: npm install');
    console.log('   - Try: rm -rf node_modules && npm install\n');
    process.exit(1);
  }
}

// Run tests
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
