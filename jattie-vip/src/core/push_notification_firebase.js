const dotenv = require('dotenv');
dotenv.config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
// const { getMessaging } = require('firebase-admin');
// const { getMessaging } = require('firebase-admin/messaging');
let admin = require('firebase-admin');

// const app = initializeApp();

let serviceAccount = require('../../push-notifications-53a52-firebase-adminsdk-lc8hv-c9c453313c.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// initializeApp({
//   credential: credential.cert(serviceAccount),
// });

async function pushNotification(messageToNotifyWIthTokens) {
  try {
    // const message = {
    //   data: { text: messageToNotify },
    //   tokens: registrationTokens,
    // };

    await admin
      .messaging()
      .sendEachForMulticast(messageToNotifyWIthTokens)
      .then((response) => {
        console.log(response.successCount + ' messages were sent successfully');
      })
      .catch((error) => {
        return error.message;
      });

    return {
      status: 'Notification sent!',
    };
  } catch (error) {
    return {
      error: error.message,
    };
  }
}

module.exports = { pushNotification };
