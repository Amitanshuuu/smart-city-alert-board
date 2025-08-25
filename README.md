# Smart City Alert Board

A real-time web application for reporting and tracking city infrastructure issues. Citizens can report problems like potholes, power outages, and other civic issues, while city officials can monitor and manage them through an interactive dashboard.

## Features

- **Interactive Map**: Live map showing all reported issues with clustering
- **Real-time Updates**: WebSocket integration for instant alert updates
- **Issue Reporting**: Simple form to report city problems with location selection
- **Dashboard Analytics**: Statistics and metrics for city officials
- **Community Engagement**: Citizens can vote on issues to prioritize them
- **Mobile Responsive**: Works seamlessly on desktop and mobile devices

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: MongoDB with geospatial indexing
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Real-time**: Socket.io for live updates
- **Maps**: Leaflet.js with OpenStreetMap tiles
- **UI**: Custom CSS with modern design patterns

## Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/smart-city-alert-board.git
   cd smart-city-alert-board
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   # Create .env file
   MONGODB_URI=mongodb://localhost:27017/smart-city-alerts
   PORT=3000
   NODE_ENV=development
   ```

4. **Start the application**
   ```bash
   npm start
   ```

5. **Open your browser**
   ```
   http://localhost:3000
   ```

## Database Setup

The application uses MongoDB. You can either:
- Install MongoDB locally
- Use MongoDB Atlas (cloud database)

The app will automatically create the necessary collections and indexes on first run.

## Project Structure

```
├── models/          # MongoDB schemas
├── routes/          # Express API routes
├── public/          # Frontend assets
│   ├── css/         # Stylesheets
│   ├── js/          # Client-side JavaScript
│   └── index.html   # Main HTML file
├── config/          # Database configuration
└── app.js           # Main server file
```

## API Endpoints

- `GET /api/reports` - Fetch all reports
- `POST /api/reports` - Create new report
- `PUT /api/reports/:id/vote` - Vote on a report
- `PUT /api/reports/:id/status` - Update report status

## Features Implemented

### 🗺️ Interactive Mapping
- Real-time alert visualization
- Geospatial clustering for performance
- Click-to-report functionality
- Location-based search and filtering

### 📊 Analytics Dashboard
- Live statistics and metrics
- Recent alerts overview
- Status tracking (Open/In Progress/Resolved)
- Community engagement metrics

### 🔄 Real-time Updates
- WebSocket connections for instant updates
- Live alert notifications
- Real-time voting and status changes
- Cross-client synchronization

### 📱 User Experience
- Responsive design for all devices
- Intuitive navigation and forms
- Progressive enhancement
- Accessible interface design

## Development

```bash
# Development mode with auto-restart
npm run dev

# Production mode
npm start

# Run tests (when implemented)
npm test
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## Future Enhancements

- User authentication system
- Email notifications for status updates
- Advanced analytics and reporting
- Mobile app development
- Integration with city management systems

## License

MIT License - see LICENSE file for details.

## Contact

Built by [Your Name] - [Your Email]  
Portfolio: [Your Portfolio URL]  
LinkedIn: [Your LinkedIn Profile]

---

*This project demonstrates full-stack web development skills, real-time web technologies, geospatial data handling, and modern UI/UX design principles.*
