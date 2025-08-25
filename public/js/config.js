// Configuration constants
const CONFIG = {
  API_BASE_URL: window.location.origin + '/api',
  SOCKET_URL: window.location.origin,
  
  // Map configuration - Using OpenStreetMap (No API key required)
  MAP: {
    DEFAULT_CENTER: [28.6139, 77.2090], // New Delhi, India
    DEFAULT_ZOOM: 12,
    MAX_ZOOM: 18,
    MIN_ZOOM: 8,
    // Multiple tile providers for better reliability and styling options
    TILE_PROVIDERS: [
      {
        name: 'OpenStreetMap',
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      },
      {
        name: 'CartoDB Positron (Light)',
        url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
      },
      {
        name: 'CartoDB Voyager',
        url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
        attribution: '&copy; <a href="https://www.openstreetMap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
      }
    ],
    DEFAULT_PROVIDER: 1 // Use CartoDB Positron for cleaner look
  },
  
  // Alert configuration
  ALERTS: {
    TYPES: {
      pothole: { color: '#95a5a6', icon: 'fa-road', name: 'Pothole' },
      outage: { color: '#e74c3c', icon: 'fa-bolt', name: 'Power Outage' },
      flooding: { color: '#3498db', icon: 'fa-water', name: 'Flooding' },
      streetlight: { color: '#f39c12', icon: 'fa-lightbulb', name: 'Street Light' },
      traffic: { color: '#e67e22', icon: 'fa-traffic-light', name: 'Traffic Issue' },
      vandalism: { color: '#9b59b6', icon: 'fa-hammer', name: 'Vandalism' },
      waste: { color: '#27ae60', icon: 'fa-trash', name: 'Waste Management' },
      other: { color: '#34495e', icon: 'fa-question', name: 'Other' }
    },
    
    SEVERITY_COLORS: {
      1: '#95a5a6', // Low - Gray
      2: '#3498db', // Medium Low - Blue  
      3: '#f39c12', // Medium - Orange
      4: '#e67e22', // High - Dark Orange
      5: '#e74c3c'  // Critical - Red
    },
    
    STATUS_COLORS: {
      open: '#f39c12',
      'in-progress': '#3498db', 
      resolved: '#27ae60',
      closed: '#95a5a6'
    }
  },
  
  // UI configuration
  UI: {
    TOAST_DURATION: 5000,
    LOADING_DELAY: 300,
    ANIMATION_DURATION: 300
  },
  
  // Real-time configuration
  REALTIME: {
    RECONNECT_INTERVAL: 5000,
    MAX_RECONNECT_ATTEMPTS: 5
  }
};

// Export for use in other modules
window.CONFIG = CONFIG;
