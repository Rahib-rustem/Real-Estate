/**
 * Package API Testing Script
 * 
 * This script tests all package API endpoints to verify they work correctly.
 * 
 * Usage: npx ts-node apps/api/scripts/test-package-api.ts
 */

import axios from 'axios';
import { URL_ENV_DEFAULTS, resolveServerApiV1Base } from '@apartments/shared';

const API_BASE_URL = resolveServerApiV1Base(process.env, {
  fallbackOrigin: URL_ENV_DEFAULTS.devApiOrigin,
});

interface TestResult {
  name: string;
  status: 'PASS' | 'FAIL';
  message?: string;
  data?: any;
}

const results: TestResult[] = [];

async function testEndpoint(name: string, method: 'GET' | 'POST', url: string, data?: any, headers?: any): Promise<TestResult> {
  try {
    const config: any = {
      method,
      url: `${API_BASE_URL}${url}`,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      timeout: 5000,
    };

    if (data) {
      config.data = data;
    }

    const response = await axios(config);
    
    return {
      name,
      status: response.status >= 200 && response.status < 300 ? 'PASS' : 'FAIL',
      message: `Status: ${response.status}`,
      data: response.data,
    };
  } catch (error: any) {
    return {
      name,
      status: 'FAIL',
      message: error.response 
        ? `Status: ${error.response.status}, ${error.response.data?.message || error.message}`
        : error.message,
    };
  }
}

async function runTests() {
  console.log('🧪 Starting Package API Tests...\n');
  console.log(`API Base URL: ${API_BASE_URL}\n`);

  // Test 1: Get all packages (public)
  console.log('📦 Test 1: GET /packages (public)');
  const test1 = await testEndpoint('Get all packages', 'GET', '/packages');
  results.push(test1);
  console.log(`   ${test1.status === 'PASS' ? '✅' : '❌'} ${test1.name}`);
  if (test1.status === 'PASS') {
    const count = Array.isArray(test1.data) ? test1.data.length : 0;
    console.log(`   Found ${count} packages`);
  } else {
    console.log(`   Error: ${test1.message}`);
  }
  console.log('');

  // Test 2: Get residential complex packages
  console.log('🏢 Test 2: GET /packages?type=residential_complex');
  const test2 = await testEndpoint('Get residential complex packages', 'GET', '/packages?type=residential_complex');
  results.push(test2);
  console.log(`   ${test2.status === 'PASS' ? '✅' : '❌'} ${test2.name}`);
  if (test2.status === 'PASS') {
    const count = Array.isArray(test2.data) ? test2.data.length : 0;
    console.log(`   Found ${count} residential complex packages`);
    if (Array.isArray(test2.data) && test2.data.length > 0) {
      const pkg = test2.data[0];
      console.log(`   Sample: ${pkg.nameAz} (${pkg.price} AZN, ${pkg.serviceBalance} AZN balance, ${pkg.discountPercent}% discount)`);
    }
  } else {
    console.log(`   Error: ${test2.message}`);
  }
  console.log('');

  // Test 3: Get agency packages
  console.log('🏪 Test 3: GET /packages?type=agency');
  const test3 = await testEndpoint('Get agency packages', 'GET', '/packages?type=agency');
  results.push(test3);
  console.log(`   ${test3.status === 'PASS' ? '✅' : '❌'} ${test3.name}`);
  if (test3.status === 'PASS') {
    const count = Array.isArray(test3.data) ? test3.data.length : 0;
    console.log(`   Found ${count} agency packages`);
    if (Array.isArray(test3.data) && test3.data.length > 0) {
      const pkg = test3.data[0];
      console.log(`   Sample: ${pkg.nameAz} (${pkg.price} AZN, ${pkg.serviceBalance} AZN balance, ${pkg.listingBalance || 0} listings, ${pkg.discountPercent}% discount)`);
    }
  } else {
    console.log(`   Error: ${test3.message}`);
  }
  console.log('');

  // Test 4: Get specific package by ID (if we have packages)
  if (test1.status === 'PASS' && Array.isArray(test1.data) && test1.data.length > 0) {
    const packageId = test1.data[0].id;
    console.log(`📋 Test 4: GET /packages/${packageId}`);
    const test4 = await testEndpoint('Get package by ID', 'GET', `/packages/${packageId}`);
    results.push(test4);
    console.log(`   ${test4.status === 'PASS' ? '✅' : '❌'} ${test4.name}`);
    if (test4.status === 'PASS') {
      console.log(`   Package: ${test4.data?.nameAz || test4.data?.name}`);
    } else {
      console.log(`   Error: ${test4.message}`);
    }
    console.log('');
  }

  // Test 5: Test authenticated endpoints (will fail without token, but that's expected)
  console.log('🔐 Test 5: GET /packages/my-packages/all (requires auth)');
  const test5 = await testEndpoint('Get my packages (auth required)', 'GET', '/packages/my-packages/all');
  results.push(test5);
  console.log(`   ${test5.status === 'PASS' ? '✅' : '❌'} ${test5.name}`);
  if (test5.status === 'FAIL' && test5.message?.includes('401') || test5.message?.includes('Unauthorized')) {
    console.log(`   Expected: Requires authentication (401)`);
  } else {
    console.log(`   ${test5.message}`);
  }
  console.log('');

  // Summary
  console.log('📊 Test Summary:');
  const passed = results.filter(r => r.status === 'PASS').length;
  const failed = results.filter(r => r.status === 'FAIL').length;
  console.log(`   Total tests: ${results.length}`);
  console.log(`   Passed: ${passed}`);
  console.log(`   Failed: ${failed}`);
  console.log('');

  if (failed === 0) {
    console.log('✅ All tests passed!');
  } else {
    console.log('⚠️  Some tests failed. Review the output above.');
  }

  return { passed, failed, total: results.length };
}

// Run if executed directly
if (require.main === module) {
  runTests()
    .then((summary) => {
      console.log('\n✅ Test script completed');
      process.exit(summary.failed > 0 ? 1 : 0);
    })
    .catch((error) => {
      console.error('\n❌ Test script failed:', error);
      process.exit(1);
    });
}

export { runTests };
