const accountSid = 'AC27d2d09f4c5e7f84be9796017e571de4';
const authToken = 'd1ecb60327ebdcafecab318d98e36e04';
const twilioNumber = '+15596489996';

const twilio = require('twilio');
const client = new twilio(accountSid, authToken);

exports.sendMessage = async (userNumber, message) => {
  try {
    await client.messages.create({
      body: message,
      to: `+${userNumber}`,
      from: twilioNumber,
    });
  } catch (err) {
    return err.message;
  }
};
