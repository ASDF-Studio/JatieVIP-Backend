const dotenv = require('dotenv');
dotenv.config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
// const { initializeApp } = require('firebase-admin/app');
const { admin } = require('firebase-admin');

const app = initializeApp();

var serviceAccount = require('../../push-notifications-53a52-firebase-adminsdk-lc8hv-d7c0739fbf.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const execute = async (query, variables) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    body: JSON.stringify({
      query: query,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  // console.log('DEBUG: ', data);
  return data;
};

async function pushNotification(messageToNotify) {
  try {
    // Create a list containing up to 500 registration tokens.
    // These registration tokens come from the client FCM SDKs.
    const registrationTokens = [
      'YOUR_REGISTRATION_TOKEN_1',
      // …
      'YOUR_REGISTRATION_TOKEN_N',
    ];

    const message = {
      data: { text: messageToNotify },
      tokens: registrationTokens,
    };

    getMessaging()
      .sendMulticast(message)
      .then((response) => {
        if (response.failureCount > 0) {
          const failedTokens = [];
          response.responses.forEach((resp, idx) => {
            if (!resp.success) {
              failedTokens.push(registrationTokens[idx]);
            }
          });
          console.log('List of tokens that caused failures: ' + failedTokens);
        }

        console.log(response.successCount + ' messages were sent successfully');
      });

    return res.status(200).json({
      status: 'Notification sent!',
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
}

module.exports = { pushNotification };
