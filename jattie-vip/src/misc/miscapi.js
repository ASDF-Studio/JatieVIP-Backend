const router = require('express').Router();
require('dotenv').config();
const fetch = require('node-fetch');
const { uploadImage } = require('../core/s3');

const multer = require('multer');
// const upload = multer({ dest: 'uploads/' });

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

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
  // console.log('DEBUG ', data);
  return data;
};

// Upload Image
router.post('/upload', upload.single('myimage'), async (req, res) => {
  try {
    const ourFile = req.file;
    let { phoneNumber } = req.body;

    const photoFileName = `photo-${+new Date()}.jpg`;

    // Upload to S3
    const uploadedPhoto = await uploadImage(ourFile, photoFileName);
    // console.log('######## ', uploadedPhoto);

    const profilePic = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;

    // https://jatievip.s3.us-east-2.amazonaws.com/photo-1677823513561.jpg
    // https://d2wwqw32p0xkid.cloudfront.net/

    // execute the Hasura operation

    const result = await uploadPhoto({
      phoneNumber,
      profilePic,
    });

    // if Hasura operation errors, then throw error

    // if (error) {
    //   return res.status(400).json({
    //     message: error.message,
    //   });
    // }

    // console.log('########## ', result.data.update_users.returning[0]);
    let user = result.data.update_users.returning;

    // success
    // res.send(result);
    return res.status(200).json({
      status: true,
      id: user[0].id,
      url: uploadedPhoto.Location,
      message: 'profile pic uploaded successfully',
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
