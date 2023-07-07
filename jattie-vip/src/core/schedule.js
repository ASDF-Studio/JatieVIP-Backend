const dotenv = require('dotenv');
dotenv.config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const {
  HASURA_ALL_SCHEDULED_POST,
  HASURA_PUBLISH_SCHEDULED_POST,
  HASURA_GET_ALL_GIVEAWAY_ACTIVE,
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
