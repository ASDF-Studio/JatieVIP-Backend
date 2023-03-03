const fetch = require('node-fetch');

const HASURA_VERIFY_OTP = `
query MyQuery($phoneNumber: numeric!, $otp: numeric!) {
  users(where: {contact: {_eq: $phoneNumber}, otp: {_eq: $otp}}) {
    id
    otp
    otpExpireTime
    username
    fullName
    profilePic
    primaryEmail
    contact
    location
    followers
    following
    isVIP
    isAdmin
    dob
    gender
  }
}
`;

// execute the parent operation in Hasura
const verifyotp = async (variables, reqHeaders) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_VERIFY_OTP,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  console.log('DEBUG: ', data);
  return data;
};

// Request Handler
const handler = async (req, res) => {
  // get request input
  const { phoneNumber, otp } = req.body;

  // run some business logic

  // execute the Hasura operation
  const { data, errors } = await verifyotp({ phoneNumber, otp });

  if (data.users.length === 0) {
    return res.status(400).json({
      status: false,
      message: "Sorry, the code didn't match",
    });
  }

  if (data.users[0].otpExpireTime < new Date()) {
    return res.status(400).json({
      status: false,
      message: 'otp expired',
    });
  }

  // if Hasura operation errors, then throw error
  if (errors) {
    return res.status(400).json(errors[0]);
  }

  // success
  return res.json({
    status: true,
    id: data.users[0].id,
    contact: data.users[0].contact,
    username: data.users[0].username,
    fullName: data.users[0].fullName,
    profilePic: data.users[0].profilePic,
    primaryEmail: data.users[0].primaryEmail,
    contact: data.users[0].contact,
    location: data.users[0].location,
    followers: data.users[0].followers,
    following: data.users[0].following,
    isVIP: data.users[0].isVIP,
    isAdmin: data.users[0].isAdmin,
    dateOfBirth: data.users[0].dob,
    gender: data.users[0].gender,
    message: 'otp verified',
  });
};
module.exports = handler;
