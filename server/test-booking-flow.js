/**
 * Test script for FixMate Dynamic Booking Flow
 * Run with: node test-booking-flow.js
 */

const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api';

// Test tokens (replace with actual tokens)
const TOKENS = {
  customer: '', // Get from login
  admin: '',    // Get from login  
  garage: ''    // Get from login
};

// Test data
const TEST_DATA = {
  serviceRequest: {
    vehicle: {
      vehicleId: '673d1234567890abcdef1234',
      type: '4W',
      name: 'Honda City',
      company: 'Honda',
      color: 'White',
      number: 'KA01AB1234'
    },
    serviceType: 'car-wash',
    mode: 'on-spot',
    location: {
      coordinates: [77.5946, 12.9716],
      address: 'Bangalore, Karnataka',
      city: 'Bangalore',
      pincode: '560001'
    }
  },
  garageIds: [
    '673d1234567890abcdef9999',
    '673d1234567890abcdefaaaa', 
    '673d1234567890abcdefbbbb'
  ]
};

let requestId = null;
let selectedGarageId = null;

async function makeRequest(method, endpoint, data = null, token = null) {
  try {
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: {}
    };

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (data) {
      config.data = data;
      config.headers['Content-Type'] = 'application/json';
    }

    console.log(`\n🔄 ${method.toUpperCase()} ${endpoint}`);
    if (data) console.log('📤 Request:', JSON.stringify(data, null, 2));

    const response = await axios(config);
    console.log('✅ Response:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.log('❌ Error:', error.response?.data || error.message);
    throw error;
  }
}

async function testBookingFlow() {
  console.log('🚀 Starting FixMate Dynamic Booking Flow Test\n');

  try {
    // Step 1: Customer creates service request
    console.log('=== STEP 1: Customer Creates Service Request ===');
    const createResponse = await makeRequest(
      'POST',
      '/customer/requests',
      TEST_DATA.serviceRequest,
      TOKENS.customer
    );
    requestId = createResponse.requestId;
    console.log(`📝 Request ID: ${requestId}`);

    // Step 2: Admin gets pending requests
    console.log('\n=== STEP 2: Admin Gets Pending Requests ===');
    await makeRequest(
      'GET',
      '/admin/requests?status=Pending',
      null,
      TOKENS.admin
    );

    // Step 3: Admin sends top 3 garages
    console.log('\n=== STEP 3: Admin Sends Top 3 Garages ===');
    await makeRequest(
      'POST',
      `/admin/requests/${requestId}/send-top3`,
      { garageIds: TEST_DATA.garageIds },
      TOKENS.admin
    );

    // Step 4: Customer selects garage
    console.log('\n=== STEP 4: Customer Selects Garage ===');
    selectedGarageId = TEST_DATA.garageIds[0];
    await makeRequest(
      'POST',
      `/customer/requests/${requestId}/select-garage`,
      { selectedGarageId },
      TOKENS.customer
    );

    // Step 5: Admin generates OTP
    console.log('\n=== STEP 5: Admin Generates OTP ===');
    await makeRequest(
      'POST',
      `/admin/requests/${requestId}/generate-otp`,
      {},
      TOKENS.admin
    );

    // Step 6: Garage enters OTP (you'll need to get the OTP from console logs)
    console.log('\n=== STEP 6: Garage Enters OTP ===');
    console.log('⚠️  Check server console for OTP and update the script');
    console.log('💡 Example: await testOTPEntry("123456");');

    console.log('\n✅ Booking flow test completed successfully!');
    console.log(`📋 Request ID for further testing: ${requestId}`);

  } catch (error) {
    console.log('\n❌ Test failed:', error.message);
  }
}

async function testOTPEntry(otp) {
  console.log('\n=== STEP 6: Garage Enters OTP ===');
  await makeRequest(
    'POST',
    `/garage/requests/${requestId}/enter-otp`,
    { otp },
    TOKENS.garage
  );
}

// Helper function to login and get tokens
async function loginAndGetTokens() {
  console.log('🔐 Getting authentication tokens...\n');

  try {
    // Login as admin
    const adminLogin = await makeRequest('POST', '/auth/login', {
      email: 'sampathpunnamaraju@gmail.com',
      password: 'admin123',
      role: 'admin'
    });
    TOKENS.admin = adminLogin.token;
    console.log('✅ Admin token obtained');

    // You'll need to add customer and garage login here
    console.log('⚠️  Please add customer and garage login credentials');
    console.log('💡 Update TOKENS object with actual tokens');

  } catch (error) {
    console.log('❌ Failed to get tokens:', error.message);
  }
}

// Health check
async function healthCheck() {
  try {
    const response = await axios.get('http://localhost:5000/health');
    console.log('✅ Server is running:', response.data.message);
    return true;
  } catch (error) {
    console.log('❌ Server is not running. Please start the server first.');
    return false;
  }
}

// Main execution
async function main() {
  console.log('🏥 FixMate API Test Suite\n');

  // Check if server is running
  const serverRunning = await healthCheck();
  if (!serverRunning) return;

  // Get tokens
  await loginAndGetTokens();

  // Check if we have required tokens
  if (!TOKENS.admin) {
    console.log('❌ Missing admin token. Please update the script with valid credentials.');
    return;
  }

  if (!TOKENS.customer || !TOKENS.garage) {
    console.log('⚠️  Missing customer/garage tokens. Some tests will be skipped.');
    console.log('💡 Please login manually and update TOKENS object');
    return;
  }

  // Run the booking flow test
  await testBookingFlow();
}

// Export for manual testing
module.exports = {
  testBookingFlow,
  testOTPEntry,
  makeRequest,
  TOKENS
};

// Run if called directly
if (require.main === module) {
  main();
}
