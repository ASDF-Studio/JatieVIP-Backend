require('dotenv').config();
const fetch = require('node-fetch');
const twilio = require('../core/twilio.helper');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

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
mutation ($phoneNumber: numeric!, $otpExpireTime: timestamp!) {
  update_users(where: {
    contact: {_eq: $phoneNumber}}, 
    _set: {
    otpExpireTime: $otpExpireTime}) {
    id
  }
}
`;

// execute the parent operation in Hasura
const loginExecute = async (variables, reqHeaders) => {
  console.log(variables , 'varisables+++++++++')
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

function generateVerificationCode() {
  return Math.floor(10000 + Math.random() * 89999);
}

async function twilioMessage(user) {
  const msg = 'Your verification code for Move is ' + user.token;
  await twilio.sendMessage(user, msg);
}

// Request Handler
const handler = async (req, res) => {
  // get request input
  const { phoneNumber } = req.body.input;
  // run some business logic

  // execute the Hasura operation
  const { data, errors } = await loginExecute({ phoneNumber });
  let user = data.users;

  if (user.length === 0) {
    const { data, errors } = await signupExecute({ phoneNumber });
    user = data.insert_users_one;

    if (errors) {
      return res.status(400).json({
        message: errors.message,
      });
    }
  }

  // if Hasura operation errors, then throw error
  if (errors) {
    return res.status(400).json({
      message: errors.message,
    });
  }

  const token = await generateVerificationCode();
  const currentTime = new Date();
  const tokenExpiration = parseInt(process.env.TOKEN_EXPIRATION) || 125;
  const tokenExpirationTime = currentTime.setSeconds(
    currentTime.getSeconds() + tokenExpiration
  );

  const { result, error } = await updateUser({
    phoneNumber,
    token,
    tokenExpirationTime,
  });
  const sendMessae = await twilioMessage(user);

 

  // success
  return res.json({
   id:user[0].id,
  });
};

module.exports = handler;
