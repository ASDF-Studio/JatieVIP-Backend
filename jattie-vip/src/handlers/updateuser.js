const fetch = require("node-fetch")

const HASURA_OPERATION = `
mutation MyMutation($id: uuid!, $fullname: String!, $primaryEmail: String!, $location: String!, $username: String!, $dob: date!, $gender: String!) {
  update_users(where: {id: {_eq: $id}}, _set: {fullName: $fullname, primaryEmail: $primaryEmail, location: $location, username: $username, dob: $dob, gender: $gender}) {
    affected_rows
    returning {
      id
      gender
      fullName
    }
  }
}
`;

// execute the parent operation in Hasura
const execute = async (variables) => {
  const fetchResponse = await fetch(
    "http://localhost:8080/v1/graphql",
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
  const { id, fullname, primaryEmail, location, username, dob, gender } = req.body.input;

  // run some business logic

  // execute the Hasura operation
  const { data, errors } = await execute({ id, fullname, primaryEmail, location, username, dob, gender });

  // if Hasura operation errors, then throw error
  if (errors) {
    return res.status(400).json(errors[0])
  }

  // success
  return res.json({
    ...data.update_users
  })

};
module.exports = handler;