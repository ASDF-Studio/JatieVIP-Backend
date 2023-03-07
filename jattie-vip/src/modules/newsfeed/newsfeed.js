require('dotenv').config();
const router = require('express').Router();
const fetch = require('node-fetch');
const { uploadImage } = require('../../core/s3');

const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const HASURA_CREATE_POST = `
mutation ($userId: uuid!, $postTitle: String!, $postBody: String!, $postImg: String!) {
  insert_post_one(object: {
    userId: $userId, postTitle: $postTitle, postBody: $postBody, postImg: $postImg
  }) {
    id
  }
}
`;

const HASURA_LOGIN_OPERATION = `
query($phoneNumber:numeric!) {
  users(where: { contact: {_eq: $phoneNumber}}){
    id
    contact

  }
}
`;

const HASURA_UPDATE_USER = `
mutation ($phoneNumber: numeric!, $otpExpireTime: timestamp! $otp: numeric!) {
  update_users(where: {
    contact: {_eq: $phoneNumber}}, 
    _set: {
    otpExpireTime: $otpExpireTime, otp: $otp}) {
    returning {
      id
    }
  }
}
`;

// execute the parent operation in Hasura
const loginExecute = async (variables, reqHeaders) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_LOGIN_OPERATION,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  return data;
};

const createPost = async (variables, reqHeaders) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_CREATE_POST,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  console.log('DEBUG: ', data);
  return data;
};

const updateUser = async (variables, reqHeaders) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_UPDATE_USER,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  return data;
};

// Login

router.post('/create', upload.single('postImg'), async (req, res) => {
  try {
    const { userId, postTitle, postBody } = req.body;
    const imgFile = req.file;
    const photoFileName = `photo-${+new Date()}.jpg`;

    // run some business logic

    // Upload to S3
    let postImg = null;
    if (imgFile) {
      await uploadImage(imgFile, photoFileName);
      postImg = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
    }

    // execute the Hasura operation
    const { data, error } = await createPost({
      userId,
      postTitle,
      postBody,
      postImg,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.log('######## ', data);
    let post = data.insert_post_one;

    // success

    return res.status(200).json({
      id: Array.isArray(post) ? post[0].id : post.id,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/update', async (req, res) => {
  try {
    res.send('update');
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/delete', async (req, res) => {
  try {
    res.send('delete');
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
