# OTP Flow Updates - Status Names Updated

## ✅ Updated Status Flow

### **Old Status Flow:**
```
Pending → CandidateSent → SelectedByCustomer → OTPGenerated → InProgress → Completed
```

### **New Status Flow:**
```
Pending → Pending Admin Approval → Awaiting Garage Verification → In Service → Completed
```

## ✅ Backend Updates Made

### **1. Admin Controller - generateOTP Method**
**File:** `server/src/controllers/admin.controller.js`

**Changes:**
- ✅ **Status Check:** `SelectedByCustomer` → `Pending Admin Approval`
- ✅ **Status Set:** `OTPGenerated` → `Awaiting Garage Verification`

```javascript
// Before
if (request.status !== 'SelectedByCustomer') { ... }
request.status = 'OTPGenerated';

// After  
if (request.status !== 'Pending Admin Approval') { ... }
request.status = 'Awaiting Garage Verification';
```

### **2. Garage Controller - enterOTP Method**
**File:** `server/src/controllers/garage.controller.js`

**Changes:**
- ✅ **Status Check:** `OTPGenerated` → `Awaiting Garage Verification`
- ✅ **Status Set:** `InProgress` → `In Service`
- ✅ **Socket Events:** `request:inprogress` → `request:inservice`

```javascript
// Before
if (request.status !== 'OTPGenerated') { ... }
request.status = 'InProgress';
io.emit('request:inprogress', data);

// After
if (request.status !== 'Awaiting Garage Verification') { ... }
request.status = 'In Service';
io.emit('request:inservice', data);
```

### **3. Garage Controller - completeService Method**
**File:** `server/src/controllers/garage.controller.js`

**Changes:**
- ✅ **Status Check:** `InProgress` → `In Service`

```javascript
// Before
if (request.status !== 'InProgress') { ... }

// After
if (request.status !== 'In Service') { ... }
```

## ✅ Frontend Updates Made

### **1. Customer RequestService Component**
**File:** `client/src/pages/customer/RequestService.jsx`

**Changes:**
- ✅ **Socket Event Listener:** `request:inprogress` → `request:inservice`

```javascript
// Before
socketService.on('request:inprogress', handleInProgress);
socketService.off('request:inprogress', handleInProgress);

// After
socketService.on('request:inservice', handleInProgress);
socketService.off('request:inservice', handleInProgress);
```

## ✅ Complete OTP Flow Now

### **Step 1: Customer Creates Request**
- Status: `Pending Admin Approval`
- Admin sees request in dashboard

### **Step 2: Admin Generates OTP**
- **API:** `POST /api/admin/requests/:id/generate-otp`
- **Status Change:** `Pending Admin Approval` → `Awaiting Garage Verification`
- **Actions:** 
  - Generate 6-digit OTP
  - Store hashed OTP with TTL
  - Send OTP to customer via SMS
  - Emit `otp:sent` to customer
  - Emit `otp:required` to garage

### **Step 3: Garage Enters OTP**
- **API:** `POST /api/garage/requests/:id/enter-otp`
- **Status Change:** `Awaiting Garage Verification` → `In Service`
- **Actions:**
  - Validate OTP (max 3 attempts)
  - Start service timer
  - Emit `request:inservice` to customer & admin

### **Step 4: Service Completion**
- **API:** `POST /api/garage/requests/:id/complete`
- **Status Change:** `In Service` → `Completed`
- **Actions:**
  - Mark service complete
  - Emit `request:completed` to customer & admin

## ✅ Socket Events Updated

### **Customer Events:**
- `otp:sent` - OTP has been generated and sent
- `request:inservice` - Service has started (OTP verified)
- `request:completed` - Service completed

### **Admin Events:**
- `admin:new-request` - New request needs approval
- `request:inservice` - Service started notification
- `request:completed` - Service completed notification

### **Garage Events:**
- `otp:required` - OTP verification needed
- `request:inservice` - Service started confirmation

## ✅ Status Validation

### **Admin generateOTP:**
- ✅ Requires: `Pending Admin Approval`
- ✅ Sets to: `Awaiting Garage Verification`

### **Garage enterOTP:**
- ✅ Requires: `Awaiting Garage Verification`
- ✅ Sets to: `In Service`

### **Garage completeService:**
- ✅ Requires: `In Service`
- ✅ Sets to: `Completed`

## ✅ Database Status Enum Updated

**File:** `server/src/models/ServiceRequest.js`

```javascript
status: {
  type: String,
  enum: [
    'Pending',
    'Pending Admin Approval',      // NEW
    'Awaiting Garage Verification', // NEW  
    'In Service',                   // NEW
    'Completed',
    'Cancelled'
  ],
  default: 'Pending'
}
```

## ✅ Testing the Updated Flow

### **1. Create Service Request**
- Customer selects garage → Status: `Pending Admin Approval`

### **2. Admin Approval**
- Admin clicks "Generate OTP" → Status: `Awaiting Garage Verification`
- Customer and garage receive notifications

### **3. OTP Verification**
- Garage enters OTP → Status: `In Service`
- Service officially starts

### **4. Service Completion**
- Garage marks complete → Status: `Completed`

All status transitions now use the correct new status names and the OTP flow is fully updated! 🚀
