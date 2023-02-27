const fetch = require("node-fetch")

const HASURA_OPERATION = `
query MyQuery ($username:String!) {
  users(where: {username: {_eq: $username}}) {
    username
  }
}
`;

// execute the parent operation in Hasura
const execute = async (variables) => {
  const fetchResponse = await fetch(
    "https://893f-103-223-15-30.in.ngrok.io/v1/graphql",
    {
      method: 'POST',
      body: JSON.stringify({
        query: HASURA_OPERATION,
        variables
      })
    }
  );
  const data = await fetchResponse.json();
  console.log('DEBUG: ', data);
  return data;
};
  

// Request Handler
const handler = async (req, res) => {

  // get request input
  const { username } = req.body;

  // run some business logic

  // execute the Hasura operation
  const { data, errors } = await execute({ username });

  // if Hasura operation errors, then throw error
  if (errors) {
    return res.status(400).json(errors[0])
  }

  if(data.users.length !== 0){
    return res.status(223).json({
        ...data.users,
        "message":"username Alreday exist"
      })
  }
  // success
  return res.status(200).json({
    ...data.users,
    "message":"no username Found"
  })

};
module.exports = handler;