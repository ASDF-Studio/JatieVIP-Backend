const accountSid =
  process.env.TWILIO_ACCOUNT_SID || "AC49518eafe04f9cef67f03fbcdf16f7c3";
const authToken =
  process.env.TWILIO_AUTH_TOKEN || "9d48fc7ff6fb1ce0a0ed9225030bd144";
const twilioNumber = process.env.TWILIO_NUMBER || "+18333562554";

const twilio = require("twilio");
const client = new twilio(accountSid, authToken);

exports.sendMessage = async (userNumber, message) => {
  try {
    console.log("sms send to ", userNumber, message);
    const res = await client.messages.create({
      body: message,
      to: `+${userNumber}`,
      from: twilioNumber,
      // messagingServiceSid: 'MGd801736439c0f5242b2f7153e39f80a0',
    });
    console.log("res ===== ", res);
  } catch (err) {
    console.log("=================   ", err.message);
    return err.message;
  }
};
