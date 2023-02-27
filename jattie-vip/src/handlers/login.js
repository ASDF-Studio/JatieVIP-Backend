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

function generateVerificationCode() {
  return Math.floor(10000 + Math.random() * 89999);
}

async function twilioMessage(user, token) {
  const msg = 'Your verification code for Jattie Vip is ' + token;
  return await twilio.sendMessage(user, msg);
}

// Request Handler
const handler = async (req, res) => {
  try {
    const { phoneNumber } = req.body;
    // run some business logic
    const otp = await generateVerificationCode();
    const currentTime = new Date();
    const tokenExpiration = parseInt(process.env.TOKEN_EXPIRATION) || 125;
    const otpExpire = currentTime.setSeconds(
      currentTime.getSeconds() + tokenExpiration
    );

    // execute the Hasura operation
    const { data, errors } = await loginExecute({ phoneNumber });
    let user = data.users;

    if (errors) {
      return res.status(400).json({
        message: errors.message,
      });
    }
<<<<<<< HEAD
    //console.log(user , "sdjfhsjkdfg++++++++++++sldhfk")
    if (!user.length === 0) {
      const sendMessae = await twilioMessage(user[0].contact, otp);
    }

=======

    if(!user.length === 0){
      const sendMessae = await twilioMessage(user[0].contact , otp);
    }
    
>>>>>>> 7463368f883c96f87d4ae30fc59668516f14a432
    if (user.length === 0) {
      const sendMessae = await twilioMessage(phoneNumber, otp);

      if (sendMessae) {
        return res.status(400).json({
          message: sendMessae,
        });
      }
      const { data, errors } = await signupExecute({ phoneNumber });
      user = data.insert_users_one;
      if (errors) {
        return res.status(400).json({
          message: errors.message,
        });
      }
    }
    var otpExpireTime = new Date(otpExpire);
    const { result, error } = await updateUser({
      phoneNumber,
      otp,
      otpExpireTime,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: errors.message,
      });
    }
<<<<<<< HEAD

    // success
    return res.json({
      id: user[0].id,
=======
  
    // success
    return res.status(200).json({
     id:user[0].id,
     contact:user[0].contact
>>>>>>> 7463368f883c96f87d4ae30fc59668516f14a432
    });
  } catch (error) {
<<<<<<< HEAD
    return res.json({
      error: error.message,
=======
    return res.status(500).json({
     error:error.message
>>>>>>> 7463368f883c96f87d4ae30fc59668516f14a432
    });
  }
  // get request input
};

module.exports = handler;
