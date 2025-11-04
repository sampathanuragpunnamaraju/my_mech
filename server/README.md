# FixMate Server

Backend API for FixMate - Vehicle Service Management System

## Tech Stack

- **Node.js** + **Express.js** - Server framework
- **MongoDB** + **Mongoose** - Database
- **JWT** - Authentication
- **Socket.io** - Real-time updates
- **Bcrypt** - Password hashing
- **Nodemailer** - Email service
- **Twilio** - SMS service (optional)

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and update the values:

```bash
cp .env.example .env
```

Required variables:
- `MONGO_URI` - MongoDB connection string
- `JWT_SECRET` - Secret key for JWT tokens
- `FRONTEND_URL` - Frontend application URL

Optional (for production):
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` - For SMS
- `EMAIL_USER`, `EMAIL_PASSWORD` - For email notifications

### 3. Start MongoDB

Make sure MongoDB is running locally or use MongoDB Atlas.

### 4. Run the Server

Development mode (with auto-reload):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

The server will start on `http://localhost:5000`

## API Endpoints

### Authentication (`/api/auth`)
- `POST /register` - Register new user (admin/customer)
- `POST /login` - Login user
- `GET /me` - Get current user profile

### Garage (`/api/garage`)
- `POST /register` - Register new garage (3-step form)
- `GET /search` - Search nearby garages (public)
- `GET /profile` - Get garage profile
- `PUT /profile` - Update garage profile
- `GET /requests` - Get all requests (assigned, active, completed)
- `POST /requests/:id/enter-otp` - Verify OTP and start service
- `POST /requests/:id/complete` - Mark service as completed

### Customer (`/api/customer`)
- `GET /vehicles` - Get all vehicles
- `POST /vehicles` - Add new vehicle
- `PUT /vehicles/:id` - Update vehicle
- `DELETE /vehicles/:id` - Delete vehicle
- `POST /requests` - Create service request
- `GET /requests` - Get all service requests
- `POST /requests/:id/select-garage` - Select garage from candidates
- `POST /requests/:id/review` - Submit review
- `POST /requests/:id/cancel` - Cancel request

### Admin (`/api/admin`)
- `GET /dashboard/stats` - Get dashboard statistics
- `GET /garages` - Get all garages (with filters)
- `GET /garages/:id` - Get garage details
- `POST /garages/:id/status` - Approve/reject garage
- `GET /requests` - Get all service requests
- `POST /requests/:id/assign` - Assign garage and send OTP
- `POST /requests/:id/send-otp` - Send OTP manually
- `POST /requests/:id/complete` - Mark request as completed
- `GET /customers` - Get all customers

## Database Models

### Admin
- name, email, phone, passwordHash, role

### Garage
- username (G + 6 digits), passwordHash, name, email, phone
- location (GeoJSON Point), address
- services, vehicleTypes, serviceModes
- status (Pending/Approved/Rejected)
- rating, reviews

### Customer
- name, email, phone, passwordHash
- location, vehicles (subdocuments)

### ServiceRequest
- customerId, vehicle, serviceType, mode
- location (GeoJSON Point)
- candidateGarages, selectedGarageId, assignedGarageId
- status, payment, review

### OTP
- serviceRequestId, customerId, otpHash
- expiresAt, attempts, verified

## Real-time Events (Socket.io)

Clients can connect with JWT token and receive real-time updates:

- `garage:approved` - Garage approval status changed
- `request:created` - New service request created
- `request:assigned` - Request assigned to garage
- `request:started` - Service started (OTP verified)
- `request:completed` - Service completed
- `review:added` - New review added

## Development Notes

- OTP is logged to console in development mode
- Email/SMS fallback to console if credentials not configured
- Default search radius: 5000 meters (5km)
- OTP expiry: 10 minutes
- Max OTP attempts: 3

## Security Features

- JWT authentication
- Password hashing with bcrypt
- Rate limiting (100 requests per 15 minutes)
- Helmet.js security headers
- CORS protection
- Input validation

## License

ISC
