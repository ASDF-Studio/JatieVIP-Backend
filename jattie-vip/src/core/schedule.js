const dotenv = require('dotenv');
dotenv.config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const {
  HASURA_ALL_SCHEDULED_POST,
  HASURA_PUBLISH_SCHEDULED_POST,
} = require('./hasura-queries');
const schedule = require('node-schedule');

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
  console.log('########   Giveaway HIT');
  // get giveaway and add to node-schedule jobs to end them after expiry time
  try {
    // execute the Hasura operation
    const allActiveGiveaway = await execute(HASURA_ALL_SCHEDULED_POST);

    console.log('$$$$$$$$$  all giveaway', allActiveGiveaway);

    const fetchResponse = await fetch('http://localhost:3000/api/auth/test', {
      method: 'POST',
    });
    const data = await fetchResponse.json();

    console.log('###### fetch ', data);

    allActiveGiveaway.data.post.map(async (item) => {
      const dateText = item.postExpires;

      const date = new Date(dateText);
      const id = item.id;

      try {
        schedule.scheduleJob(date, async function () {
          const fetchResponse = await fetch(
            'http://localhost:3000/api/auth/test',
            {
              method: 'POST',
              // body: JSON.stringify({ giveawayId: id }),
            }
          );

          console.log('###### fetch ', fetchResponse);

          // const fetchResponse = await fetch(
          //   'http://localhost:3000/api/giveaway/select_random_winners',
          //   {
          //     method: 'POST',
          //     body: JSON.stringify({ giveawayId: id }),
          //   }
          // );

          // await execute(HASURA_PUBLISH_SCHEDULED_POST, { id });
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

const dateToCron = (date) => {
  const seconds = date.getSeconds();
  const minutes = date.getMinutes();
  const hours = date.getHours();
  const days = date.getDate();
  const months = date.getMonth();
  const year = date.getFullYear();

  return `${year}, ${months}, ${days}, ${hours}, ${minutes}, ${seconds}`;
};

module.exports = { schedulePosts, endGiveaway };
