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

      const cronDate = dateToCron(date);
      const id = item.id;

      try {
        const job = schedule.scheduleJob(cronDate, async function () {
          await execute(HASURA_PUBLISH_SCHEDULED_POST, { id });
          console.log('All the mysteries');
        });
      } catch (error) {
        return res.json({
          error: error.message,
        });
      }
    });
    return res.status(200).json({
      status: 'Job scheduled',
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
}

const dateToCron = (date) => {
  const seconds = date.getSeconds();
  const minutes = date.getMinutes();
  const hours = date.getHours();
  const days = date.getDate();
  const months = date.getMonth();
  const year = date.getFullYear();

  return `${year} ${months} ${days} ${hours} ${minutes} ${seconds}`;
};

module.exports = { schedulePosts };
