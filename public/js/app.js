// Main application entry point for Smart City Alert Board

// Global application state
window.SmartCityApp = {
  socket: null,
  currentSection: 'dashboard',
  initialized: false,
  mainMap: null,
};

// Application initialization
document.addEventListener('DOMContentLoaded', async () => {
  console.log('🚀 Smart City Alert Board - Initializing...');
  
  try {
    // Initialize core components
    await initializeApp();
    
    // Set up real-time connection
    initializeSocket();
    
    // Initialize section-specific components
    initializeSections();
    
    // Set up navigation
    initializeNavigation();
    
    // Set up modal functionality
    initializeModal();
    
    // Mark as initialized
    window.SmartCityApp.initialized = true;
    
    console.log('✅ Smart City Alert Board - Ready!');
    
  } catch (error) {
    console.error('❌ Failed to initialize application:', error);
    Utils.showToast('Failed to initialize application', 'error');
  }
});

// Initialize core application
async function initializeApp() {
  // Test API connection
  try {
    await API.healthCheck();
    console.log('✅ API connection established');
  } catch (error) {
    console.warn('⚠️ API connection failed:', error.message);
    Utils.showToast('API connection failed - some features may not work', 'warning');
  }
  
  // Load initial data
  console.log('📊 Loading initial data...');
}

// Initialize Socket.IO connection for real-time updates
function initializeSocket() {
  try {
    // Initialize socket connection
    const socket = io(CONFIG.SOCKET_URL, {
      transports: ['websocket', 'polling'],
      timeout: 20000,
    });
    
    window.SmartCityApp.socket = socket;
    
    // Connection events
    socket.on('connect', () => {
      console.log('🔌 Socket connected:', socket.id);
      updateConnectionStatus(true);
      Utils.showToast('Real-time connection established', 'success', 3000);
    });
    
    socket.on('disconnect', (reason) => {
      console.log('🔌 Socket disconnected:', reason);
      updateConnectionStatus(false);
      Utils.showToast('Real-time connection lost', 'warning');
    });
    
    socket.on('connect_error', (error) => {
      console.error('🔌 Socket connection error:', error);
      updateConnectionStatus(false);
    });
    
    // Real-time alert events
    socket.on('newAlert', (alert) => {
      console.log('📢 New alert received:', alert);
      handleRealtimeAlert('new', alert);
    });
    
    socket.on('alertUpdated', (alert) => {
      console.log('📝 Alert updated:', alert);
      handleRealtimeAlert('updated', alert);
    });
    
    socket.on('alertDeleted', (alertId) => {
      console.log('🗑️ Alert deleted:', alertId);
      handleRealtimeAlert('deleted', alertId);
    });
    
    // Handle custom events
    socket.on('connected', (data) => {
      console.log('👋 Welcome message:', data);
    });
    
  } catch (error) {
    console.error('Failed to initialize socket connection:', error);
    updateConnectionStatus(false);
  }
}

// Update connection status indicator
function updateConnectionStatus(isConnected) {
  const statusDot = document.getElementById('connectionStatus');
  const statusText = document.getElementById('connectionText');
  
  if (statusDot && statusText) {
    if (isConnected) {
      statusDot.classList.add('connected');
      statusText.textContent = 'Connected';
    } else {
      statusDot.classList.remove('connected');
      statusText.textContent = 'Disconnected';
    }
  }
}

// Handle real-time alert updates
function handleRealtimeAlert(type, data) {
  // Update dashboard if active
  if (window.SmartCityApp.currentSection === 'dashboard' && window.Dashboard) {
    switch (type) {
      case 'new':
        Dashboard.handleNewAlert(data);
        break;
      case 'updated':
        Dashboard.handleAlertUpdate(data);
        break;
      case 'deleted':
        Dashboard.handleAlertDelete(data);
        break;
    }
  }
  
  // Update map if active
  if (window.SmartCityApp.currentSection === 'map' && window.SmartCityApp.mainMap) {
    // Refresh map data
    refreshMapData();
  }
  
  // Update cached data in AlertService
  if (window.AlertService) {
    switch (type) {
      case 'new':
        AlertService.addAlertToCache(data);
        break;
      case 'updated':
        AlertService.updateAlertInCache(data);
        break;
      case 'deleted':
        AlertService.removeAlertFromCache(data);
        break;
    }
  }
}

// Initialize section-specific components
function initializeSections() {
  // Initialize Dashboard
  if (window.Dashboard) {
    Dashboard.init();
  }
  
  // Initialize ReportManager
  if (window.ReportManager) {
    ReportManager.init();
  }
  
  console.log('📱 Sections initialized');
}

// Initialize navigation
function initializeNavigation() {
  const navButtons = document.querySelectorAll('.nav-btn');
  
  navButtons.forEach(button => {
    button.addEventListener('click', (e) => {
      e.preventDefault();
      const sectionName = button.dataset.section;
      if (sectionName) {
        switchSection(sectionName);
      }
    });
  });
  
  // Make switchSection globally available
  window.switchSection = switchSection;
  
  console.log('🧭 Navigation initialized');
}

// Switch between sections
function switchSection(sectionName) {
  if (!sectionName) return;
  
  // Update navigation buttons
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('active');
    if (btn.dataset.section === sectionName) {
      btn.classList.add('active');
    }
  });
  
  // Hide all sections
  document.querySelectorAll('.section').forEach(section => {
    section.classList.remove('active');
  });
  
  // Show target section
  const targetSection = document.getElementById(sectionName);
  if (targetSection) {
    targetSection.classList.add('active');
    window.SmartCityApp.currentSection = sectionName;
    
    // Handle section-specific initialization
    handleSectionSwitch(sectionName);
  }
}

// Handle section-specific logic when switching
function handleSectionSwitch(sectionName) {
  switch (sectionName) {
    case 'dashboard':
      // Refresh dashboard data
      if (window.Dashboard) {
        Dashboard.refresh();
      }
      break;
      
    case 'map':
      // Initialize or refresh map
      setTimeout(() => {
        initializeMainMap();
      }, 100); // Small delay to ensure section is visible
      break;
      
    case 'report':
      // Initialize report form if not already done
      if (window.ReportManager && !ReportManager.form) {
        ReportManager.init();
      }
      break;
  }
}

// Initialize main map for the map section
async function initializeMainMap() {
  console.log('🗺️ initializeMainMap called');
  
  const mapContainer = document.getElementById('mapContainer');
  if (!mapContainer) {
    console.warn('❌ Map container not found');
    return;
  }
  
  // Check if map section is visible
  const mapSection = document.getElementById('map');
  if (!mapSection || !mapSection.classList.contains('active')) {
    console.log('ℹ️ Map section is not active, skipping initialization');
    return;
  }
  
  console.log('✅ Map container found and section is active');
  
  try {
    // Remove loading indicator
    const loadingEl = mapContainer.querySelector('.map-loading');
    if (loadingEl) {
      loadingEl.style.display = 'none';
      console.log('🚀 Removed loading indicator');
    }
    
    // Initialize map if not already done
    if (!window.SmartCityApp.mainMap) {
      console.log('🗺️ Creating new map instance...');
      window.SmartCityApp.mainMap = MapManager.init('mapContainer');
      
      // Set up filter event listeners
      setupMapFilters();
      
      console.log('✅ Main map initialized successfully');
    } else {
      // Map already exists, invalidate size and refresh data
      console.log('� Refreshing existing map...');
      // Invalidate size to ensure proper rendering
      setTimeout(() => {
        MapManager.invalidateSize();
        console.log('📐 Map size invalidated');
      }, 100);
    }
    
    // Load initial alerts
    console.log('📡 Loading alerts data...');
    await MapManager.loadAlerts();
    console.log('✅ Map data loaded successfully');
    
  } catch (error) {
    console.error('❌ Failed to initialize main map:', error);
    Utils.showToast('Failed to load map', 'error');
    
    // Show loading indicator again if failed
    const loadingEl = mapContainer.querySelector('.map-loading');
    if (loadingEl) {
      loadingEl.style.display = 'block';
      loadingEl.innerHTML = '<i class="fas fa-exclamation-triangle"></i> Failed to load map. Click to retry.';
      loadingEl.style.cursor = 'pointer';
      loadingEl.onclick = () => {
        loadingEl.onclick = null;
        loadingEl.style.cursor = 'default';
        loadingEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading map...';
        setTimeout(() => initializeMainMap(), 500);
      };
    }
  }
}

// Set up map filter functionality
function setupMapFilters() {
  const alertFilter = document.getElementById('alertFilter');
  const statusFilter = document.getElementById('statusFilter');
  
  if (alertFilter) {
    alertFilter.addEventListener('change', () => {
      refreshMapData();
    });
  }
  
  if (statusFilter) {
    statusFilter.addEventListener('change', () => {
      refreshMapData();
    });
  }
}

// Refresh map data with current filters
async function refreshMapData() {
  if (!window.SmartCityApp.mainMap) return;
  
  try {
    const filters = {};
    
    const alertFilter = document.getElementById('alertFilter');
    const statusFilter = document.getElementById('statusFilter');
    
    if (alertFilter && alertFilter.value) {
      filters.type = alertFilter.value;
    }
    
    if (statusFilter && statusFilter.value) {
      filters.status = statusFilter.value;
    }
    
    await MapManager.loadAlerts(filters);
    
  } catch (error) {
    console.error('Failed to refresh map data:', error);
  }
}

// Initialize modal functionality
function initializeModal() {
  const modal = document.getElementById('alertModal');
  if (!modal) return;
  
  // Close modal on background click or close button
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.classList.contains('modal-close')) {
      hideModal();
    }
  });
  
  // ESC key to close modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) {
      hideModal();
    }
  });
  
  // Make modal functions globally available
  window.showAlertModal = showAlertModal;
  window.hideModal = hideModal;
  
  console.log('📋 Modal initialized');
}

// Show alert details modal
function showAlertModal(alert) {
  if (!alert) return;
  
  const modal = document.getElementById('alertModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalContent = document.getElementById('modalContent');
  const voteButton = document.getElementById('voteAlert');
  
  if (!modal || !modalTitle || !modalContent) return;
  
  // Set modal title
  modalTitle.textContent = alert.title;
  
  // Create modal content
  const typeInfo = Utils.getAlertTypeInfo(alert.type);
  const severityText = Utils.getSeverityText(alert.severity);
  const statusColor = Utils.getStatusColor(alert.status);
  
  modalContent.innerHTML = `
    <div class="alert-details">
      <div class="alert-header">
        <div class="alert-type">
          <i class="fas ${typeInfo.icon}" style="color: ${typeInfo.color};"></i>
          <span>${typeInfo.name}</span>
        </div>
        <div class="alert-severity" style="color: ${Utils.getSeverityColor(alert.severity)};">
          <i class="fas fa-exclamation-triangle"></i>
          ${severityText} Priority
        </div>
      </div>
      
      <div class="alert-info-grid">
        <div class="info-item">
          <strong>Description:</strong>
          <p>${alert.description}</p>
        </div>
        
        <div class="info-item">
          <strong>Location:</strong>
          <p><i class="fas fa-map-marker-alt"></i> ${alert.address}</p>
        </div>
        
        <div class="info-item">
          <strong>Reported:</strong>
          <p><i class="fas fa-clock"></i> ${Utils.formatDateTime(alert.createdAt)}</p>
        </div>
        
        <div class="info-item">
          <strong>Reporter:</strong>
          <p><i class="fas fa-user"></i> ${alert.reportedBy.name}</p>
        </div>
        
        <div class="info-item">
          <strong>Status:</strong>
          <p>
            <span class="status-badge ${alert.status}" style="background: ${statusColor}; color: white; padding: 4px 8px; border-radius: 4px;">
              ${alert.status.replace('-', ' ').toUpperCase()}
            </span>
          </p>
        </div>
        
        <div class="info-item">
          <strong>Community Votes:</strong>
          <p><i class="fas fa-thumbs-up"></i> ${alert.votes || 0} people affected</p>
        </div>
      </div>
      
      ${alert.resolvedAt ? `
        <div class="info-item">
          <strong>Resolved:</strong>
          <p><i class="fas fa-check-circle"></i> ${Utils.formatDateTime(alert.resolvedAt)}</p>
        </div>
      ` : ''}
    </div>
  `;
  
  // Set up vote button
  if (voteButton) {
    voteButton.onclick = () => voteForAlert(alert._id);
    voteButton.style.display = alert.status === 'resolved' ? 'none' : 'inline-flex';
  }
  
  // Show modal
  modal.classList.add('active');
}

// Hide modal
function hideModal() {
  const modal = document.getElementById('alertModal');
  if (modal) {
    modal.classList.remove('active');
  }
}

// Vote for alert
async function voteForAlert(alertId) {
  try {
    Utils.showLoading(true);
    
    const result = await AlertService.voteForAlert(alertId);
    
    Utils.showToast(`Vote recorded! New severity: ${Utils.getSeverityText(result.severity)}`, 'success');
    
    // Close modal and refresh views
    hideModal();
    
    // Refresh current section
    if (window.SmartCityApp.currentSection === 'dashboard') {
      Dashboard.refresh();
    } else if (window.SmartCityApp.currentSection === 'map') {
      refreshMapData();
    }
    
  } catch (error) {
    Utils.handleError(error, 'Voting for alert');
  } finally {
    Utils.showLoading(false);
  }
}

// Global error handler
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
  Utils.showToast('An unexpected error occurred', 'error');
});

// Handle unhandled promise rejections
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  Utils.showToast('An unexpected error occurred', 'error');
  event.preventDefault(); // Prevent default browser error handling
});

// Make key functions globally available
window.SmartCityApp.switchSection = switchSection;
window.SmartCityApp.showAlertModal = showAlertModal;
window.SmartCityApp.hideModal = hideModal;
