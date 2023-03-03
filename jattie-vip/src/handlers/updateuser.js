const fetch = require('node-fetch');

const HASURA_OPERATION = `
mutation MyMutation($id: uuid!, $fullname: String!, $primaryEmail: String!, $location: String!, $username: String!, $dob: date!, $gender: String!) {
  update_users(where: {id: {_eq: $id}}, _set: {fullName: $fullname, primaryEmail: $primaryEmail, location: $location, username: $username, dob: $dob, gender: $gender}) {
    affected_rows
    returning {
      id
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
}
`;

const HASURA_CHECK_EMAIL = `
query MyQuery ($primaryEmail:String!){
  users(where: {primaryEmail: {_eq: $primaryEmail}}) {
    primaryEmail
  }
}`;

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

const checkEmail = async (variables) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    body: JSON.stringify({
      query: HASURA_CHECK_EMAIL,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  console.log('check email: ', data);
  return data;
};

// Request Handler
const handler = async (req, res) => {
  // get request input
  const { id, fullname, primaryEmail, location, username, dob, gender } =
    req.body;

  // run some business logic
  const result = await checkEmail({ primaryEmail });
  if (result.data.users.length != 0) {
    return res.status(223).json({
      status: false,
      message: 'Email Already exist',
    });
  }
  // execute the Hasura operation
  const { data, errors } = await execute({
    id,
    fullname,
    primaryEmail,
    location,
    username,
    dob,
    gender,
  });

  // if Hasura operation errors, then throw error
  if (errors) {
    return res.status(400).json(errors[0]);
  }

  // success
  return res.status(200).json({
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
    message: 'User profile Updated Successfully',
  });
};
module.exports = handler;
