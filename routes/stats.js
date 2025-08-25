const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');

// Get dashboard statistics
router.get('/dashboard', async (req, res) => {
  try {
    const stats = await Promise.all([
      // Total alerts
      Alert.countDocuments(),
      
      // Alerts by status
      Alert.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      
      // Alerts by type
      Alert.aggregate([
        { $group: { _id: '$type', count: { $sum: 1 } } }
      ]),
      
      // Alerts by severity
      Alert.aggregate([
        { $group: { _id: '$severity', count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      
      // Recent alerts (last 7 days)
      Alert.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
      }),
      
      // Average resolution time for resolved alerts
      Alert.aggregate([
        { $match: { status: 'resolved', resolvedAt: { $exists: true } } },
        { 
          $group: { 
            _id: null, 
            avgResolutionTime: { 
              $avg: { 
                $subtract: ['$resolvedAt', '$createdAt'] 
              } 
            } 
          } 
        }
      ])
    ]);

    const [
      totalAlerts,
      alertsByStatus,
      alertsByType,
      alertsBySeverity,
      recentAlerts,
      avgResolutionTime
    ] = stats;

    res.json({
      totalAlerts,
      alertsByStatus: alertsByStatus.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      alertsByType: alertsByType.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      alertsBySeverity: alertsBySeverity.reduce((acc, item) => {
        acc[`severity${item._id}`] = item.count;
        return acc;
      }, {}),
      recentAlerts,
      avgResolutionTimeHours: avgResolutionTime.length > 0 
        ? Math.round(avgResolutionTime[0].avgResolutionTime / (1000 * 60 * 60))
        : 0
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard statistics' });
  }
});

// Get alerts heatmap data
router.get('/heatmap', async (req, res) => {
  try {
    const heatmapData = await Alert.aggregate([
      {
        $match: {
          status: { $in: ['open', 'in-progress'] }
        }
      },
      {
        $group: {
          _id: null,
          points: {
            $push: {
              lat: { $arrayElemAt: ['$location.coordinates', 1] },
              lng: { $arrayElemAt: ['$location.coordinates', 0] },
              intensity: '$severity'
            }
          }
        }
      }
    ]);

    res.json(heatmapData.length > 0 ? heatmapData[0].points : []);
  } catch (error) {
    console.error('Error fetching heatmap data:', error);
    res.status(500).json({ error: 'Failed to fetch heatmap data' });
  }
});

// Get clustering data for map
router.get('/clusters', async (req, res) => {
  try {
    const { zoom = 10 } = req.query;
    const precision = Math.max(1, Math.min(5, Math.floor(zoom / 3)));
    
    const clusters = await Alert.aggregate([
      {
        $match: {
          status: { $in: ['open', 'in-progress'] }
        }
      },
      {
        $group: {
          _id: {
            lat: { 
              $round: [
                { $arrayElemAt: ['$location.coordinates', 1] }, 
                precision
              ]
            },
            lng: { 
              $round: [
                { $arrayElemAt: ['$location.coordinates', 0] }, 
                precision
              ]
            }
          },
          count: { $sum: 1 },
          maxSeverity: { $max: '$severity' },
          alerts: { $push: '$$ROOT' }
        }
      },
      {
        $match: {
          count: { $gte: 1 }
        }
      }
    ]);

    res.json(clusters.map(cluster => ({
      position: [cluster._id.lat, cluster._id.lng],
      count: cluster.count,
      maxSeverity: cluster.maxSeverity,
      alerts: cluster.count <= 3 ? cluster.alerts : cluster.alerts.slice(0, 3)
    })));
  } catch (error) {
    console.error('Error fetching cluster data:', error);
    res.status(500).json({ error: 'Failed to fetch cluster data' });
  }
});

module.exports = router;
