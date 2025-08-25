// Map functionality for Smart City Alert Board

const MapManager = {
  map: null,
  markers: [],
  markerClusterGroup: null,
  currentLocation: null,
  
  // Initialize map
  init(containerId, options = {}) {
    const defaultOptions = {
      center: CONFIG.MAP.DEFAULT_CENTER,
      zoom: CONFIG.MAP.DEFAULT_ZOOM,
      minZoom: CONFIG.MAP.MIN_ZOOM,
      maxZoom: CONFIG.MAP.MAX_ZOOM,
    };
    
    const mapOptions = { ...defaultOptions, ...options };
    
    try {
      // Check if container exists and is visible
      const container = document.getElementById(containerId);
      if (!container) {
        throw new Error(`Map container '${containerId}' not found`);
      }
      
      // Ensure container has dimensions
      if (container.offsetWidth === 0 || container.offsetHeight === 0) {
        console.warn('Map container has zero dimensions, setting minimum size');
        container.style.minHeight = '400px';
        container.style.minWidth = '100%';
      }
      
      console.log(`Initializing map in container: ${containerId}`);
      
      // Create map instance
      this.map = L.map(containerId, mapOptions);
      
      // Add tile layer using the configured provider
      const provider = CONFIG.MAP.TILE_PROVIDERS[CONFIG.MAP.DEFAULT_PROVIDER];
      console.log(`Using tile provider: ${provider.name}`);
      
      L.tileLayer(provider.url, {
        attribution: provider.attribution,
        maxZoom: CONFIG.MAP.MAX_ZOOM,
        subdomains: ['a', 'b', 'c']
      }).addTo(this.map);
      
      // Initialize marker cluster group
      this.markerClusterGroup = L.markerClusterGroup({
        maxClusterRadius: 50,
        iconCreateFunction: this.createClusterIcon,
        spiderfyOnMaxZoom: true,
        showCoverageOnHover: false,
        zoomToBoundsOnClick: true,
      });
      
      this.map.addLayer(this.markerClusterGroup);
      
      // Try to get user's location
      this.tryGetUserLocation();
      
      // Bind map events
      this.bindEvents();
      
      console.log('Map initialized successfully');
      return this.map;
    } catch (error) {
      console.error('Failed to initialize map:', error);
      Utils.showToast('Failed to load map', 'error');
      throw error;
    }
  },
  
  // Create custom cluster icon
  createClusterIcon(cluster) {
    const childCount = cluster.getChildCount();
    const markers = cluster.getAllChildMarkers();
    
    // Calculate max severity in cluster
    let maxSeverity = 1;
    markers.forEach(marker => {
      if (marker.options.severity > maxSeverity) {
        maxSeverity = marker.options.severity;
      }
    });
    
    const severityColor = Utils.getSeverityColor(maxSeverity);
    
    let iconSize = 30;
    if (childCount > 10) iconSize = 40;
    if (childCount > 50) iconSize = 50;
    
    return L.divIcon({
      html: `<div style="background-color: ${severityColor}; width: ${iconSize}px; height: ${iconSize}px; border-radius: 50%; border: 2px solid white; display: flex; align-items: center; justify-content: center; font-weight: bold; color: white; font-size: ${iconSize > 30 ? '14px' : '12px'}; box-shadow: 0 2px 4px rgba(0,0,0,0.3);">${childCount}</div>`,
      className: 'custom-cluster-icon',
      iconSize: [iconSize, iconSize],
      iconAnchor: [iconSize / 2, iconSize / 2],
    });
  },
  
  // Try to get user's current location
  async tryGetUserLocation() {
    try {
      const position = await Utils.getCurrentPosition();
      this.currentLocation = position;
      
      // Add current location marker
      const locationIcon = L.divIcon({
        html: '<i class="fas fa-crosshairs" style="color: #007bff;"></i>',
        iconSize: [20, 20],
        className: 'current-location-marker',
      });
      
      L.marker([position.lat, position.lng], { icon: locationIcon })
        .addTo(this.map)
        .bindPopup('Your current location')
        .openPopup();
      
      // Center map on user location
      this.map.setView([position.lat, position.lng], 14);
      
    } catch (error) {
      console.warn('Could not get user location:', error.message);
      // Use default location (New York City)
      this.map.setView(CONFIG.MAP.DEFAULT_CENTER, CONFIG.MAP.DEFAULT_ZOOM);
    }
  },
  
  // Bind map events
  bindEvents() {
    if (!this.map) return;
    
    // Handle map clicks for location selection
    this.map.on('click', (e) => {
      if (this.onMapClick) {
        this.onMapClick(e.latlng);
      }
    });
    
    // Handle zoom events for dynamic clustering
    this.map.on('zoomend', () => {
      this.onZoomChange && this.onZoomChange(this.map.getZoom());
    });
  },
  
  // Load and display alerts on map
  async loadAlerts(filters = {}) {
    console.log('🔄 MapManager.loadAlerts called with filters:', filters);
    try {
      const alertsData = await AlertService.getAlerts(filters);
      console.log('📡 Alerts data received:', alertsData);
      
      if (alertsData && alertsData.alerts) {
        console.log(`📍 Found ${alertsData.alerts.length} alerts to display`);
        this.displayAlerts(alertsData.alerts);
        return alertsData.alerts;
      } else {
        console.warn('⚠️ No alerts data received or invalid format');
        return [];
      }
    } catch (error) {
      console.error('❌ Error in MapManager.loadAlerts:', error);
      Utils.handleError(error, 'MapManager.loadAlerts');
      return [];
    }
  },
  
  // Display alerts on map
  displayAlerts(alerts) {
    if (!this.map || !alerts) {
      console.warn('Cannot display alerts: map or alerts missing', { map: !!this.map, alerts: !!alerts });
      return;
    }
    
    console.log(`Displaying ${alerts.length} alerts on map`);
    
    // Clear existing markers
    this.clearMarkers();
    
    alerts.forEach((alert, index) => {
      console.log(`Processing alert ${index + 1}:`, alert.title);
      this.addAlertMarker(alert);
    });
    
    console.log(`Total markers after adding alerts: ${this.markers.length}`);
    
    // Fit map bounds to show all markers if there are alerts
    if (alerts.length > 0 && this.markers.length > 0) {
      const group = new L.featureGroup(this.markers);
      if (group.getBounds().isValid()) {
        console.log('Fitting map bounds to show all markers');
        this.map.fitBounds(group.getBounds(), { 
          padding: [20, 20],
          maxZoom: 15 // Don't zoom in too much
        });
      } else {
        console.warn('Invalid bounds for marker group');
      }
    } else {
      // No alerts, center on default location
      console.log('No alerts or markers, centering on default location');
      this.map.setView(CONFIG.MAP.DEFAULT_CENTER, CONFIG.MAP.DEFAULT_ZOOM);
    }
  },
  
  // Add single alert marker
  addAlertMarker(alert) {
    if (!alert.location || !alert.location.coordinates) {
      console.warn('Alert missing location data:', alert);
      return null;
    }
    
    const [lng, lat] = alert.location.coordinates;
    console.log(`Adding marker for alert "${alert.title}" at [${lat}, ${lng}]`);
    
    const typeInfo = Utils.getAlertTypeInfo(alert.type);
    const severityColor = Utils.getSeverityColor(alert.severity);
    
    // Create custom marker icon
    const markerIcon = L.divIcon({
      html: `
        <div style="
          background-color: ${severityColor}; 
          width: 30px; 
          height: 30px; 
          border-radius: 50%; 
          border: 2px solid white; 
          display: flex; 
          align-items: center; 
          justify-content: center; 
          color: white; 
          font-size: 14px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        ">
          <i class="fas ${typeInfo.icon}"></i>
        </div>
      `,
      className: 'alert-marker',
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });
    
    // Create marker
    const marker = L.marker([lat, lng], { 
      icon: markerIcon,
      severity: alert.severity,
      alertId: alert._id,
    });
    
    // Create popup content
    const popupContent = this.createPopupContent(alert);
    marker.bindPopup(popupContent);
    
    // Add click handler for detailed view
    marker.on('click', () => {
      console.log('Marker clicked for alert:', alert.title);
      this.showAlertDetails(alert);
    });
    
    // Add to cluster group
    this.markerClusterGroup.addLayer(marker);
    this.markers.push(marker);
    
    console.log(`Marker added successfully. Total markers: ${this.markers.length}`);
    return marker;
  },
  
  // Create simple popup content for alert
  createPopupContent(alert) {
    const timeAgo = Utils.formatTimeAgo ? Utils.formatTimeAgo(new Date(alert.createdAt)) : 'Recently';
    
    return `
      <div class="popup-content" style="max-width: 300px; font-family: system-ui, sans-serif;">
        <h3 style="margin: 0 0 10px 0; color: #333; font-size: 16px;">${alert.title}</h3>
        <p style="margin: 5px 0;"><strong>Type:</strong> ${alert.type.toUpperCase()}</p>
        <p style="margin: 5px 0;"><strong>Description:</strong> ${alert.description}</p>
        <p style="margin: 5px 0;"><strong>Address:</strong> ${alert.address || 'Address not available'}</p>
        <p style="margin: 5px 0;"><strong>Reported:</strong> ${timeAgo}</p>
        ${alert.reportedBy ? `<p style="margin: 5px 0;"><strong>Reporter:</strong> ${alert.reportedBy.name || 'Anonymous'}</p>` : ''}
      </div>
    `;
  },
  
  // Show alert details in modal
  showAlertDetails(alertIdOrAlert) {
    console.log('Show alert details:', alertIdOrAlert);
    // Simple implementation - could be enhanced later
    Utils.showToast('Alert details feature coming soon!', 'info');
  },
  
  // Clear all markers
  clearMarkers() {
    if (this.markerClusterGroup) {
      this.markerClusterGroup.clearLayers();
    }
    this.markers = [];
  },
  
  // Add location selection functionality
  enableLocationSelection(callback) {
    if (!this.map) return;
    
    let selectionMarker = null;
    
    this.onMapClick = (latlng) => {
      // Remove previous selection marker
      if (selectionMarker) {
        this.map.removeLayer(selectionMarker);
      }
      
      // Add new selection marker
      const selectionIcon = L.divIcon({
        html: '<i class="fas fa-map-pin" style="color: #dc3545; font-size: 24px;"></i>',
        iconSize: [24, 24],
        iconAnchor: [12, 24],
        className: 'selection-marker',
      });
      
      selectionMarker = L.marker(latlng, { icon: selectionIcon })
        .addTo(this.map)
        .bindPopup('Selected location')
        .openPopup();
      
      // Call callback with coordinates
      if (callback) {
        callback(latlng);
      }
    };
    
    // Change cursor to crosshair
    this.map.getContainer().style.cursor = 'crosshair';
    
    return () => {
      // Cleanup function
      this.onMapClick = null;
      this.map.getContainer().style.cursor = '';
      if (selectionMarker) {
        this.map.removeLayer(selectionMarker);
      }
    };
  },
  
  // Disable location selection
  disableLocationSelection() {
    this.onMapClick = null;
    if (this.map) {
      this.map.getContainer().style.cursor = '';
    }
  },
  
  // Filter alerts on map
  filterAlerts(filters) {
    if (!this.markerClusterGroup || !this.markers.length) return;
    
    // Clear current markers
    this.markerClusterGroup.clearLayers();
    
    // Re-add filtered markers
    this.markers.forEach(marker => {
      const alertId = marker.options.alertId;
      
      // Find alert data (this is a simplified implementation)
      // In a real application, you'd maintain a better mapping
      if (this.shouldShowMarker(marker, filters)) {
        this.markerClusterGroup.addLayer(marker);
      }
    });
  },
  
  // Check if marker should be shown based on filters
  shouldShowMarker(marker, filters) {
    // This is a simplified implementation
    // In practice, you'd need to maintain alert data with markers
    return true;
  },
  
  // Get map bounds
  getBounds() {
    return this.map ? this.map.getBounds() : null;
  },
  
  // Set map view
  setView(center, zoom) {
    if (this.map) {
      this.map.setView(center, zoom);
    }
  },
  
  // Invalidate map size (useful when container becomes visible)
  invalidateSize() {
    if (this.map) {
      this.map.invalidateSize();
    }
  },
  
  // Fit bounds
  fitBounds(bounds, options = {}) {
    if (this.map && bounds) {
      this.map.fitBounds(bounds, options);
    }
  },
  
  // Destroy map
  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
      this.markers = [];
      this.markerClusterGroup = null;
      this.currentLocation = null;
    }
  },
};

// Make MapManager globally available
window.MapManager = MapManager;
