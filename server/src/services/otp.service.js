const bcrypt = require('bcrypt');
const OTP = require('../models/OTP');

// Generate random 6-digit OTP
exports.generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Hash OTP
exports.hashOTP = async (otp) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(otp, salt);
};

// Verify OTP
exports.verifyOTP = async (plainOTP, hashedOTP) => {
  return bcrypt.compare(plainOTP, hashedOTP);
};

// Create OTP record
exports.createOTPRecord = async (serviceRequestId, customerId, otp, garageId = null) => {
  const otpHash = await this.hashOTP(otp);
  const expiryMinutes = parseInt(process.env.OTP_EXPIRY_MINUTES) || 10;
  
  const otpRecord = new OTP({
    serviceRequestId,
    customerId,
    garageId,
    otpHash,
    expiresAt: new Date(Date.now() + expiryMinutes * 60 * 1000)
  });

  await otpRecord.save();
  return otpRecord;
};

// Validate OTP
exports.validateOTP = async (serviceRequestId, plainOTP) => {
  const otpRecord = await OTP.findOne({ 
    serviceRequestId,
    verified: false
  }).sort({ createdAt: -1 });

  if (!otpRecord) {
    return { 
      valid: false, 
      message: 'No OTP found for this request' 
    };
  }

  if (new Date() > otpRecord.expiresAt) {
    return { 
      valid: false, 
      message: 'OTP has expired' 
    };
  }

  const maxAttempts = parseInt(process.env.OTP_MAX_ATTEMPTS) || 3;
  if (otpRecord.attempts >= maxAttempts) {
    return { 
      valid: false, 
      message: 'Maximum OTP attempts exceeded' 
    };
  }

  // Increment attempts
  otpRecord.attempts += 1;
  await otpRecord.save();

  const isValid = await this.verifyOTP(plainOTP, otpRecord.otpHash);

  if (isValid) {
    otpRecord.verified = true;
    otpRecord.verifiedAt = new Date();
    await otpRecord.save();
    
    return { 
      valid: true, 
      message: 'OTP verified successfully',
      otpId: otpRecord._id
    };
  }

  return { 
    valid: false, 
    message: 'Invalid OTP',
    attemptsRemaining: maxAttempts - otpRecord.attempts
  };
};

// Generate and send OTP for garage approval workflow
exports.generateAndSendOtp = async (serviceRequestId, customer, garage) => {
  try {
    const otp = this.generateOTP();
    
    // Create OTP record
    const otpRecord = await this.createOTPRecord(
      serviceRequestId, 
      customer._id, 
      otp, 
      garage._id
    );

    // Send OTP to customer
    const { sendOTPSMS } = require('./sms.service');
    await sendOTPSMS(customer.phone, otp, customer.name);
    
    // Send OTP to garage (optional - they can get it from customer)
    if (garage.phone) {
      await sendOTPSMS(garage.phone, otp, garage.businessName || garage.name);
    }

    console.log('OTP generated and sent for garage approval:', {
      serviceRequestId,
      customerId: customer._id,
      garageId: garage._id,
      otp: process.env.NODE_ENV === 'development' ? otp : '[HIDDEN]'
    });

    return {
      success: true,
      otpId: otpRecord._id,
      message: 'OTP generated and sent successfully'
    };
  } catch (error) {
    console.error('Error generating and sending OTP:', error);
    throw error;
  }
};
