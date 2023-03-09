require('dotenv').config();
const fetch = require('node-fetch');
const router = require('express').Router();
const { uploadImage } = require('../../core/s3');

const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const HASURA_OPERATION = `
mutation MyMutation($id: uuid!, $fullname: String!, $primaryEmail: String!, $location: String!, $username: String!, $dob: date!, $gender: String!, $profilePic: String!) {
  update_users(where: {id: {_eq: $id}}, _set: {fullName: $fullname, primaryEmail: $primaryEmail, location: $location, username: $username, dob: $dob, gender: $gender, profilePic: $profilePic}) {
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

const HASURA_UPLOAD_PHOTO = `
mutation ($phoneNumber: numeric!, $profilePic: String! ) {
  update_users(where: {
    contact: {_eq: $phoneNumber}}, 
    _set: {
      profilePic: $profilePic}) {
    returning {
      id
    }
  }
}
`;

// execute the parent operation in Hasura
const updateUser = async (variables) => {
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

const uploadPhoto = async (variables, reqHeaders) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_UPLOAD_PHOTO,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  // console.log('DEBUG ', data);
  return data;
};

router.post('/updateuser', upload.single('myimage'), async (req, res) => {
  try {
    // get request input
    let {
      id,
      fullname,
      primaryEmail,
      location,
      username,
      dob,
      gender,
      profilePic,
    } = req.body;
    const ourFile = req.file;
    const photoFileName = `photo-${+new Date()}.jpg`;

    // run some business logic
    const checkEmailData = await checkEmail({ primaryEmail });
    if (checkEmailData.data.users.length != 0) {
      if (checkEmailData.data.users[0].id != id) {
        return res.status(223).json({
          status: false,
          message: 'Email Already exist',
        });
      }
    }
    const checkUsernameData = await checkUsername({ username });
    if (checkUsernameData.data.users.length != 0) {
      if (checkUsernameData.data.users[0].id != id) {
        return res.status(223).json({
          status: false,
          message: 'Username Already exist',
        });
      }
    }

    // Upload to S3
    // let profilePic = profilePicURL;

    if (!profilePic && ourFile) {
      await uploadImage(ourFile, photoFileName);
      profilePic = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
    }

    // execute the Hasura operation
    const { data, errors } = await updateUser({
      id,
      fullname,
      primaryEmail,
      location,
      username,
      dob,
      gender,
      profilePic,
    });

    const user = data.update_users.returning[0];

    // if Hasura operation errors, then throw error
    if (errors) {
      return res.status(400).json(errors[0]);
    }

    // success
    return res.status(200).json({
      status: true,
      id: user.id,
      contact: user.contact,
      username: user.username,
      fullName: user.fullName,
      profilePic: user.profilePic,
      primaryEmail: user.primaryEmail,
      contact: user.contact,
      location: user.location,
      followers: user.followers,
      following: user.following,
      isVIP: user.isVIP,
      isAdmin: user.isAdmin,
      dateOfBirth: user.dob,
      gender: user.gender,
      message: 'User profile Updated Successfully',
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
