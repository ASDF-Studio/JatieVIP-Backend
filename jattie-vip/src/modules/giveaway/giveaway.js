require('dotenv').config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const { uploadImage } = require('../../core/s3');

const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Hasura Queries
const HASURA_GIVEAWAY_CREATE = `
mutation (
      $userId: uuid!, 
      $postTitle: String!, 
      $postBody: String!, 
      $postImg: _text!, 
      $isGiveaway: Boolean!, 
      $postExpires: timestamptz!
    ) {
    insert_post_one(object: {
      userId: $userId, 
      postTitle: $postTitle, 
      postBody: $postBody, 
      postImg: $postImg,
      isGiveaway: $isGiveaway,
      postExpires: $postExpires
    }) {
      id
      userId
      postTitle
      postBody
      postImg
      isGiveaway
      postExpires
    }
  }
`;

// Execution query
const execute = async (query, variables) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    body: JSON.stringify({
      query: query,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  //   console.log('DEBUG: ', data);
  return data;
};

router.post('/create', upload.array('myimage', 3), async (req, res) => {
  try {
    const { userId, postTitle, postBody, postExpires } = req.body;
    let { postImg } = req.body;
    const imgFile = req.files;

    // run some business logic

    // Upload to S3

    let imageArray = [];

    if (imgFile) {
      for (let i = 0; i < imgFile.length; i++) {
        const photoFileName = `photo-${+new Date()}`;
        await uploadImage(imgFile[i], photoFileName);
        const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
        imageArray.push(imageName);
      }
    }
    postImg = `{${imageArray}}`;
    const isGiveaway = true;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GIVEAWAY_CREATE, {
      userId,
      postTitle,
      postBody,
      postImg,
      isGiveaway,
      postExpires,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    let post = data.insert_post_one;

    // success

    return res.status(200).json({
      id: Array.isArray(post) ? post[0].id : post.id,
      postTitle: post.postTitle,
      postBody: post.postBody,
      postImg: post.postImg,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/update', async (req, res) => {
  try {
    // run some business logic
    res.send('update');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/delete', async (req, res) => {
  try {
    // run some business logic
    res.send('delete');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/join', async (req, res) => {
  try {
    // run some business logic
    res.send('Join');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/select_random_winners', async (req, res) => {
  try {
    // run some business logic
    res.send('Randomly Select Winners');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/winners_by_giveaway_id', async (req, res) => {
  try {
    // run some business logic
    res.send('winners by giveaway id');
    // execute the Hasura operation
    // if Hasura operation errors, then throw error
    // success
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
