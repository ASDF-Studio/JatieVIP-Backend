const fetch = require('node-fetch');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const HASURA_OPERATION = `
query($phoneNumber:numeric!) {
  users(where: { contact: {_eq: $phoneNumber}}){
    id
  }
}
`;

// execute the parent operation in Hasura
const execute = async (variables) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    body: JSON.stringify({
      query: HASURA_OPERATION,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  console.log('DEBUG: ', data);
  return data;
};

// Request Handler
const handler = async (req, res) => {
  console.log(req.body);
  // get request input
  const { phoneNumber } = req.body;

  // run some business logic

  // execute the Hasura operation
  const { data, errors } = await execute({ phoneNumber, otp });

  // if Hasura operation errors, then throw error
  if (errors) {
    return res.status(400).json({
      message: errors.message,
    });
  }

  // success
  return res.json({
    ...data.users,
  });
};

module.exports = handler;
