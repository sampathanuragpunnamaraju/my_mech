# FixMate Setup Guide

Complete step-by-step guide to set up and run the FixMate application.

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** (v16 or higher) - [Download](https://nodejs.org/)
- **MongoDB** (v4.4 or higher) - [Download](https://www.mongodb.com/try/download/community)
- **Git** - [Download](https://git-scm.com/)
- **npm** or **yarn** package manager

## Installation Steps

### 1. MongoDB Setup

#### Option A: Local MongoDB
```bash
# Start MongoDB service
# Windows
net start MongoDB

# macOS (with Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

#### Option B: MongoDB Atlas (Cloud)
1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a new cluster
3. Get connection string (replace `<password>` with your password)
4. Whitelist your IP address

### 2. Server Setup

```bash
# Navigate to server directory
cd fixmate/server

# Install dependencies
npm install

# Create .env file
cp .env.example .env
```

Edit `.env` file with your configuration:

```env
PORT=5000
NODE_ENV=development

# MongoDB - Use one of these:
# Local MongoDB:
MONGO_URI=mongodb://localhost:27017/fixmate

# MongoDB Atlas:
# MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/fixmate?retryWrites=true&w=majority

# JWT Secret (generate a random string)
JWT_SECRET=your_super_secret_jwt_key_here_change_this
JWT_EXPIRES_IN=7d

# Frontend URL
FRONTEND_URL=http://localhost:5173

# Email Configuration (Optional - for notifications)
EMAIL_SERVICE=gmail
EMAIL_USER=your_email@gmail.com
EMAIL_PASSWORD=your_app_specific_password

# SMS Configuration (Optional - Twilio)
TWILIO_ACCOUNT_SID=your_twilio_account_sid
TWILIO_AUTH_TOKEN=your_twilio_auth_token
TWILIO_PHONE_NUMBER=+1234567890

# OTP Settings
OTP_EXPIRY_MINUTES=10
OTP_MAX_ATTEMPTS=3

# Geo Search
DEFAULT_SEARCH_RADIUS_METERS=5000
```

**Important Notes:**
- Change `JWT_SECRET` to a strong random string
- For Gmail, use [App Password](https://support.google.com/accounts/answer/185833) instead of regular password
- Twilio credentials are optional; OTPs will be logged to console in development mode

### 3. Client Setup

```bash
# Navigate to client directory
cd ../client

# Install dependencies
npm install

# Create .env file (optional)
cp .env.example .env
```

Edit `.env` file if needed:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

### 4. Running the Application

#### Terminal 1 - Start Server
```bash
cd server
npm run dev
```

You should see:
```
✅ MongoDB connected successfully
🚀 Server running on port 5000
📡 Environment: development
🌐 Frontend URL: http://localhost:5173
```

#### Terminal 2 - Start Client
```bash
cd client
npm run dev
```

You should see:
```
  VITE v5.0.8  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### 5. Access the Application

Open your browser and navigate to:
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/health

## Creating Test Accounts

### Admin Account
You need to manually create an admin account in MongoDB:

```javascript
// Connect to MongoDB
use fixmate

// Create admin account
db.admins.insertOne({
  name: "Admin User",
  email: "admin@fixmate.com",
  phone: "+1234567890",
  passwordHash: "$2b$10$YourHashedPasswordHere", // Use bcrypt to hash "admin123"
  role: "admin",
  createdAt: new Date(),
  updatedAt: new Date()
})
```

Or use this Node.js script:
```javascript
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');

async function createAdmin() {
  await mongoose.connect('mongodb://localhost:27017/fixmate');
  
  const Admin = require('./server/src/models/Admin');
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  const admin = await Admin.create({
    name: 'Admin User',
    email: 'admin@fixmate.com',
    phone: '+1234567890',
    passwordHash: hashedPassword,
    role: 'admin'
  });
  
  console.log('Admin created:', admin);
  process.exit(0);
}

createAdmin();
```

### Customer Account
Register through the UI:
1. Go to http://localhost:5173/auth/register
2. Fill in the form
3. Login with your credentials

### Garage Account
Register through the UI:
1. Go to http://localhost:5173/garage/signup
2. Complete the 3-step registration
3. Wait for admin approval
4. Login after approval

## Testing the Workflow

### 1. Customer Flow
1. Register as customer
2. Add a vehicle
3. Create service request
4. Wait for garage assignment
5. Share OTP with garage
6. Review after completion

### 2. Garage Flow
1. Register garage (username: G123456)
2. Wait for admin approval
3. View assigned requests
4. Enter customer OTP
5. Mark service as complete

### 3. Admin Flow
1. Login as admin
2. Approve pending garages
3. View service requests
4. Assign garages to requests
5. Monitor service progress

## Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution**: Ensure MongoDB is running
```bash
# Check MongoDB status
# Windows
sc query MongoDB

# macOS/Linux
sudo systemctl status mongod
```

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution**: Kill the process using the port
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# macOS/Linux
lsof -ti:5000 | xargs kill -9
```

### JWT Token Error
```
Error: jwt malformed
```
**Solution**: Clear browser localStorage and login again

### CORS Error
**Solution**: Ensure `FRONTEND_URL` in server `.env` matches your client URL

## Development Tips

### Hot Reload
Both server and client support hot reload:
- Server: Uses `nodemon` to restart on file changes
- Client: Uses Vite HMR for instant updates

### Debug Mode
Enable detailed logging:
```env
NODE_ENV=development
DEBUG=*
```

### API Testing
Use tools like:
- **Postman** - [Download](https://www.postman.com/)
- **Thunder Client** (VS Code extension)
- **curl** commands

Example API test:
```bash
# Health check
curl http://localhost:5000/health

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@fixmate.com","password":"admin123"}'
```

## Production Deployment

### Build Frontend
```bash
cd client
npm run build
```
This creates a `dist` folder with optimized static files.

### Environment Variables
Update `.env` for production:
```env
NODE_ENV=production
MONGO_URI=your_production_mongodb_uri
FRONTEND_URL=https://your-domain.com
```

### Deployment Platforms

#### Frontend
- **Vercel**: `vercel deploy`
- **Netlify**: Drag & drop `dist` folder
- **GitHub Pages**: Use `gh-pages` package

#### Backend
- **Heroku**: `git push heroku main`
- **Railway**: Connect GitHub repo
- **DigitalOcean**: Deploy on droplet
- **AWS EC2**: Deploy on instance

#### Database
- **MongoDB Atlas**: Managed cloud database
- **AWS DocumentDB**: MongoDB-compatible

## Support

If you encounter issues:
1. Check the console for error messages
2. Verify all environment variables are set
3. Ensure MongoDB is running
4. Check port availability
5. Review the logs in terminal

For additional help, create an issue in the repository.

---

**Happy Coding! 🚀**
