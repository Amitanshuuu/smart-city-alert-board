// Report functionality for Smart City Alert Board

const ReportManager = {
  form: null,
  map: null,
  selectedLocation: null,
  locationSelectionEnabled: false,
  suggestionCache: new Map(),
  
  // Initialize report form
  init() {
    console.log('Initializing Report Manager...');
    this.form = document.getElementById('reportForm');
    if (!this.form) {
      console.error('Report form not found');
      return;
    }
    
    this.bindEvents();
    this.initLocationMap();
    this.loadSavedData();
    this.setupAddressAutocomplete();
  },
  
  // Bind event listeners
  bindEvents() {
    if (!this.form) return;
    
    // Form submission
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleSubmit();
    });
    
    // Reset form
    const resetBtn = document.getElementById('resetForm');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        this.resetForm();
      });
    }
    
    // Use current location button
    const locationBtn = document.getElementById('useCurrentLocation');
    if (locationBtn) {
      locationBtn.addEventListener('click', () => {
        this.useCurrentLocation();
      });
    }
    
    // Auto-save form data
    this.form.addEventListener('input', Utils.debounce(() => {
      this.saveFormData();
    }, 500));
  },
  
  // Setup address autocomplete functionality
  setupAddressAutocomplete() {
    const addressField = document.getElementById('reportAddress');
    if (!addressField) return;
    
    // Find the address container
    const addressContainer = addressField.closest('.address-input-container') || addressField.parentElement;
    addressContainer.classList.add('address-container');
    
    const suggestionsDiv = document.createElement('div');
    suggestionsDiv.id = 'addressSuggestions';
    suggestionsDiv.className = 'address-suggestions hidden';
    addressContainer.appendChild(suggestionsDiv);
    
    // Bind address input events
    addressField.addEventListener('input', Utils.debounce((e) => {
      this.handleAddressInput(e.target.value);
    }, 300));
    
    // Hide suggestions when clicking outside
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.address-container')) {
        this.hideSuggestions();
      }
    });
  },
  
  // Handle address input for autocomplete
  async handleAddressInput(query) {
    if (query.length < 3) {
      this.hideSuggestions();
      return;
    }
    
    try {
      const suggestions = await this.getLocationSuggestions(query);
      this.displaySuggestions(suggestions);
    } catch (error) {
      console.error('Error getting location suggestions:', error);
    }
  },
  
  // Get location suggestions from Nominatim API
  async getLocationSuggestions(query) {
    // Check cache first
    if (this.suggestionCache.has(query)) {
      return this.suggestionCache.get(query);
    }
    
    try {
      // Focus on India and nearby regions
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=in&q=${encodeURIComponent(query)}&addressdetails=1`
      );
      
      if (!response.ok) {
        throw new Error('Failed to fetch suggestions');
      }
      
      const data = await response.json();
      const suggestions = data.map(item => ({
        display_name: item.display_name,
        lat: parseFloat(item.lat),
        lon: parseFloat(item.lon),
        address: item.address || {},
        type: item.type || 'location'
      }));
      
      // Cache the results
      this.suggestionCache.set(query, suggestions);
      
      return suggestions;
    } catch (error) {
      console.error('Error fetching location suggestions:', error);
      return [];
    }
  },
  
  // Display address suggestions
  displaySuggestions(suggestions) {
    const suggestionsDiv = document.getElementById('addressSuggestions');
    if (!suggestionsDiv) return;
    
    if (suggestions.length === 0) {
      this.hideSuggestions();
      return;
    }
    
    suggestionsDiv.innerHTML = '';
    suggestions.forEach(suggestion => {
      const item = document.createElement('div');
      item.className = 'suggestion-item';
      
      // Format the display text
      const parts = suggestion.display_name.split(',');
      const main = parts[0];
      const secondary = parts.slice(1, 3).join(',');
      
      item.innerHTML = `
        <div class="suggestion-main">${main}</div>
        <div class="suggestion-secondary">${secondary}</div>
      `;
      
      item.addEventListener('click', () => {
        this.selectSuggestion(suggestion);
      });
      
      suggestionsDiv.appendChild(item);
    });
    
    suggestionsDiv.classList.remove('hidden');
  },
  
  // Select a suggestion
  selectSuggestion(suggestion) {
    const addressField = document.getElementById('reportAddress');
    if (addressField) {
      addressField.value = suggestion.display_name;
    }
    
    // Update selected location
    this.selectedLocation = {
      lat: suggestion.lat,
      lng: suggestion.lon
    };
    
    // Update map if visible
    if (this.map && !document.getElementById('locationMap').classList.contains('hidden')) {
      this.map.setView([suggestion.lat, suggestion.lon], 15);
      this.selectLocation({ lat: suggestion.lat, lng: suggestion.lon });
    }
    
    this.hideSuggestions();
  },
  
  // Hide suggestions
  hideSuggestions() {
    const suggestionsDiv = document.getElementById('addressSuggestions');
    if (suggestionsDiv) {
      suggestionsDiv.classList.add('hidden');
    }
  },
  
  // Initialize location map
  initLocationMap() {
    const mapContainer = document.getElementById('reportMapContainer');
    if (!mapContainer) return;
    
    try {
      this.map = L.map('reportMapContainer', {
        center: CONFIG.MAP.DEFAULT_CENTER,
        zoom: 12,
        zoomControl: true,
        scrollWheelZoom: true,
      });
      
      // Add tile layer using the configured provider
      const provider = CONFIG.MAP.TILE_PROVIDERS[CONFIG.MAP.DEFAULT_PROVIDER];
      
      L.tileLayer(provider.url, {
        attribution: provider.attribution,
        maxZoom: CONFIG.MAP.MAX_ZOOM,
        subdomains: ['a', 'b', 'c']
      }).addTo(this.map);
      
      // Bind map click for location selection
      this.map.on('click', (e) => {
        this.selectLocation(e.latlng);
      });
      
      console.log('Report map initialized');
    } catch (error) {
      console.error('Failed to initialize report map:', error);
    }
  },
  
  // Handle form submission
  async handleSubmit() {
    try {
      Utils.showLoading(true);
      
      const formData = this.getFormData();
      console.log('Form data collected:', formData);
      
      const validation = this.validateForm(formData);
      console.log('Validation result:', validation);
      
      if (!validation.isValid) {
        Utils.showToast(validation.message, 'error');
        return;
      }
      
      const alertData = this.prepareAlertData(formData);
      console.log('Alert data prepared:', alertData);
      
      const response = await AlertService.createAlert(alertData);
      console.log('API response:', response);
      
      Utils.showToast('Alert reported successfully!', 'success');
      this.resetForm();
      
      // Switch to map view to see the new alert
      if (window.switchSection) {
        setTimeout(() => {
          window.switchSection('map');
        }, 1500);
      }
      
    } catch (error) {
      console.error('Form submission error:', error);
      Utils.handleError(error, 'ReportManager.handleSubmit');
    } finally {
      Utils.showLoading(false);
    }
  },
  
  // Get form data
  getFormData() {
    return {
      title: document.getElementById('reportTitle')?.value?.trim(),
      type: document.getElementById('reportType')?.value,
      description: document.getElementById('reportDescription')?.value?.trim(),
      address: document.getElementById('reportAddress')?.value?.trim(),
      reporterName: document.getElementById('reporterName')?.value?.trim(),
      reporterEmail: document.getElementById('reporterEmail')?.value?.trim(),
      reporterPhone: document.getElementById('reporterPhone')?.value?.trim(),
      location: this.selectedLocation
    };
  },
  
  // Validate form data
  validateForm(data) {
    if (!data.title) {
      return { isValid: false, message: 'Please enter an issue title' };
    }
    
    if (!data.type) {
      return { isValid: false, message: 'Please select an issue type' };
    }
    
    if (!data.description) {
      return { isValid: false, message: 'Please enter a description' };
    }
    
    if (!data.address) {
      return { isValid: false, message: 'Please enter an address' };
    }
    
    if (!data.reporterName) {
      return { isValid: false, message: 'Please enter your name' };
    }
    
    if (!data.reporterEmail) {
      return { isValid: false, message: 'Please enter your email' };
    }
    
    if (data.reporterEmail && !Utils.isValidEmail(data.reporterEmail)) {
      return { isValid: false, message: 'Please enter a valid email address' };
    }
    
    if (!data.location) {
      return { isValid: false, message: 'Please select a location on the map or use current location' };
    }
    
    return { isValid: true };
  },
  
  // Prepare alert data for API
  prepareAlertData(formData) {
    return {
      title: formData.title,
      description: formData.description,
      type: formData.type,
      address: formData.address,
      location: {
        type: 'Point',
        coordinates: [formData.location.lng, formData.location.lat]
      },
      reportedBy: {
        name: formData.reporterName,
        email: formData.reporterEmail,
        phone: formData.reporterPhone || ''
      }
    };
  },
  
  // Use current location
  async useCurrentLocation() {
    try {
      const position = await Utils.getCurrentPosition();
      this.selectedLocation = position;
      
      // Update map
      if (this.map) {
        this.map.setView([position.lat, position.lng], 15);
        this.selectLocation(position);
        
        // Show location map if hidden
        const locationMap = document.getElementById('locationMap');
        if (locationMap.classList.contains('hidden')) {
          locationMap.classList.remove('hidden');
        }
      }
      
      // Reverse geocode to get address
      await this.reverseGeocode(position.lat, position.lng);
      
      Utils.showToast('Current location set successfully', 'success');
    } catch (error) {
      Utils.handleError(error, 'Getting current location');
    }
  },
  
  // Reverse geocode coordinates to get address
  async reverseGeocode(lat, lng) {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`
      );
      
      if (response.ok) {
        const data = await response.json();
        const addressField = document.getElementById('reportAddress');
        if (addressField && data.display_name) {
          addressField.value = data.display_name;
        }
      }
    } catch (error) {
      console.warn('Failed to reverse geocode:', error);
    }
  },
  
  // Select location on map
  selectLocation(latlng) {
    if (!this.map) return;
    
    this.selectedLocation = latlng;
    
    // Remove existing selection marker
    if (this.selectionMarker) {
      this.map.removeLayer(this.selectionMarker);
    }
    
    // Add new selection marker
    const selectionIcon = L.divIcon({
      html: '<i class="fas fa-map-pin" style="color: #dc3545; font-size: 24px;"></i>',
      iconSize: [24, 24],
      iconAnchor: [12, 24],
      className: 'selection-marker'
    });
    
    this.selectionMarker = L.marker(latlng, { icon: selectionIcon })
      .addTo(this.map)
      .bindPopup('Selected location')
      .openPopup();
  },
  
  // Reset form
  resetForm() {
    if (this.form) {
      this.form.reset();
    }
    
    this.selectedLocation = null;
    this.hideSuggestions();
    
    // Remove selection marker
    if (this.selectionMarker && this.map) {
      this.map.removeLayer(this.selectionMarker);
      this.selectionMarker = null;
    }
    
    // Hide location map
    const locationMap = document.getElementById('locationMap');
    if (locationMap) {
      locationMap.classList.add('hidden');
    }
    
    // Clear saved data
    localStorage.removeItem('reportFormData');
  },
  
  // Save form data to localStorage
  saveFormData() {
    if (!this.form) return;
    
    const formData = this.getFormData();
    localStorage.setItem('reportFormData', JSON.stringify(formData));
  },
  
  // Load saved form data
  loadSavedData() {
    try {
      const savedData = localStorage.getItem('reportFormData');
      if (!savedData) return;
      
      const data = JSON.parse(savedData);
      
      // Restore form fields
      if (data.title) document.getElementById('reportTitle').value = data.title;
      if (data.type) document.getElementById('reportType').value = data.type;
      if (data.description) document.getElementById('reportDescription').value = data.description;
      if (data.address) document.getElementById('reportAddress').value = data.address;
      if (data.reporterName) document.getElementById('reporterName').value = data.reporterName;
      if (data.reporterEmail) document.getElementById('reporterEmail').value = data.reporterEmail;
      if (data.reporterPhone) document.getElementById('reporterPhone').value = data.reporterPhone;
      
      // Restore location
      if (data.location) {
        this.selectedLocation = data.location;
      }
      
    } catch (error) {
      console.warn('Failed to load saved form data:', error);
    }
  }
};

// Make ReportManager globally available
window.ReportManager = ReportManager;
