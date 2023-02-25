require('dotenv').config();
const fetch = require('node-fetch');
const s3 = require('../core/s3.helper');
// const multer = require('multer');

// const storage = multer.memoryStorage();
// const upload = multer({ storage: storage });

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
  console.log('DEBUG ', data);
  return data;
};

// Request Handler
const handler = async (req, res) => {
  try {
    let { phoneNumber } = req.body;
    // let phoneNumber = 12345;
    console.log(phoneNumber);
    console.log(typeof phoneNumber);

    // Upload to S3
    const photo = req.body.photo;
    const photoFileName = `photo-${+new Date()}.jpg`;
    const profilePhoto = await s3.imageUpload(photoFileName, null, photo);

    // execute the Hasura operation

    const { result, error } = await uploadPhoto({
      phoneNumber,
      profilePhoto,
    });

    let user = result.users;
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    return res.json({
      id: user[0].id,
      // photoUpload: 'DONE',
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
};

module.exports = handler;
