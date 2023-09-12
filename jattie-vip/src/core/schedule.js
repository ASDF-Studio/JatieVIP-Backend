const dotenv = require('dotenv');
dotenv.config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const {
  HASURA_ALL_SCHEDULED_POST,
  HASURA_PUBLISH_SCHEDULED_POST,
  HASURA_GET_ALL_GIVEAWAY_ACTIVE,
  HASURA_GET_FCM_TOKEN_LIST,
  HASURA_GET_FCM_TOKEN_LIST_GIVEAWAY,
  HASURA_ALL_SCHEDULED_POST_EXCLUSIVE,
  HASURA_GET_FCM_TOKEN_LIST_EXCLUSIVE,
} = require('./hasura-queries');
const schedule = require('node-schedule');
const { pushNotification } = require('./push_notification_firebase');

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

async function schedulePosts() {
  // get scheduled posts and add to node-schedule jobs
  try {
    // execute the Hasura operation
    const allScheduledPost = await execute(HASURA_ALL_SCHEDULED_POST);

    allScheduledPost.data.post.map(async (item) => {
      const dateText = item.scheduleDetails;

      const date = new Date(dateText);
      const id = item.id;

      try {
        schedule.scheduleJob(date, async function () {
          await execute(HASURA_PUBLISH_SCHEDULED_POST, { id });
          const fcm_token_list = await execute(HASURA_GET_FCM_TOKEN_LIST);
          let fcm_token_array = [];
          if (fcm_token_list.data.push_notification.length > 0) {
            fcm_token_list.data.push_notification.map((item) => {
              fcm_token_array.push(item.fcm_token);
            });
          }

          let messageToNotifyWIthTokens = {
            notification: {
              title: 'JatieVIP - New post',
              body: 'Jatie added a new post!',
            },
            tokens: fcm_token_array,
          };

          await pushNotification(messageToNotifyWIthTokens);

          // console.log('#####   All the mysteries');
        });
      } catch (error) {
        return {
          error: error.message,
        };
      }
    });
    return {
      status: 'Job scheduled',
    };
  } catch (error) {
    return {
      error: error.message,
    };
  }
}

async function scheduleExclusivePosts() {
  // get scheduled exclusive posts and add to node-schedule jobs
  try {
    // execute the Hasura operation
    const allScheduledPost = await execute(HASURA_ALL_SCHEDULED_POST_EXCLUSIVE);

    allScheduledPost.data.post.map(async (item) => {
      const dateText = item.scheduleDetails;

      const date = new Date(dateText);
      const id = item.id;

      try {
        schedule.scheduleJob(date, async function () {
          await execute(HASURA_PUBLISH_SCHEDULED_POST, { id });
          const fcm_token_list = await execute(
            HASURA_GET_FCM_TOKEN_LIST_EXCLUSIVE
          );
          let fcm_token_array = [];
          if (fcm_token_list.data.push_notification.length > 0) {
            fcm_token_list.data.push_notification.map((item) => {
              fcm_token_array.push(item.fcm_token);
            });
          }

          if (fcm_token_array.length > 0) {
            let messageToNotifyWIthTokens = {
              notification: {
                title: 'JatieVIP - New exclusive post',
                body: 'Jatie added a exclusive post!',
              },
              tokens: fcm_token_array,
              data: {
                screenName: 'singlePost',
                postId: post.id,
              },
            };
            await pushNotification(messageToNotifyWIthTokens);
          }

          // console.log('#####   All the mysteries');
        });
      } catch (error) {
        return {
          error: error.message,
        };
      }
    });
    return {
      status: 'Job scheduled',
    };
  } catch (error) {
    return {
      error: error.message,
    };
  }
}

async function endGiveaway() {
  // get giveaway and add to node-schedule jobs to end them after expiry time
  try {
    // execute the Hasura operation
    let today = new Date();
    const dateCursor = new Date(today.getTime());

    const allActiveGiveaway = await execute(HASURA_GET_ALL_GIVEAWAY_ACTIVE, {
      dateCursor,
    });

    allActiveGiveaway.data.post.map(async (item) => {
      const dateText = item.postExpires;
      const date = new Date(dateText);
      const giveawayId = item.id;

      try {
        schedule.scheduleJob(date, async function () {
          let headers = {
            'Content-Type': 'application/json',
          };
          var raw = JSON.stringify({
            giveawayId: giveawayId,
          });

          let requestOptions = {
            method: 'POST',
            headers: headers,
            body: raw,
          };

          const fetchResponse = await fetch(
            'http://localhost:4005/api/giveaway/select_random_winners',
            requestOptions
          );
          const data = await fetchResponse.json();
          // console.log('#####   All the mysteries');
        });
      } catch (error) {
        return {
          error: error.message,
        };
      }
    });
    return {
      status: 'Job scheduled',
    };
  } catch (error) {
    return {
      error: error.message,
    };
  }
}

async function notificationForGiveawayEnd() {
  // get giveaway and add to node-schedule jobs to end them after expiry time
  try {
    // execute the Hasura operation
    let today = new Date();
    const dateCursor = new Date(today.getTime());

    const allActiveGiveaway = await execute(HASURA_GET_ALL_GIVEAWAY_ACTIVE, {
      dateCursor,
    });

    allActiveGiveaway.data.post.map(async (item) => {
      const dateText = item.postExpires;
      const timeBefore = 12 * 60 * 60 * 1000; // 12 hours before end of the giveaway
      const dateInUnix = new Date(dateText) - timeBefore;

      const date = new Date(dateInUnix);
      const giveawayId = item.id;

      try {
        schedule.scheduleJob(date, async function () {
          const fcm_token_list = await execute(
            HASURA_GET_FCM_TOKEN_LIST_GIVEAWAY
          );
          let fcm_token_array = [];
          if (fcm_token_list.data.push_notification.length > 0) {
            fcm_token_list.data.push_notification.map((item) => {
              fcm_token_array.push(item.fcm_token);
            });
          }

          let messageToNotifyWIthTokens = {
            notification: {
              title: 'JatieVIP - Giveaway ending soon!',
              body: 'JatieVIP Giveaway ending soon!!',
            },
            tokens: fcm_token_array,
            data: {
              screenName: 'singlePost',
              postId: item.id,
            },
          };

          await pushNotification(messageToNotifyWIthTokens);
        });
      } catch (error) {
        return {
          error: error.message,
        };
      }
    });
    return {
      status: 'Job scheduled',
    };
  } catch (error) {
    return {
      error: error.message,
    };
  }
}

const dateToCron = (date) => {
  const seconds = date.getSeconds();
  const minutes = date.getMinutes();
  const hours = date.getHours();
  const days = date.getDate();
  const months = date.getMonth();
  const year = date.getFullYear();

  return `${year}, ${months}, ${days}, ${hours}, ${minutes}, ${seconds}`;
};

module.exports = {
  schedulePosts,
  endGiveaway,
  notificationForGiveawayEnd,
  scheduleExclusivePosts,
};
