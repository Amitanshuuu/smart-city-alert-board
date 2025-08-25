console.log('🧪 Testing Smart City Alert Board API');

// Test 1: Check if API is responding
async function testAPIHealth() {
  try {
    const response = await fetch('/api/alerts');
    const data = await response.json();
    console.log('✅ API Health Check:', data);
    return true;
  } catch (error) {
    console.error('❌ API Health Check Failed:', error);
    return false;
  }
}

// Test 2: Create a test alert
async function createTestAlert() {
  const testAlert = {
    title: "Test Pothole - Main Street",
    description: "Large pothole causing traffic delays and potential vehicle damage. Water accumulation makes it dangerous during rain. This is a test alert to verify the real-time functionality.",
    type: "pothole",
    location: {
      type: "Point",
      coordinates: [77.2090, 28.6139] // Delhi coordinates
    },
    address: "Connaught Place, Central Delhi, New Delhi, Delhi 110001, India",
    reportedBy: {
      name: "Test Reporter",
      email: "test@example.com",
      phone: "9876543210"
    }
  };

  try {
    console.log('🚀 Creating test alert...');
    const response = await fetch('/api/alerts', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(testAlert)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('✅ Test alert created successfully:', result);
      return result;
    } else {
      const error = await response.json();
      console.error('❌ Failed to create test alert:', error);
      return null;
    }
  } catch (error) {
    console.error('❌ Error creating test alert:', error);
    return null;
  }
}

// Test 3: Verify alert appears in list
async function verifyAlertExists(alertId) {
  try {
    const response = await fetch('/api/alerts');
    const data = await response.json();
    
    if (data.alerts && data.alerts.length > 0) {
      const foundAlert = data.alerts.find(a => a._id === alertId);
      if (foundAlert) {
        console.log('✅ Alert found in database:', foundAlert.title);
        return true;
      } else {
        console.log('⚠️ Alert not found in database');
        return false;
      }
    } else {
      console.log('ℹ️ No alerts in database');
      return false;
    }
  } catch (error) {
    console.error('❌ Error verifying alert:', error);
    return false;
  }
}

// Run all tests
async function runTests() {
  console.log('🧪 Starting API Tests...');
  
  const healthCheck = await testAPIHealth();
  if (!healthCheck) {
    console.log('❌ API health check failed, stopping tests');
    return;
  }
  
  const alert = await createTestAlert();
  if (alert) {
    console.log('⏳ Waiting 2 seconds before verification...');
    setTimeout(async () => {
      await verifyAlertExists(alert._id);
      console.log('🎉 Tests completed! Check the map for the new alert.');
      console.log('📍 Map should show marker at Delhi coordinates');
    }, 2000);
  }
}

// Auto-run tests
runTests();
