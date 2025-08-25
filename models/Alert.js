const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500
  },
  type: {
    type: String,
    required: true,
    enum: ['pothole', 'outage', 'vandalism', 'flooding', 'streetlight', 'traffic', 'waste', 'other']
  },
  severity: {
    type: Number,
    default: 1,
    min: 1,
    max: 5
  },
  status: {
    type: String,
    default: 'open',
    enum: ['open', 'in-progress', 'resolved', 'closed']
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true
    }
  },
  address: {
    type: String,
    required: true,
    trim: true
  },
  reportedBy: {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    phone: {
      type: String,
      trim: true
    }
  },
  votes: {
    type: Number,
    default: 1
  },
  voters: [{
    type: String // Store IP addresses to prevent duplicate voting
  }],
  images: [{
    filename: String,
    url: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  assignedTo: {
    department: String,
    assignee: String,
    assignedAt: Date
  },
  resolvedAt: Date,
  estimatedResolution: Date
}, {
  timestamps: true
});

// Create geospatial index for location-based queries
alertSchema.index({ location: '2dsphere' });

// Index for efficient queries
alertSchema.index({ type: 1, status: 1 });
alertSchema.index({ createdAt: -1 });
alertSchema.index({ severity: -1 });

// Calculate severity based on type, votes, and time
alertSchema.pre('save', function(next) {
  const alert = this;
  
  // Base severity by type
  const severityMap = {
    'flooding': 5,
    'outage': 4,
    'traffic': 3,
    'pothole': 2,
    'streetlight': 2,
    'vandalism': 2,
    'waste': 1,
    'other': 1
  };
  
  let baseSeverity = severityMap[alert.type] || 1;
  
  // Increase severity based on votes (community validation)
  if (alert.votes > 5) baseSeverity = Math.min(5, baseSeverity + 1);
  if (alert.votes > 10) baseSeverity = Math.min(5, baseSeverity + 1);
  
  // Increase severity if alert is old and unresolved
  const daysSinceReported = Math.floor((Date.now() - alert.createdAt) / (1000 * 60 * 60 * 24));
  if (daysSinceReported > 7 && alert.status === 'open') {
    baseSeverity = Math.min(5, baseSeverity + 1);
  }
  
  alert.severity = baseSeverity;
  next();
});

// Method to find nearby alerts (for clustering)
alertSchema.methods.findNearby = function(radiusInMeters = 500) {
  return this.constructor.find({
    location: {
      $near: {
        $geometry: this.location,
        $maxDistance: radiusInMeters
      }
    },
    _id: { $ne: this._id }
  });
};

// Static method to get alerts by area
alertSchema.statics.getByBounds = function(bounds) {
  return this.find({
    location: {
      $geoWithin: {
        $geometry: {
          type: 'Polygon',
          coordinates: [bounds]
        }
      }
    }
  });
};

module.exports = mongoose.model('Alert', alertSchema);
