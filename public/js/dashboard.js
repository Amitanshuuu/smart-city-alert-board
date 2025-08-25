// Dashboard functionality for Smart City Alert Board

const Dashboard = {
  stats: null,
  alerts: [],
  refreshInterval: null,
  
  // Initialize dashboard
  init() {
    console.log('Initializing Dashboard...');
    this.bindEvents();
    this.loadDashboardData();
    this.startAutoRefresh();
  },
  
  // Bind event listeners
  bindEvents() {
    // No specific dashboard events for now
    // Could add refresh button, filter changes, etc.
  },
  
  // Load all dashboard data
  async loadDashboardData() {
    try {
      Utils.showLoading(true);
      
      // Load stats and recent alerts in parallel
      const [statsData, alertsData] = await Promise.all([
        AlertService.getStats(),
        AlertService.getAlerts({ limit: 10, page: 1 })
      ]);
      
      this.stats = statsData;
      this.alerts = alertsData.alerts || [];
      
      this.renderStats();
      this.renderRecentAlerts();
      
    } catch (error) {
      Utils.handleError(error, 'Dashboard.loadDashboardData');
    } finally {
      Utils.showLoading(false);
    }
  },
  
  // Render statistics cards
  renderStats() {
    if (!this.stats) return;
    
    try {
      // Update total alerts
      const totalAlertsEl = document.getElementById('totalAlerts');
      if (totalAlertsEl) {
        totalAlertsEl.textContent = this.formatNumber(this.stats.totalAlerts);
      }
      
      // Update open alerts
      const openAlertsEl = document.getElementById('openAlerts');
      if (openAlertsEl) {
        const openCount = this.stats.alertsByStatus?.open || 0;
        openAlertsEl.textContent = this.formatNumber(openCount);
      }
      
      // Update resolved alerts
      const resolvedAlertsEl = document.getElementById('resolvedAlerts');
      if (resolvedAlertsEl) {
        const resolvedCount = this.stats.alertsByStatus?.resolved || 0;
        resolvedAlertsEl.textContent = this.formatNumber(resolvedCount);
      }
      
      // Update recent alerts (this week)
      const recentAlertsEl = document.getElementById('recentAlerts');
      if (recentAlertsEl) {
        recentAlertsEl.textContent = this.formatNumber(this.stats.recentAlerts);
      }
      
      console.log('Dashboard stats rendered successfully');
    } catch (error) {
      Utils.handleError(error, 'Dashboard.renderStats');
    }
  },
  
  // Render recent alerts list
  renderRecentAlerts() {
    const container = document.getElementById('recentAlertsList');
    if (!container) return;
    
    try {
      if (!this.alerts || this.alerts.length === 0) {
        container.innerHTML = '<div class="loading">No recent alerts found</div>';
        return;
      }
      
      container.innerHTML = this.alerts.map(alert => this.createAlertItemHTML(alert)).join('');
      
      // Bind click events to alert items
      container.querySelectorAll('.alert-item').forEach(item => {
        item.addEventListener('click', (e) => {
          const alertId = e.currentTarget.dataset.alertId;
          const alert = this.alerts.find(a => a._id === alertId);
          if (alert) {
            this.showAlertDetails(alert);
          }
        });
      });
      
      console.log(`Rendered ${this.alerts.length} recent alerts`);
    } catch (error) {
      Utils.handleError(error, 'Dashboard.renderRecentAlerts');
      container.innerHTML = '<div class="loading">Error loading alerts</div>';
    }
  },
  
  // Create HTML for a single alert item
  createAlertItemHTML(alert) {
    const typeInfo = Utils.getAlertTypeInfo(alert.type);
    const severityText = Utils.getSeverityText(alert.severity);
    const formattedDate = Utils.formatDate(alert.createdAt);
    const statusColor = Utils.getStatusColor(alert.status);
    
    return `
      <div class="alert-item severity-${alert.severity}" data-alert-id="${alert._id}">
        <div class="alert-info">
          <h4>
            <i class="fas ${typeInfo.icon}" style="color: ${typeInfo.color}; margin-right: 8px;"></i>
            ${Utils.truncateText(alert.title, 60)}
          </h4>
          <div class="alert-meta">
            <span><i class="fas fa-map-marker-alt"></i> ${Utils.truncateText(alert.address, 40)}</span>
            <span><i class="fas fa-clock"></i> ${formattedDate}</span>
            <span><i class="fas fa-thumbs-up"></i> ${alert.votes || 0} votes</span>
          </div>
        </div>
        <div class="alert-status">
          <span class="status-badge ${alert.status}" style="background-color: ${statusColor}; color: white;">
            ${alert.status.replace('-', ' ')}
          </span>
          <div style="font-size: 0.7rem; color: ${Utils.getSeverityColor(alert.severity)}; font-weight: bold; margin-top: 4px;">
            ${severityText}
          </div>
        </div>
      </div>
    `;
  },
  
  // Show alert details in modal
  showAlertDetails(alert) {
    if (window.showAlertModal) {
      window.showAlertModal(alert);
    }
  },
  
  // Format numbers for display
  formatNumber(num) {
    if (typeof num !== 'number') return '0';
    
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    } else {
      return num.toString();
    }
  },
  
  // Refresh dashboard data
  async refresh() {
    console.log('Refreshing dashboard data...');
    await this.loadDashboardData();
    Utils.showToast('Dashboard updated', 'success', 2000);
  },
  
  // Start auto-refresh
  startAutoRefresh(intervalMs = 60000) { // 1 minute default
    this.stopAutoRefresh(); // Clear any existing interval
    
    this.refreshInterval = setInterval(() => {
      this.loadDashboardData();
    }, intervalMs);
    
    console.log(`Dashboard auto-refresh started (${intervalMs}ms interval)`);
  },
  
  // Stop auto-refresh
  stopAutoRefresh() {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
      this.refreshInterval = null;
      console.log('Dashboard auto-refresh stopped');
    }
  },
  
  // Handle real-time updates
  handleRealtimeUpdate(eventType, data) {
    switch (eventType) {
      case 'newAlert':
        this.handleNewAlert(data);
        break;
      case 'alertUpdated':
        this.handleAlertUpdate(data);
        break;
      case 'alertDeleted':
        this.handleAlertDelete(data);
        break;
      default:
        console.log('Unknown real-time event:', eventType, data);
    }
  },
  
  // Handle new alert
  handleNewAlert(alert) {
    console.log('New alert received:', alert);
    
    // Add to beginning of alerts list
    this.alerts.unshift(alert);
    
    // Keep only recent alerts (limit to 10)
    if (this.alerts.length > 10) {
      this.alerts = this.alerts.slice(0, 10);
    }
    
    // Update display
    this.renderRecentAlerts();
    
    // Update stats (approximate)
    if (this.stats) {
      this.stats.totalAlerts += 1;
      this.stats.recentAlerts += 1;
      if (this.stats.alertsByStatus) {
        this.stats.alertsByStatus.open = (this.stats.alertsByStatus.open || 0) + 1;
      }
      this.renderStats();
    }
    
    // Show notification
    Utils.showToast(`New ${alert.type} alert: ${Utils.truncateText(alert.title, 50)}`, 'info');
  },
  
  // Handle alert update
  handleAlertUpdate(updatedAlert) {
    console.log('Alert updated:', updatedAlert);
    
    // Find and update in alerts list
    const alertIndex = this.alerts.findIndex(alert => alert._id === updatedAlert._id);
    if (alertIndex !== -1) {
      this.alerts[alertIndex] = updatedAlert;
      this.renderRecentAlerts();
    }
    
    // Update stats if status changed
    this.updateStatsForAlert(updatedAlert);
    
    // Show notification for status changes
    if (updatedAlert.status === 'resolved') {
      Utils.showToast(`Alert resolved: ${Utils.truncateText(updatedAlert.title, 50)}`, 'success');
    }
  },
  
  // Handle alert deletion
  handleAlertDelete(alertId) {
    console.log('Alert deleted:', alertId);
    
    // Remove from alerts list
    const alertIndex = this.alerts.findIndex(alert => alert._id === alertId);
    if (alertIndex !== -1) {
      this.alerts.splice(alertIndex, 1);
      this.renderRecentAlerts();
    }
    
    // Update stats
    if (this.stats) {
      this.stats.totalAlerts = Math.max(0, this.stats.totalAlerts - 1);
      this.renderStats();
    }
  },
  
  // Update stats for alert changes
  updateStatsForAlert(alert) {
    // This is a simplified implementation
    // In a real app, you might want to refetch stats or maintain more detailed tracking
    this.renderStats();
  },
  
  // Get dashboard data for export
  getExportData() {
    return {
      stats: this.stats,
      alerts: this.alerts,
      timestamp: new Date().toISOString()
    };
  },
  
  // Cleanup
  destroy() {
    this.stopAutoRefresh();
    this.stats = null;
    this.alerts = [];
  }
};

// Make Dashboard globally available
window.Dashboard = Dashboard;
