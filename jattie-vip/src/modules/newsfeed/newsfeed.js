require('dotenv').config();
const router = require('express').Router();
const fetch = require('node-fetch');

const HASURA_LOGIN_OPERATION = `
query($phoneNumber:numeric!) {
  users(where: { contact: {_eq: $phoneNumber}}){
    id
    contact

  }
}
`;

const HASURA_SIGNUP_OPERATION = `
mutation ($phoneNumber: numeric!) {
  insert_users_one(object: {
    contact: $phoneNumber,
  }) {
    id
    contact
  }
}
`;

const HASURA_UPDATE_USER = `
mutation ($phoneNumber: numeric!, $otpExpireTime: timestamp! $otp: numeric!) {
  update_users(where: {
    contact: {_eq: $phoneNumber}}, 
    _set: {
    otpExpireTime: $otpExpireTime, otp: $otp}) {
    returning {
      id
    }
  }
}
`;

// execute the parent operation in Hasura
const loginExecute = async (variables, reqHeaders) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_LOGIN_OPERATION,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  return data;
};

const signupExecute = async (variables, reqHeaders) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_SIGNUP_OPERATION,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  return data;
};

const updateUser = async (variables, reqHeaders) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_UPDATE_USER,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  return data;
};

// Login

router.post('/create', async (req, res) => {
  try {
    res.send('create');
    // const { phoneNumber } = req.body;

    // // run some business logic

    // // execute the Hasura operation
    // const { data, errors } = await loginExecute({ phoneNumber });
    // let user = data.users;

    // // if Hasura operation errors, then throw error
    // if (error) {
    //   return res.status(400).json({
    //     message: errors.message,
    //   });
    // }

    // // success

    // return res.status(200).json({
    //   id: Array.isArray(user) ? user[0].id : user.id,
    //   isregistered: isregistered,
    // });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/update', async (req, res) => {
  try {
    res.send('update');
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/delete', async (req, res) => {
  try {
    res.send('delete');
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
