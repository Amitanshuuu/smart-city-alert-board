// Test script to create alerts - using ES modules for node-fetch v3
import fetch from 'node-fetch';

const BASE_URL = 'http://localhost:3000/api';

// Test alerts data
const testAlerts = [
  {
    title: "Critical Pothole on Main Street",
    description: "Large deep pothole causing severe traffic disruption and vehicle damage. Water logging during rains creates additional safety hazards. Multiple residents report near-miss accidents. Immediate repair needed to prevent serious injuries and further property damage.",
    type: "pothole",
    location: {
      type: "Point",
      coordinates: [77.2090, 28.6139] // Delhi - Connaught Place
    },
    address: "Connaught Place, Central Delhi, New Delhi, Delhi 110001, India",
    reportedBy: {
      name: "Rajesh Kumar",
      email: "rajesh.kumar@example.com",
      phone: "9876543210"
    }
  },
  {
    title: "Street Light Malfunction - Safety Risk",
    description: "Street light has been flickering and completely out for past 3 days. Creates dangerous conditions for pedestrians and cyclists at night. Dark area attracts antisocial elements. Community safety at risk.",
    type: "streetlight", 
    location: {
      type: "Point",
      coordinates: [77.2150, 28.6180] // Delhi - Janpath
    },
    address: "Janpath Road, Central Delhi, New Delhi, Delhi 110001, India",
    reportedBy: {
      name: "Priya Sharma", 
      email: "priya.sharma@example.com",
      phone: "9876543211"
    }
  },
  {
    title: "Water Pipe Burst - Traffic Disruption",
    description: "Major water pipe burst causing severe flooding on the road. Heavy traffic congestion as vehicles cannot pass. Water supply disrupted to nearby residential and commercial buildings. Urgent repair needed.",
    type: "outage",
    location: {
      type: "Point",
      coordinates: [77.2030, 28.6100] // Delhi - Raj Path
    }, 
    address: "Raj Path, Central Secretariat, New Delhi, Delhi 110001, India",
    reportedBy: {
      name: "Amit Patel",
      email: "amit.patel@example.com", 
      phone: "9876543212"
    }
  },
  {
    title: "Illegal Waste Dumping - Health Hazard",
    description: "Large pile of construction and household waste dumped illegally. Blocking pedestrian walkway and creating serious health and environmental hazard. Bad smell affecting nearby shops and residents. Waste management action required.",
    type: "waste",
    location: {
      type: "Point", 
      coordinates: [77.2200, 28.6250] // Delhi - Karol Bagh
    },
    address: "Karol Bagh Market Area, New Delhi, Delhi 110005, India",
    reportedBy: {
      name: "Sunita Devi",
      email: "sunita.devi@example.com",
      phone: "9876543213" 
    }
  },
  {
    title: "Traffic Signal Not Working",
    description: "Traffic signal at busy intersection has been malfunctioning for 2 days. Causing major traffic jams and safety risks. Vehicles not following traffic rules. Multiple minor accidents reported. Police presence needed urgently.",
    type: "traffic",
    location: {
      type: "Point",
      coordinates: [77.2280, 28.6300] // Delhi - Paharganj
    },
    address: "Main Bazaar, Paharganj, New Delhi, Delhi 110055, India", 
    reportedBy: {
      name: "Vikram Singh",
      email: "vikram.singh@example.com",
      phone: "9876543214"
    }
  }
];

// Function to create a single alert
async function createAlert(alertData) {
  try {
    console.log(`🚀 Creating alert: "${alertData.title}"`);
    
    const response = await fetch(`${BASE_URL}/alerts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(alertData)
    });

    if (response.ok) {
      const result = await response.json();
      console.log(`✅ SUCCESS: Alert created with ID: ${result._id}`);
      console.log(`   📍 Location: ${result.address}`);
      console.log(`   🔴 Severity: ${result.severity}/5`);
      console.log(`   ⭐ Status: ${result.status}`);
      return result;
    } else {
      const error = await response.json();
      console.error(`❌ FAILED: ${alertData.title}`, error);
      return null;
    }
  } catch (error) {
    console.error(`❌ ERROR creating alert "${alertData.title}":`, error.message);
    return null;
  }
}

// Function to verify alerts were created
async function verifyAlerts() {
  try {
    console.log('\n📊 Verifying alerts in database...');
    const response = await fetch(`${BASE_URL}/alerts`);
    
    if (response.ok) {
      const data = await response.json();
      console.log(`✅ Total alerts in database: ${data.alerts ? data.alerts.length : 0}`);
      
      if (data.alerts && data.alerts.length > 0) {
        console.log('\n📋 Recent alerts:');
        data.alerts.slice(0, 5).forEach((alert, index) => {
          console.log(`${index + 1}. ${alert.title} - ${alert.type} (Severity: ${alert.severity})`);
        });
      }
      return data.alerts;
    } else {
      console.error('❌ Failed to fetch alerts for verification');
      return [];
    }
  } catch (error) {
    console.error('❌ Error verifying alerts:', error.message);
    return [];
  }
}

// Main execution function
async function main() {
  console.log('🧪 SMART CITY ALERT BOARD - TEST DATA CREATION');
  console.log('================================================');
  console.log(`📡 API Base URL: ${BASE_URL}`);
  console.log(`📝 Creating ${testAlerts.length} test alerts...`);
  console.log('');

  const createdAlerts = [];

  // Create alerts with delay to avoid overwhelming the server
  for (let i = 0; i < testAlerts.length; i++) {
    const alert = await createAlert(testAlerts[i]);
    if (alert) {
      createdAlerts.push(alert);
    }
    
    // Small delay between requests
    if (i < testAlerts.length - 1) {
      console.log('⏳ Waiting 1 second...\n');
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log(`🎉 COMPLETED: Created ${createdAlerts.length}/${testAlerts.length} alerts`);
  
  // Verify alerts were created
  await verifyAlerts();
  
  console.log('\n🗺️  TEST INSTRUCTIONS:');
  console.log('1. Open http://localhost:3000 in your browser');
  console.log('2. Click on "Live Map" in the navigation'); 
  console.log('3. You should see 5 alert markers on the Delhi map');
  console.log('4. Click any marker to see the enhanced popup descriptions');
  console.log('5. Try the interactive features (Vote, Directions, Share)');
  console.log('\n✨ The real-time map descriptions should now be visible!');
}

// Run the script
main().catch(console.error);
