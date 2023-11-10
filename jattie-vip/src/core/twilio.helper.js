const accountSid = "AC279df217792aea2c11b61650524bdfeb";
const authToken = "a7f669411fd1da1efd85b869dcd0d274";
const twilioNumber = "+18557610913";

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
