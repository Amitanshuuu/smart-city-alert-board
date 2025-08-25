// Quick script to create test alerts for development
const fetch = require('node-fetch');

async function createTestAlert() {
    try {
        const alertData = {
            title: "Major Pothole on Main Street",
            description: "Large pothole causing traffic delays and potential vehicle damage. Water accumulation makes it dangerous during rain. Multiple residents have reported near-miss accidents. Immediate attention needed to prevent injuries.",
            type: "pothole",
            location: {
                type: "Point",
                coordinates: [77.2090, 28.6139] // New Delhi coordinates
            },
            address: "Main Street, Connaught Place, New Delhi, Delhi 110001, India",
            reportedBy: {
                name: "Rajesh Kumar",
                email: "rajesh.kumar@example.com",
                phone: "+91-9876543210"
            }
        };

        const response = await fetch('http://localhost:3000/api/alerts', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(alertData)
        });

        if (response.ok) {
            const result = await response.json();
            console.log('✅ Test alert created successfully:', result._id);
            console.log('📍 Location:', result.address);
            console.log('🔴 Severity:', result.severity);
        } else {
            const error = await response.json();
            console.error('❌ Failed to create test alert:', error);
        }
    } catch (error) {
        console.error('❌ Error creating test alert:', error.message);
    }
}

// Create a few test alerts
async function createMultipleTestAlerts() {
    const alerts = [
        {
            title: "Street Light Out",
            description: "Street light has been non-functional for 3 days. Dark area poses safety risk for pedestrians at night.",
            type: "streetlight",
            location: { type: "Point", coordinates: [77.2150, 28.6180] },
            address: "Janpath Road, New Delhi, Delhi, India",
            reportedBy: { name: "Priya Sharma", email: "priya@example.com" }
        },
        {
            title: "Water Pipe Burst",
            description: "Major water pipe burst flooding the street. Traffic disrupted, water supply affected to nearby buildings.",
            type: "outage",
            location: { type: "Point", coordinates: [77.2030, 28.6100] },
            address: "Raj Path, Central Delhi, Delhi, India", 
            reportedBy: { name: "Amit Patel", email: "amit@example.com" }
        },
        {
            title: "Illegal Dumping",
            description: "Large pile of construction waste dumped illegally. Blocking pedestrian walkway and creating health hazard.",
            type: "waste",
            location: { type: "Point", coordinates: [77.2200, 28.6250] },
            address: "Karol Bagh Market, New Delhi, Delhi, India",
            reportedBy: { name: "Sunita Devi", email: "sunita@example.com" }
        }
    ];

    for (const alertData of alerts) {
        try {
            const response = await fetch('http://localhost:3000/api/alerts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(alertData)
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log(`✅ Created: ${result.title}`);
            }
        } catch (error) {
            console.error(`❌ Failed to create: ${alertData.title}`);
        }
        
        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 500));
    }
}

// Run the test
createTestAlert().then(() => {
    console.log('\n📊 Creating additional test alerts...\n');
    return createMultipleTestAlerts();
}).then(() => {
    console.log('\n🎉 All test alerts created! Check the map for real-time updates.');
    process.exit(0);
});
