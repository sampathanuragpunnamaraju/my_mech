const nodemailer = require('nodemailer');

let transporter = null;

// Initialize email transporter
const initTransporter = () => {
  if (process.env.EMAIL_USER && process.env.EMAIL_PASSWORD) {
    try {
      transporter = nodemailer.createTransporter({
        service: process.env.EMAIL_SERVICE || 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASSWORD
        }
      });
      console.log('Email service initialized');
    } catch (error) {
      console.error('Failed to initialize email service:', error.message);
    }
  } else {
    console.warn('Email credentials not configured. Emails will be logged to console.');
  }
};

// Send email
exports.sendEmail = async (to, subject, html) => {
  try {
    if (!transporter) {
      initTransporter();
    }

    if (transporter) {
      const info = await transporter.sendMail({
        from: `"FixMate" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        html
      });
      console.log(`Email sent to ${to}: ${info.messageId}`);
      return { success: true, messageId: info.messageId };
    } else {
      // Fallback: Log to console in development
      console.log('=== EMAIL (Development Mode) ===');
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Body: ${html}`);
      console.log('================================');
      return { success: true, mode: 'development' };
    }
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: error.message };
  }
};

// Send OTP email
exports.sendOTPEmail = async (email, otp, customerName) => {
  const subject = 'FixMate - Service Verification OTP';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563EB;">FixMate Service Verification</h2>
      <p>Hi ${customerName},</p>
      <p>Your OTP for service verification is:</p>
      <div style="background-color: #f3f4f6; padding: 20px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #2563EB;">
        ${otp}
      </div>
      <p style="color: #6b7280; font-size: 14px;">This OTP is valid for 10 minutes. Do not share this OTP with anyone.</p>
      <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;">
      <p style="color: #9ca3af; font-size: 12px;">If you didn't request this OTP, please ignore this email.</p>
    </div>
  `;
  return this.sendEmail(email, subject, html);
};

// Send garage approval email
exports.sendGarageApprovalEmail = async (email, garageName, approved, reason = '') => {
  const subject = approved 
    ? 'FixMate - Garage Approved!' 
    : 'FixMate - Garage Registration Update';
  
  const html = approved
    ? `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #10b981;">Congratulations! 🎉</h2>
        <p>Your garage <strong>${garageName}</strong> has been approved on FixMate.</p>
        <p>You can now login to your dashboard and start accepting service requests from customers.</p>
        <a href="${process.env.FRONTEND_URL}/garage/login" style="display: inline-block; background-color: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 20px;">
          Login to Dashboard
        </a>
      </div>
    `
    : `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #ef4444;">Garage Registration Update</h2>
        <p>We regret to inform you that your garage registration for <strong>${garageName}</strong> has been rejected.</p>
        ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
        <p>Please contact our support team for more information.</p>
      </div>
    `;
  
  return this.sendEmail(email, subject, html);
};

// Send welcome email
exports.sendWelcomeEmail = async (email, name, role) => {
  const subject = 'Welcome to FixMate!';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: #2563EB;">Welcome to FixMate! 🚗</h2>
      <p>Hi ${name},</p>
      <p>Thank you for joining FixMate as a ${role}.</p>
      <p>We're excited to have you on board!</p>
      <a href="${process.env.FRONTEND_URL}" style="display: inline-block; background-color: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 20px;">
        Get Started
      </a>
    </div>
  `;
  return this.sendEmail(email, subject, html);
};
