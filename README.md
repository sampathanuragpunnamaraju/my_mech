# FixMate - Vehicle Service Management System

A comprehensive, full-stack web application for managing vehicle service requests, connecting customers with verified garages through an admin-managed platform.

## 🚀 Features

### Customer Module
- **Vehicle Management**: Add, edit, and manage multiple vehicles
- **Service Booking**: Multi-step wizard for booking services
  - Select vehicle
  - Choose service type (car wash, engine repair, tire change, etc.)
  - Pick service mode (on-spot or slot booking)
  - Enter location with GPS support
- **Request Tracking**: Monitor service request status in real-time
- **Reviews & Ratings**: Rate and review completed services
- **Dashboard**: Overview of vehicles, active requests, and history

### Garage Module
- **3-Step Registration**:
  - Account information (username format: G + 6 digits)
  - Location details with GPS coordinates
  - Services offered and vehicle types supported
- **Approval System**: Admin verification before activation
- **Request Management**: View assigned, in-progress, and completed requests
- **OTP Verification**: Secure service initiation with customer OTP
- **Service Completion**: Mark jobs as complete with notes and images
- **Profile Management**: Update services, pricing, and availability

### Admin Module
- **Dashboard**: Comprehensive statistics and metrics
- **Garage Management**:
  - Review and approve/reject new garage registrations
  - View detailed garage profiles
  - Monitor garage performance
- **Request Management**:
  - Assign garages to customer requests
  - Send top 3 nearby garages to customers
  - Generate and send OTPs
  - Monitor service progress
  - Mark requests as completed
- **Customer Management**: View and manage customer accounts

## 🛠️ Tech Stack

### Frontend
- **React 18** with Vite
- **Redux Toolkit** for state management
- **React Router DOM** for routing
- **TailwindCSS** for styling
- **Framer Motion** for animations
- **Socket.io Client** for real-time updates
- **Axios** for API calls
- **React Hot Toast** for notifications
- **Lucide React** for icons

### Backend
- **Node.js** with **Express.js**
- **MongoDB** with **Mongoose** ODM
- **JWT** for authentication
- **Bcrypt** for password hashing
- **Socket.io** for real-time communication
- **Nodemailer** for email notifications
- **Twilio** for SMS (optional)
- **Helmet** for security
- **Morgan** for logging

## 📁 Project Structure

```
fixmate/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/    # Reusable components
│   │   │   ├── common/    # Button, Card, Input, Modal, etc.
│   │   │   ├── layout/    # Navbar, Footer
│   │   │   └── auth/      # ProtectedRoute
│   │   ├── pages/         # Page components
│   │   │   ├── auth/      # Login, Register
│   │   │   ├── customer/  # Dashboard, Vehicles, RequestService
│   │   │   ├── garage/    # Signup, Dashboard, Profile
│   │   │   └── admin/     # Dashboard, GarageManagement, RequestManagement
│   │   ├── services/      # API services
│   │   ├── store/         # Redux store and slices
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
└── server/                # Node.js backend
    ├── src/
    │   ├── controllers/   # Request handlers
    │   ├── models/        # Mongoose schemas
    │   ├── routes/        # API routes
    │   ├── middlewares/   # Auth, error handling
    │   ├── services/      # OTP, email, SMS services
    │   ├── utils/         # Geo utilities
    │   ├── app.js
    │   └── server.js
    └── package.json
```

## 🚦 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
cd fixmate
```

2. **Install server dependencies**
```bash
cd server
npm install
```

3. **Install client dependencies**
```bash
cd ../client
npm install
```

4. **Configure environment variables**

Create `.env` file in the `server` directory:
```env
PORT=5000
NODE_ENV=development

# MongoDB
MONGO_URI=mongodb://localhost:27017/fixmate

# JWT
JWT_SECRET=your_jwt_secret_key_here
JWT_EXPIRES_IN=7d

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Email (optional)
EMAIL_SERVICE=gmail
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_email_password

# SMS - Twilio (optional)
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_number

# OTP Settings
OTP_EXPIRY_MINUTES=10
OTP_MAX_ATTEMPTS=3

# Geo Search
DEFAULT_SEARCH_RADIUS_METERS=5000
```

Create `.env` file in the `client` directory (optional):
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

5. **Start MongoDB**
```bash
# If using local MongoDB
mongod
```

6. **Run the application**

Terminal 1 (Server):
```bash
cd server
npm run dev
```

Terminal 2 (Client):
```bash
cd client
npm run dev
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000

## 📱 Usage

### For Customers
1. Register at `/auth/register`
2. Add vehicles in the dashboard
3. Request service with the multi-step wizard
4. Track request status
5. Share OTP with garage mechanic when they arrive
6. Review service after completion

### For Garages
1. Register at `/garage/signup` with username format G123456
2. Wait for admin approval
3. View assigned requests in dashboard
4. Accept requests and visit customer
5. Enter customer's OTP to start service
6. Mark service as complete

### For Admins
1. Login with admin credentials
2. Review and approve garage registrations
3. Monitor service requests
4. Assign garages to customer requests
5. Send OTPs to customers
6. Track service completion

## 🔐 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- OTP verification for service initiation
- Rate limiting on API endpoints
- CORS protection
- Helmet.js security headers
- Input validation and sanitization
- Protected routes based on user roles

## 🌐 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Get current user

### Customer
- `GET /api/customer/vehicles` - Get vehicles
- `POST /api/customer/vehicles` - Add vehicle
- `POST /api/customer/requests` - Create service request
- `POST /api/customer/requests/:id/review` - Submit review

### Garage
- `POST /api/garage/register` - Register garage
- `GET /api/garage/requests` - Get assigned requests
- `POST /api/garage/requests/:id/enter-otp` - Verify OTP
- `POST /api/garage/requests/:id/complete` - Mark complete

### Admin
- `GET /api/admin/dashboard/stats` - Get statistics
- `GET /api/admin/garages` - List garages
- `POST /api/admin/garages/:id/status` - Approve/reject garage
- `POST /api/admin/requests/:id/assign` - Assign garage & send OTP

## 🎨 UI/UX Features

- **Dark Mode**: Toggle between light and dark themes
- **Responsive Design**: Works on all device sizes
- **Smooth Animations**: Framer Motion transitions
- **Real-time Updates**: Socket.io notifications
- **Toast Notifications**: User feedback for actions
- **Loading States**: Spinners and skeleton screens
- **Form Validation**: Client and server-side validation

## 🧪 Testing

```bash
# Server tests (when implemented)
cd server
npm test

# Client tests (when implemented)
cd client
npm test
```

## 📦 Build for Production

### Build Frontend
```bash
cd client
npm run build
```

### Deploy
- Frontend: Deploy `client/dist` to Netlify, Vercel, or similar
- Backend: Deploy to Heroku, Railway, or VPS
- Database: Use MongoDB Atlas for production

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the ISC License.

## 👥 Authors

- Your Name - Initial work

## 🙏 Acknowledgments

- TailwindCSS for the styling framework
- Lucide React for beautiful icons
- MongoDB for the database
- Express.js for the backend framework
- React team for the amazing frontend library

## 📞 Support

For support, email support@fixmate.com or create an issue in the repository.

---

**Built with ❤️ for seamless vehicle service management**
