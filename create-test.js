// Simple test to create alert using the existing server infrastructure
const testAlert = {
    title: "Test Street Light Issue",
    description: "Street light has been flickering and going out intermittently for the past week. This creates a safety hazard for pedestrians during nighttime hours. Multiple residents have complained about the poor visibility.",
    type: "streetlight",
    location: {
        type: "Point",
        coordinates: [77.2090, 28.6139] // Delhi coordinates
    },
    address: "Connaught Place, New Delhi, Delhi 110001, India",
    reportedBy: {
        name: "Test User",
        email: "test@example.com",
        phone: "9876543210"
    }
};

console.log('Creating test alert...');
console.log('Alert data:', JSON.stringify(testAlert, null, 2));

// You can copy this JSON and test it manually in the browser console:
console.log(`
To test manually, open browser console and run:

fetch('http://localhost:3000/api/alerts', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: '${JSON.stringify(testAlert).replace(/'/g, "\\'")}'
}).then(r => r.json()).then(console.log).catch(console.error);
`);
