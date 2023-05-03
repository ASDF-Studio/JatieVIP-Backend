const fetch = require('node-fetch');
const router = require('express').Router();

const HASURA_OPERATION = `
query MyQuery ($username:String!) {
  users(where: {username: {_eq: $username}}) {
    username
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
  // console.log('DEBUG: ', data);
  return data;
};

// Check Username
router.post('/getusername', async (req, res) => {
  try {
    // get request input
    const { username } = req.body;

    // run some business logic

    // execute the Hasura operation
    const { data, errors } = await execute({ username });

    // if Hasura operation errors, then throw error
    //   if (errors) {
    //     return res.status(400).json(errors[0])
    //   }

    if (data.users.length !== 0) {
      return res.status(223).json({
        status: false,
        message:
          'Sorry, this username is already taken, please choose another one.',
      });
    }
    // success
    return res.status(200).json({
      status: true,
      message: 'no username Found',
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
