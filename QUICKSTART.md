# FixMate - Quick Start Guide

Get FixMate up and running in 5 minutes!

## 🚀 Quick Setup

### 1. Install Dependencies

```bash
# Install server dependencies
cd fixmate/server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Configure Environment

**Server** (`server/.env`):
```bash
cd server
cp .env.example .env
```

Edit `server/.env` - **Minimum required**:
```env
MONGO_URI=mongodb://localhost:27017/fixmate
JWT_SECRET=change_this_to_a_random_secret_key
FRONTEND_URL=http://localhost:5173
```

### 3. Start MongoDB

```bash
# Windows
net start MongoDB

# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

### 4. Run the Application

**Terminal 1 - Server**:
```bash
cd server
npm run dev
```

**Terminal 2 - Client**:
```bash
cd client
npm run dev
```

### 5. Access the App

Open browser: **http://localhost:5173**

## 🎯 Test the Application

### Create Admin Account

Run this in MongoDB shell or Compass:
```javascript
use fixmate

db.admins.insertOne({
  name: "Admin",
  email: "admin@fixmate.com",
  phone: "+1234567890",
  passwordHash: "$2b$10$rQZ0qH0YqH0YqH0YqH0YqOXxYqH0YqH0YqH0YqH0YqH0YqH0YqH0Y",
  // Password: admin123
  role: "admin",
  createdAt: new Date(),
  updatedAt: new Date()
})
```

### Test Accounts

| Role | Email | Password | Username |
|------|-------|----------|----------|
| Admin | admin@fixmate.com | admin123 | - |
| Customer | Register via UI | - | - |
| Garage | Register via UI | - | G123456 |

## 📱 User Flows

### Customer Journey
1. **Register**: `/auth/register`
2. **Add Vehicle**: Dashboard → Add Vehicle
3. **Request Service**: Request Service → Select vehicle → Choose service → Enter location
4. **Track Request**: View status in dashboard
5. **Share OTP**: When garage arrives
6. **Review**: After service completion

### Garage Journey
1. **Register**: `/garage/signup` (Username: G + 6 digits, e.g., G123456)
2. **Wait for Approval**: Admin reviews registration
3. **View Requests**: See assigned service requests
4. **Enter OTP**: Customer provides 6-digit OTP
5. **Complete Service**: Mark as complete

### Admin Journey
1. **Login**: `/auth/login` with admin credentials
2. **Approve Garages**: Review and approve pending registrations
3. **Manage Requests**: Assign garages to customer requests
4. **Send OTP**: Generate and send OTP to customers
5. **Monitor**: Track all service requests

## 🛠️ Common Commands

```bash
# Server
npm run dev          # Development with hot reload
npm start            # Production mode

# Client
npm run dev          # Development server
npm run build        # Build for production
npm run preview      # Preview production build

# Database
mongosh              # Open MongoDB shell
use fixmate          # Switch to fixmate database
db.admins.find()     # View all admins
```

## 🔧 Troubleshooting

**MongoDB not connecting?**
```bash
# Check if MongoDB is running
mongosh
```

**Port 5000 already in use?**
```bash
# Change PORT in server/.env
PORT=5001
```

**Can't login?**
- Clear browser localStorage
- Check MongoDB connection
- Verify credentials

## 📚 Key Features

✅ **Customer Module**
- Vehicle management
- Multi-step service booking
- Real-time request tracking
- Review & ratings

✅ **Garage Module**
- 3-step registration
- OTP verification
- Request management
- Profile management

✅ **Admin Module**
- Dashboard with statistics
- Garage approval system
- Request assignment
- OTP generation

✅ **Technical Features**
- JWT authentication
- OTP verification
- Geospatial search
- Real-time updates (Socket.io)
- Dark mode
- Responsive design

## 🎨 Tech Stack

**Frontend**: React 18, Vite, TailwindCSS, Redux Toolkit, Socket.io Client  
**Backend**: Node.js, Express, MongoDB, Mongoose, JWT, Socket.io  
**Tools**: Axios, Framer Motion, React Hot Toast, Lucide Icons

## 📖 Documentation

- **Full Setup Guide**: See `SETUP_GUIDE.md`
- **API Documentation**: See `server/README.md`
- **Project Overview**: See `README.md`

## 🆘 Need Help?

1. Check console for errors
2. Verify MongoDB is running
3. Ensure all dependencies are installed
4. Review environment variables
5. Check the detailed setup guide

---

**Ready to go! Start building with FixMate 🚗✨**
