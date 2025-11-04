# FixMate Dynamic Booking Flow - Testing Guide

## Overview
This guide provides step-by-step instructions to test the complete dynamic booking flow:
**Customer → Admin → Garage OTP**

## Prerequisites
1. Server running on `http://localhost:5000`
2. Client running on `http://localhost:5173`
3. MongoDB connected
4. Admin account created: `sampathpunnamaraju@gmail.com` / `admin123`
5. At least one garage registered and approved
6. At least one customer registered

## Flow Testing Steps

### Step 1: Customer Creates Service Request
**Endpoint:** `POST /api/customer/request-service`

**Test with Postman:**
```json
POST http://localhost:5000/api/customer/request-service
Headers:
  Authorization: Bearer <customer_jwt_token>
  Content-Type: application/json

Body:
{
  "vehicle": {
    "vehicleId": "673d1234567890abcdef1234",
    "type": "4W",
    "name": "Honda City",
    "company": "Honda",
    "color": "White",
    "number": "KA01AB1234"
  },
  "serviceType": "car-wash",
  "mode": "on-spot",
  "location": {
    "coordinates": [77.5946, 12.9716],
    "address": "Bangalore, Karnataka",
    "city": "Bangalore",
    "pincode": "560001"
  }
}
```

**Expected Response:**
```json
{
  "success": true,
  "requestId": "673d1234567890abcdef5678",
  "status": "Pending"
}
```

**Socket Events Emitted:**
- `admin:new-request` → `admin-room`

**Frontend Behavior:**
- Shows "Finding Nearby Garages — Waiting for admin"
- Listens for `request:candidates` event

---

### Step 2: Admin Gets Pending Requests
**Endpoint:** `GET /api/admin/requests?status=Pending`

**Test with Postman:**
```json
GET http://localhost:5000/api/admin/requests?status=Pending
Headers:
  Authorization: Bearer <admin_jwt_token>
```

**Expected Response:**
```json
{
  "success": true,
  "count": 1,
  "requests": [
    {
      "_id": "673d1234567890abcdef5678",
      "customerId": {...},
      "vehicle": {...},
      "serviceTypes": ["car-wash"],
      "mode": "on-spot",
      "location": {...},
      "status": "Pending",
      "createdAt": "2024-11-02T16:30:00.000Z"
    }
  ]
}
```

---

### Step 3: Admin Sends Top 3 Garages
**Endpoint:** `POST /api/admin/requests/:requestId/send-top3`

**Test with Postman:**
```json
POST http://localhost:5000/api/admin/requests/673d1234567890abcdef5678/send-top3
Headers:
  Authorization: Bearer <admin_jwt_token>
  Content-Type: application/json

Body:
{
  "garageIds": [
    "673d1234567890abcdef9999",
    "673d1234567890abcdefaaaa",
    "673d1234567890abcdefbbbb"
  ]
}
```

**Expected Response:**
```json
{
  "success": true
}
```

**Socket Events Emitted:**
- `request:candidates` → `customer-<customerId>`

**Frontend Behavior:**
- Customer UI immediately shows "Choose Garage" step
- Displays 3 garages with details (name, distance, price, rating)

---

### Step 4: Customer Selects Garage
**Endpoint:** `POST /api/customer/requests/:requestId/select-garage`

**Test with Postman:**
```json
POST http://localhost:5000/api/customer/requests/673d1234567890abcdef5678/select-garage
Headers:
  Authorization: Bearer <customer_jwt_token>
  Content-Type: application/json

Body:
{
  "selectedGarageId": "673d1234567890abcdef9999"
}
```

**Expected Response:**
```json
{
  "success": true
}
```

**Socket Events Emitted:**
- `admin:request-selected` → `admin-room`

**Frontend Behavior:**
- Shows "Waiting for admin to generate OTP"

---

### Step 5: Admin Generates OTP
**Endpoint:** `POST /api/admin/requests/:requestId/generate-otp`

**Test with Postman:**
```json
POST http://localhost:5000/api/admin/requests/673d1234567890abcdef5678/generate-otp
Headers:
  Authorization: Bearer <admin_jwt_token>
  Content-Type: application/json
```

**Expected Response:**
```json
{
  "success": true
}
```

**Socket Events Emitted:**
- `otp:sent` → `customer-<customerId>`
- `otp:required` → `garage-<selectedGarageId>`

**Console Log (Development Only):**
```
OTP generated for request: 673d1234567890abcdef5678 OTP (dev only): 123456
```

**Frontend Behavior:**
- Customer: Shows "OTP sent to garage"
- Garage: Shows "Enter OTP to start service"

---

### Step 6: Garage Enters OTP
**Endpoint:** `POST /api/garage/requests/:requestId/enter-otp`

**Test with Postman:**
```json
POST http://localhost:5000/api/garage/requests/673d1234567890abcdef5678/enter-otp
Headers:
  Authorization: Bearer <garage_jwt_token>
  Content-Type: application/json

Body:
{
  "otp": "123456"
}
```

**Expected Response (Success):**
```json
{
  "success": true
}
```

**Expected Response (Failure):**
```json
{
  "success": false,
  "message": "Invalid OTP",
  "attemptsRemaining": 2
}
```

**Socket Events Emitted (Success):**
- `request:inprogress` → `customer-<customerId>`
- `request:inprogress` → `admin-room`

**Frontend Behavior:**
- Customer: Shows "Service In Progress"
- Admin: Updates request status to "InProgress"
- Garage: Shows service management interface

---

## Database Status Flow
```
Pending → CandidateSent → SelectedByCustomer → OTPGenerated → InProgress → Completed
```

## Socket Room Structure
- **Admin:** `admin-room`
- **Customer:** `customer-<customerId>`
- **Garage:** `garage-<garageId>`

## Testing with Frontend

### 1. Customer Flow
1. Login as customer
2. Go to "Request Service"
3. Fill vehicle, service type, location
4. Submit request
5. Wait for garage candidates (socket event)
6. Select a garage
7. Wait for OTP confirmation

### 2. Admin Flow
1. Login as admin
2. Go to "Service Requests"
3. See pending requests
4. Select top 3 garages for a request
5. Generate OTP when customer selects garage

### 3. Garage Flow
1. Login as garage
2. Listen for OTP requirement notification
3. Enter OTP to start service

## Error Handling
- Invalid OTP: Shows attempts remaining
- Expired OTP: Generates new OTP
- Network issues: Fallback to polling every 3s
- Duplicate actions: Proper status validation

## Performance Notes
- Socket events provide real-time updates
- Fallback polling prevents missed updates
- OTP expires in 10 minutes
- Maximum 3 OTP attempts

## Security Features
- OTP stored as hash in database
- JWT authentication for all endpoints
- Rate limiting on API endpoints
- Socket authentication required

## Console Logs for Debugging
All major actions log to console in development:
- Service request creation
- Socket event emissions
- OTP generation (masked in production)
- Garage selection
- Status transitions

## Testing Checklist
- [ ] Customer can create service request
- [ ] Admin receives real-time notification
- [ ] Admin can send top 3 garages
- [ ] Customer receives garage candidates immediately
- [ ] Customer can select garage
- [ ] Admin receives selection notification
- [ ] Admin can generate OTP
- [ ] Customer and garage receive OTP notifications
- [ ] Garage can enter correct OTP
- [ ] Invalid OTP shows proper error
- [ ] Service status updates to InProgress
- [ ] All socket events work without page reload
