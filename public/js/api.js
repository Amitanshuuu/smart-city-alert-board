// API service for Smart City Alert Board

const API = {
  // Base request function
  async request(endpoint, options = {}) {
    const url = `${CONFIG.API_BASE_URL}${endpoint}`;
    
    const defaultOptions = {
      headers: {
        'Content-Type': 'application/json',
      },
    };

    const requestOptions = { ...defaultOptions, ...options };

    try {
      const response = await fetch(url, requestOptions);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error);
      throw error;
    }
  },

  // Alert endpoints
  alerts: {
    // Get all alerts with optional filtering
    async getAll(params = {}) {
      const queryString = new URLSearchParams(params).toString();
      const endpoint = queryString ? `/alerts?${queryString}` : '/alerts';
      return await API.request(endpoint);
    },

    // Get single alert by ID
    async getById(id) {
      return await API.request(`/alerts/${id}`);
    },

    // Create new alert
    async create(alertData) {
      return await API.request('/alerts', {
        method: 'POST',
        body: JSON.stringify(alertData),
      });
    },

    // Update alert status
    async update(id, updateData) {
      return await API.request(`/alerts/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updateData),
      });
    },

    // Vote for alert
    async vote(id, voterIP) {
      return await API.request(`/alerts/${id}/vote`, {
        method: 'POST',
        body: JSON.stringify({ voterIP }),
      });
    },

    // Get nearby alerts
    async getNearby(id, radius = 500) {
      return await API.request(`/alerts/${id}/nearby?radius=${radius}`);
    },

    // Delete alert
    async delete(id) {
      return await API.request(`/alerts/${id}`, {
        method: 'DELETE',
      });
    },
  },

  // Statistics endpoints
  stats: {
    // Get dashboard statistics
    async getDashboard() {
      return await API.request('/stats/dashboard');
    },

    // Get heatmap data
    async getHeatmap() {
      return await API.request('/stats/heatmap');
    },

    // Get clustering data
    async getClusters(zoom = 10) {
      return await API.request(`/stats/clusters?zoom=${zoom}`);
    },
  },

  // Health check
  async healthCheck() {
    return await API.request('/health');
  },
};

// Alert service with caching and real-time updates
const AlertService = {
  cache: {
    alerts: null,
    lastFetch: null,
    stats: null,
  },

  // Cache duration in milliseconds (5 minutes)
  CACHE_DURATION: 5 * 60 * 1000,

  // Check if cache is valid
  isCacheValid(cacheKey) {
    const cacheData = this.cache[cacheKey];
    if (!cacheData || !this.cache.lastFetch) return false;
    
    const now = Date.now();
    return (now - this.cache.lastFetch) < this.CACHE_DURATION;
  },

  // Get alerts with caching
  async getAlerts(params = {}, forceRefresh = false) {
    console.log('📡 AlertService.getAlerts called with params:', params, 'forceRefresh:', forceRefresh);
    
    const cacheKey = JSON.stringify(params);
    
    if (!forceRefresh && this.isCacheValid('alerts') && this.cache.alerts) {
      console.log('✅ Using cached alerts data');
      return this.cache.alerts;
    }

    try {
      console.log('🌐 Fetching fresh alerts from API...');
      const data = await API.alerts.getAll(params);
      console.log('📡 API response received:', data);
      
      // Update cache
      this.cache.alerts = data;
      this.cache.lastFetch = Date.now();
      
      console.log('✅ Alerts cached successfully');
      return data;
    } catch (error) {
      console.error('❌ Error in AlertService.getAlerts:', error);
      Utils.handleError(error, 'AlertService.getAlerts');
      throw error;
    }
  },

  // Get dashboard stats with caching
  async getStats(forceRefresh = false) {
    if (!forceRefresh && this.isCacheValid('stats') && this.cache.stats) {
      return this.cache.stats;
    }

    try {
      const stats = await API.stats.getDashboard();
      
      // Update cache
      this.cache.stats = stats;
      this.cache.lastFetch = Date.now();
      
      return stats;
    } catch (error) {
      Utils.handleError(error, 'AlertService.getStats');
      throw error;
    }
  },

  // Create new alert
  async createAlert(alertData) {
    try {
      console.log('AlertService.createAlert called with:', alertData);
      
      // Validate required fields
      const requiredFields = ['title', 'description', 'type', 'address', 'reportedBy'];
      const missingFields = requiredFields.filter(field => !alertData[field]);
      
      if (missingFields.length > 0) {
        const error = `Missing required fields: ${missingFields.join(', ')}`;
        console.error('Validation error:', error);
        throw new Error(error);
      }

      // Validate location/coordinates
      let coordinates;
      if (alertData.location && alertData.location.coordinates) {
        coordinates = alertData.location.coordinates;
        console.log('Using location.coordinates:', coordinates);
      } else if (alertData.coordinates) {
        coordinates = alertData.coordinates;
        console.log('Using direct coordinates:', coordinates);
      } else {
        const error = 'Missing required field: location coordinates';
        console.error('Validation error:', error);
        throw new Error(error);
      }

      if (!Array.isArray(coordinates) || coordinates.length !== 2) {
        const error = 'Invalid coordinates format - must be [longitude, latitude]';
        console.error('Validation error:', error, coordinates);
        throw new Error(error);
      }

      const [lng, lat] = coordinates;
      console.log('Validating coordinates:', { lat, lng });
      
      if (!Utils.isValidCoordinates(lat, lng)) {
        const error = 'Invalid coordinates provided';
        console.error('Validation error:', error, { lat, lng });
        throw new Error(error);
      }

      // Validate email
      if (!Utils.isValidEmail(alertData.reportedBy.email)) {
        const error = 'Invalid email address';
        console.error('Validation error:', error, alertData.reportedBy.email);
        throw new Error(error);
      }

      console.log('All validation passed, sending to API...');
      const result = await API.alerts.create(alertData);
      console.log('API response received:', result);
      
      // Clear cache to force refresh
      this.clearCache();
      
      return result;
    } catch (error) {
      console.error('AlertService.createAlert error:', error);
      Utils.handleError(error, 'AlertService.createAlert');
      throw error;
    }
  },

  // Vote for alert
  async voteForAlert(alertId) {
    try {
      // Get voter IP (simplified - in production, use proper IP detection)
      const voterIP = await this.getClientIP();
      
      const result = await API.alerts.vote(alertId, voterIP);
      
      // Update cache if exists
      if (this.cache.alerts && this.cache.alerts.alerts) {
        const alertIndex = this.cache.alerts.alerts.findIndex(alert => alert._id === alertId);
        if (alertIndex !== -1) {
          this.cache.alerts.alerts[alertIndex].votes = result.votes;
          this.cache.alerts.alerts[alertIndex].severity = result.severity;
        }
      }
      
      return result;
    } catch (error) {
      Utils.handleError(error, 'AlertService.voteForAlert');
      throw error;
    }
  },

  // Get client IP (simplified implementation)
  async getClientIP() {
    try {
      // In a real application, you might want to use a service like ipify
      // For now, we'll use a timestamp-based approach to prevent duplicate voting
      return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    } catch (error) {
      return `fallback-${Date.now()}`;
    }
  },

  // Clear cache
  clearCache() {
    this.cache.alerts = null;
    this.cache.stats = null;
    this.cache.lastFetch = null;
  },

  // Update alert in cache
  updateAlertInCache(updatedAlert) {
    if (this.cache.alerts && this.cache.alerts.alerts) {
      const alertIndex = this.cache.alerts.alerts.findIndex(alert => alert._id === updatedAlert._id);
      if (alertIndex !== -1) {
        this.cache.alerts.alerts[alertIndex] = updatedAlert;
      }
    }
  },

  // Add new alert to cache
  addAlertToCache(newAlert) {
    if (this.cache.alerts && this.cache.alerts.alerts) {
      this.cache.alerts.alerts.unshift(newAlert);
    }
  },

  // Remove alert from cache
  removeAlertFromCache(alertId) {
    if (this.cache.alerts && this.cache.alerts.alerts) {
      this.cache.alerts.alerts = this.cache.alerts.alerts.filter(alert => alert._id !== alertId);
    }
  },
};

// Geolocation service
const GeoService = {
  // Reverse geocoding (get address from coordinates)
  async reverseGeocode(lat, lng) {
    try {
      // Using Nominatim (OpenStreetMap) for free reverse geocoding
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1`
      );
      
      if (!response.ok) {
        throw new Error('Geocoding service unavailable');
      }

      const data = await response.json();
      return data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    } catch (error) {
      console.warn('Reverse geocoding failed:', error);
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  },

  // Forward geocoding (get coordinates from address)
  async geocode(address) {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`
      );
      
      if (!response.ok) {
        throw new Error('Geocoding service unavailable');
      }

      const data = await response.json();
      if (data && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          display_name: data[0].display_name
        };
      }
      
      throw new Error('Address not found');
    } catch (error) {
      console.warn('Forward geocoding failed:', error);
      throw new Error('Unable to find location for this address');
    }
  },
};

// Make services globally available
window.API = API;
window.AlertService = AlertService;
window.GeoService = GeoService;
