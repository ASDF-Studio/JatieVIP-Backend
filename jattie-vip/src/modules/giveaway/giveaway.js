require('dotenv').config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');

// Hasura Queries
const HASURA_FOLLOW_UNFOLLOW_USER = `
mutation MyMutation (
  $id: uuid!,
  $followers: _text!,
  $following: _text!) {
  update_users(
    where: {id: {_eq: $id}},
    _set: {
      followers: $followers, 
      following: $following},
    ) {
    returning {
      id
      username
      followers
      following
    }
  }
}
`;

// Execution query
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

router.post('/create', async (req, res) => {
  try {
    // run some business logic
    res.send('Create');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/update', async (req, res) => {
  try {
    // run some business logic
    res.send('update');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/delete', async (req, res) => {
  try {
    // run some business logic
    res.send('delete');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/join', async (req, res) => {
  try {
    // run some business logic
    res.send('Join');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/select_random_winners', async (req, res) => {
  try {
    // run some business logic
    res.send('Randomly Select Winners');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/winners_by_giveaway_id', async (req, res) => {
  try {
    // run some business logic
    res.send('winners by giveaway id');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
