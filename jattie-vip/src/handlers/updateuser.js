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
    id
    primaryEmail
  }
}`;

const USERNAME_CHECK = `
query MyQuery ($username:String!) {
  users(where: {username: {_eq: $username}}) {
    id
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

const checkEmail = async (variables) => {
    const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
        method: 'POST',
        body: JSON.stringify({
            query: HASURA_CHECK_EMAIL,
            variables,
        }),
    });
    const data = await fetchResponse.json();
    // console.log('check email: ', data);
    return data;
};

const checkUsername = async (variables) => {
    const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
        method: 'POST',
        body: JSON.stringify({
            query: USERNAME_CHECK,
            variables,
        }),
    });
    const data = await fetchResponse.json();
    // console.log('DEBUG: ', data);
    return data;
};

// Request Handler
const handler = async (req, res) => {
    // get request input
    const { id, fullname, primaryEmail, location, username, dob, gender } =
        req.body;

    return true;

    // // run some business logic
    // const checkEmailData = await checkEmail({ primaryEmail });
    // if (checkEmailData.data.users.length != 0) {
    //   if (checkEmailData.data.users[0].id != id) {
    //     return res.status(223).json({
    //       status: false,
    //       message: 'Email Already exist',
    //     });
    //   }
    // }
    // const checkUsernameData = await checkUsername({ username });
    // if (checkUsernameData.data.users.length != 0) {
    //   if (checkUsernameData.data.users[0].id != id) {
    //     return res.status(223).json({
    //       status: false,
    //       message: 'Username Already exist',
    //     });
    //   }
    // }
    // // execute the Hasura operation
    // const { data, errors } = await execute({
    //   id,
    //   fullname,
    //   primaryEmail,
    //   location,
    //   username,
    //   dob,
    //   gender,
    // });

    // const user = data.update_users.returning[0];

    // // if Hasura operation errors, then throw error
    // if (errors) {
    //   return res.status(400).json(errors[0]);
    // }

    // // success
    // return res.status(200).json({
    //   status: true,
    //   id: user.id,
    //   contact: user.contact,
    //   username: user.username,
    //   fullName: user.fullName,
    //   profilePic: user.profilePic,
    //   primaryEmail: user.primaryEmail,
    //   contact: user.contact,
    //   location: user.location,
    //   followers: user.followers,
    //   following: user.following,
    //   isVIP: user.isVIP,
    //   isAdmin: user.isAdmin,
    //   dateOfBirth: user.dob,
    //   gender: user.gender,
    //   message: 'User profile Updated Successfully',
    // });
};
module.exports = handler;
