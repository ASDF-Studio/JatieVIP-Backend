const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioNumber = process.env.TWILIO_NUMBER;

const twilio = require('twilio');
const client = new twilio(accountSid, authToken);

exports.sendMessage = async (userNumber, message) => {
  try {
       await client.messages.create({
      body: message,
      to: `+${userNumber[0].contact}`,
      from: twilioNumber,
    });
  } catch (err) {
    return err.message
    throw err;
  }
};
