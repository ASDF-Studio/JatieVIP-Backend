const accountSid =
  process.env.TWILIO_ACCOUNT_SID || 'AC27d2d09f4c5e7f84be9796017e571de4';
const authToken =
  process.env.TWILIO_AUTH_TOKEN || 'd1ecb60327ebdcafecab318d98e36e04';
const twilioNumber = process.env.TWILIO_NUMBER || '+15596489996';

const twilio = require('twilio');
const client = new twilio(accountSid, authToken);

exports.sendMessage = async (userNumber, message) => {
  try {
    await client.messages.create({
      body: message,
      to: `+${userNumber}`,
      // from: 'twilioNumber',
      messagingServiceSid: 'MGd801736439c0f5242b2f7153e39f80a0',
    });
  } catch (err) {
    // console.log(err.message);
    return err.message;
  }
};
