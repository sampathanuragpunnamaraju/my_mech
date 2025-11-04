// SMS service using Twilio (can be replaced with any SMS provider)

let twilioClient = null;

// Initialize Twilio client
const initTwilio = () => {
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    try {
      const twilio = require('twilio');
      twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );
      console.log('Twilio SMS service initialized');
    } catch (error) {
      console.error('Failed to initialize Twilio:', error.message);
    }
  } else {
    console.warn('Twilio credentials not configured. SMS will be logged to console.');
  }
};

// Send SMS
exports.sendSMS = async (to, message) => {
  try {
    if (!twilioClient) {
      initTwilio();
    }

    if (twilioClient && process.env.TWILIO_PHONE_NUMBER) {
      const result = await twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: to
      });
      console.log(`SMS sent to ${to}: ${result.sid}`);
      return { success: true, sid: result.sid };
    } else {
      // Fallback: Log to console in development
      console.log('=== SMS (Development Mode) ===');
      console.log(`To: ${to}`);
      console.log(`Message: ${message}`);
      console.log('==============================');
      return { success: true, mode: 'development' };
    }
  } catch (error) {
    console.error('Error sending SMS:', error);
    return { success: false, error: error.message };
  }
};

// Send OTP via SMS
exports.sendOTPSMS = async (phone, otp, customerName) => {
  const message = `Hi ${customerName}, your FixMate service verification OTP is: ${otp}. Valid for 10 minutes. Do not share this OTP.`;
  return this.sendSMS(phone, message);
};

// Send garage approval notification
exports.sendGarageApprovalSMS = async (phone, garageName, approved) => {
  const message = approved
    ? `Congratulations! Your garage "${garageName}" has been approved on FixMate. You can now login and start accepting service requests.`
    : `Your garage registration for "${garageName}" has been rejected. Please contact support for more information.`;
  
  return this.sendSMS(phone, message);
};

// Send service assignment notification
exports.sendServiceAssignmentSMS = async (phone, serviceName, garageDetails) => {
  const message = `Your ${serviceName} request has been assigned to ${garageDetails}. They will contact you shortly.`;
  return this.sendSMS(phone, message);
};
