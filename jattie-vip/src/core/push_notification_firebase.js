const dotenv = require('dotenv');
dotenv.config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
// const { initializeApp } = require('firebase-admin/app');
let admin = require('firebase-admin');

// const app = initializeApp();

let serviceAccount = require('../../push-notifications-53a52-firebase-adminsdk-lc8hv-d7c0739fbf.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

// initializeApp({
//   credential: credential.cert(serviceAccount),
// });

async function pushNotification(messageToNotify, registrationTokens) {
  try {
    const message = {
      data: { text: messageToNotify },
      tokens: registrationTokens,
    };

    await getMessaging()
      .sendMulticast(message)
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
