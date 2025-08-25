const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');

// Get all alerts with optional filtering and geospatial queries
router.get('/', async (req, res) => {
  try {
    const { 
      status, 
      type, 
      severity, 
      lat, 
      lng, 
      radius = 5000, // default 5km radius
      limit = 100,
      page = 1 
    } = req.query;

    let query = {};
    
    // Filter by status
    if (status) query.status = status;
    
    // Filter by type
    if (type) query.type = type;
    
    // Filter by severity
    if (severity) query.severity = { $gte: parseInt(severity) };
    
    // Geospatial query if lat/lng provided
    if (lat && lng) {
      query.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: parseInt(radius)
        }
      };
    }

    const alerts = await Alert.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Alert.countDocuments(query);

    res.json({
      alerts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Error fetching alerts:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

// Get single alert by ID
router.get('/:id', async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }
    res.json(alert);
  } catch (error) {
    console.error('Error fetching alert:', error);
    res.status(500).json({ error: 'Failed to fetch alert' });
  }
});

// Create new alert
router.post('/', async (req, res) => {
  try {
    const {
      title,
      description,
      type,
      location, // { type: 'Point', coordinates: [lng, lat] }
      coordinates, // [lng, lat] - for backward compatibility
      address,
      reportedBy
    } = req.body;

    // Validation
    if (!title || !description || !type || !address || !reportedBy) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    let alertLocation;
    
    // Handle location data - support both formats
    if (location && location.coordinates) {
      if (!Array.isArray(location.coordinates) || location.coordinates.length !== 2) {
        return res.status(400).json({ error: 'Location coordinates must be [longitude, latitude]' });
      }
      alertLocation = location;
    } else if (coordinates) {
      if (!Array.isArray(coordinates) || coordinates.length !== 2) {
        return res.status(400).json({ error: 'Coordinates must be [longitude, latitude]' });
      }
      alertLocation = {
        type: 'Point',
        coordinates: coordinates
      };
    } else {
      return res.status(400).json({ error: 'Missing required field: location or coordinates' });
    }

    const alert = new Alert({
      title,
      description,
      type,
      location: alertLocation,
      address,
      reportedBy
    });

    await alert.save();
    
    // Emit real-time update
    req.io.emit('newAlert', alert);
    
    res.status(201).json(alert);
  } catch (error) {
    console.error('Error creating alert:', error);
    res.status(500).json({ error: 'Failed to create alert' });
  }
});

// Update alert status
router.put('/:id', async (req, res) => {
  try {
    const { status, assignedTo } = req.body;
    
    const updateData = {};
    if (status) updateData.status = status;
    if (assignedTo) updateData.assignedTo = assignedTo;
    
    if (status === 'resolved') {
      updateData.resolvedAt = new Date();
    }

    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    // Emit real-time update
    req.io.emit('alertUpdated', alert);

    res.json(alert);
  } catch (error) {
    console.error('Error updating alert:', error);
    res.status(500).json({ error: 'Failed to update alert' });
  }
});

// Vote for an alert (increase severity/priority)
router.post('/:id/vote', async (req, res) => {
  try {
    const { voterIP } = req.body;
    const alertId = req.params.id;

    const alert = await Alert.findById(alertId);
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    // Check if IP already voted
    if (alert.voters.includes(voterIP)) {
      return res.status(400).json({ error: 'Already voted for this alert' });
    }

    alert.votes += 1;
    alert.voters.push(voterIP);
    await alert.save(); // This will trigger the pre-save hook to recalculate severity

    // Emit real-time update
    req.io.emit('alertUpdated', alert);

    res.json({ votes: alert.votes, severity: alert.severity });
  } catch (error) {
    console.error('Error voting for alert:', error);
    res.status(500).json({ error: 'Failed to vote for alert' });
  }
});

// Get nearby alerts for clustering
router.get('/:id/nearby', async (req, res) => {
  try {
    const alert = await Alert.findById(req.params.id);
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    const radius = req.query.radius || 500; // 500 meters default
    const nearbyAlerts = await alert.findNearby(parseInt(radius));

    res.json(nearbyAlerts);
  } catch (error) {
    console.error('Error finding nearby alerts:', error);
    res.status(500).json({ error: 'Failed to find nearby alerts' });
  }
});

// Delete alert (admin only)
router.delete('/:id', async (req, res) => {
  try {
    const alert = await Alert.findByIdAndDelete(req.params.id);
    if (!alert) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    // Emit real-time update
    req.io.emit('alertDeleted', req.params.id);

    res.json({ message: 'Alert deleted successfully' });
  } catch (error) {
    console.error('Error deleting alert:', error);
    res.status(500).json({ error: 'Failed to delete alert' });
  }
});

module.exports = router;
