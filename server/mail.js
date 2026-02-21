const nodemailer = require('nodemailer');
require('dotenv').config();

// ⚠️ ACTION REQUIRED: Configure your SMTP settings here for real email sending
// To use Gmail: 
// 1. Enable 2FA on your Google Account
// 2. Create an "App Password" (https://myaccount.google.com/apppasswords)
// 3. Replace the credentials below
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

/**
 * Sends credentials to a newly created staff or merchant member
 * @param {string} name - User's full name
 * @param {string} email - User's email address
 * @param {string} password - User's assigned password
 * @param {string} role - User's role (staff/merchant)
 */
const sendCredentialsEmail = async (name, email, password, role) => {
  const mailOptions = {
    from: `DriveFlow <${process.env.EMAIL_USER}>`,
    to: email,
    subject: `Your DriveFlow ${role.charAt(0).toUpperCase() + role.slice(1)} Credentials`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #f97316; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Welcome to DriveFlow!</h1>
        </div>
        <div style="padding: 30px; background-color: white;">
          <p style="font-size: 16px; line-height: 1.5;">Hello <strong>${name}</strong>,</p>
          <p style="font-size: 16px; line-height: 1.5;">Your account has been created by the System Administrator. Here are your login credentials:</p>
          
          <div style="background-color: #fff7ed; border: 1px solid #ffedd5; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #7c2d12; font-weight: bold; width: 100px;">Name:</td>
                <td style="padding: 8px 0; color: #431407;">${name}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #7c2d12; font-weight: bold;">Email:</td>
                <td style="padding: 8px 0; color: #431407;">${email}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #7c2d12; font-weight: bold;">Password:</td>
                <td style="padding: 8px 0; color: #431407; font-family: monospace; font-size: 18px;">${password}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #7c2d12; font-weight: bold;">Role:</td>
                <td style="padding: 8px 0; color: #431407;"><span style="background-color: #f97316; color: white; padding: 2px 10px; border-radius: 20px; font-size: 12px; text-transform: uppercase;">${role}</span></td>
              </tr>
            </table>
          </div>
          
          <p style="font-size: 16px; line-height: 1.5;">You can now log in to your dashboard using the link below:</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/login" style="background-color: #f97316; color: white; padding: 12px 30px; text-decoration: none; border-radius: 30px; font-weight: bold; display: inline-block;">Login to Dashboard</a>
          </div>
          
          <p style="font-size: 14px; color: #64748b; font-style: italic;">For security reasons, we recommend changing your password after your first login.</p>
        </div>
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0; color: #94a3b8; font-size: 12px;">© 2026 DriveFlow System. All rights reserved.</p>
        </div>
      </div>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent: ' + info.response);
    return { success: true };
  } catch (error) {
    console.error('Error sending email:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Sends a confirmation email to the admin after adding a new member
 */
const sendAdminConfirmationEmail = async (name, email, password, role) => {
  const mailOptions = {
    from: `DriveFlow <${process.env.EMAIL_USER}>`,
    to: process.env.EMAIL_USER, // Admin's email
    subject: `Member Added Successfully: ${name}`,
    html: `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #2563eb; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">New Member Added</h1>
        </div>
        <div style="padding: 30px; background-color: white;">
          <p style="font-size: 16px; line-height: 1.5;">Hello Admin,</p>
          <p style="font-size: 16px; line-height: 1.5;">A new <strong>${role}</strong> has been successfully added to the system. Here are their credentials:</p>
          
          <div style="background-color: #f0f7ff; border: 1px solid #dbeafe; padding: 20px; border-radius: 8px; margin: 25px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #1e40af; font-weight: bold; width: 100px;">Name:</td>
                <td style="padding: 8px 0; color: #1e3a8a;">${name}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #1e40af; font-weight: bold;">Email:</td>
                <td style="padding: 8px 0; color: #1e3a8a;">${email}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #1e40af; font-weight: bold;">Password:</td>
                <td style="padding: 8px 0; color: #1e3a8a; font-family: monospace; font-size: 16px;">${password}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #1e40af; font-weight: bold;">Role:</td>
                <td style="padding: 8px 0; color: #1e3a8a;"><span style="background-color: #2563eb; color: white; padding: 2px 10px; border-radius: 20px; font-size: 12px; text-transform: uppercase;">${role}</span></td>
              </tr>
            </table>
          </div>
          
          <p style="font-size: 14px; color: #64748b;">The credentials have been sent to the member's email address.</p>
        </div>
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0; color: #94a3b8; font-size: 12px;">© 2026 DriveFlow System. All rights reserved.</p>
        </div>
      </div>
    `
  };

  try {
    await transporter.sendMail(mailOptions);
    return { success: true };
  } catch (error) {
    console.error('Error sending admin confirmation:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Sends a 6-digit OTP for password reset
 */
const sendOTPEmail = async (name, email, otp) => {
  const mailOptions = {
    from: `DriveFlow <${process.env.EMAIL_USER}>`,
    to: email,
    subject: 'Your DriveFlow Password Reset OTP',
    html: `
      <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #f97316; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">Password Reset Request</h1>
        </div>
        <div style="padding: 30px; background-color: white;">
          <p style="font-size: 16px; line-height: 1.5;">Hello <strong>${name}</strong>,</p>
          <p style="font-size: 16px; line-height: 1.5;">We received a request to reset your password. Use the OTP below to proceed with the reset. This OTP is valid for 10 minutes.</p>
          
          <div style="background-color: #fff7ed; border: 1px solid #ffedd5; padding: 25px; border-radius: 8px; margin: 25px 0; text-align: center;">
            <span style="font-family: monospace; font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #f97316;">${otp}</span>
          </div>
          
          <p style="font-size: 16px; line-height: 1.5;">If you didn't request a password reset, you can safely ignore this email.</p>
        </div>
        <div style="background-color: #f8fafc; padding: 20px; text-align: center; border-top: 1px solid #e2e8f0;">
          <p style="margin: 0; color: #94a3b8; font-size: 12px;">© 2026 DriveFlow System. All rights reserved.</p>
        </div>
      </div>
    `
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('OTP Email sent: ' + info.response);
    return { success: true };
  } catch (error) {
    console.error('Error sending OTP email:', error);
    return { success: false, error: error.message };
  }
};

module.exports = { sendCredentialsEmail, sendAdminConfirmationEmail, sendOTPEmail };
