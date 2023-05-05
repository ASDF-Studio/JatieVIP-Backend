require('dotenv').config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const config = require('../../core/config');
const { uploadImage } = require('../../core/s3');

// fetch hasura quries
const {
  HASURA_GIVEAWAY_CREATE,
  HASURA_GET_POST_BY_ID,
  HASURA_GIVEAWAY_UPDATE,
  HASURA_DELETE_POST,
  HASURA_GET_ALL_GIVEAWAY,
  HASURA_GET_ALL_GIVEAWAY_ACTIVE,
} = require('../../core/hasura-queries');

const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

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
  // console.log('DEBUG: ', data);
  return data;
};

router.post('/create', upload.array('myimage', 3), async (req, res) => {
  try {
    const { userId, postTitle, postBody, postExpires } = req.body;
    let { postImg } = req.body;
    const imgFile = req.files;
    const isGiveaway = true;
    const isGiveawayActive = true;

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

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GIVEAWAY_CREATE, {
      userId,
      postTitle,
      postBody,
      postImg,
      isGiveaway,
      isGiveawayActive,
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
      data: post,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/update', upload.array('myimage', 3), async (req, res) => {
  try {
    const { id, userId, postTitle, postBody, postExpires } = req.body;
    let { postImg } = req.body;
    const imgFile = req.files;
    const isGiveaway = true;
    const isGiveawayActive = true;
    // const photoFileName = `photo-${+new Date()}.jpg`;

    // run some business logic

    let postTable = HASURA_GET_POST_BY_ID;

    // Get post data from admin / user post tables
    const postData = await execute(postTable, {
      id,
    });

    if (postData.data.post_by_pk === null) {
      return res.status(200).json({
        message: 'The post does not exist',
      });
    }

    if (postData.data.post_by_pk.userId != userId) {
      return res.status(200).json({
        message: 'This user is not the owner of the post',
      });
    }

    // Upload to S3

    let imageArray = [];

    if (postImg) {
      if (Array.isArray(postImg)) {
        imageArray = [...postImg];
      } else {
        imageArray = [postImg];
      }
    }

    if (imgFile) {
      for (let i = 0; i < imgFile.length; i++) {
        const photoFileName = `photo-${+new Date()}`;
        await uploadImage(imgFile[i], photoFileName);
        const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
        imageArray.push(imageName);
      }
    }
    postImg = `{${imageArray}}`;

    let queryName = HASURA_GIVEAWAY_UPDATE;

    // execute the Hasura operation
    const { data, error } = await execute(queryName, {
      id,
      userId,
      postTitle,
      postBody,
      postImg,
      isGiveaway,
      isGiveawayActive,
      postExpires,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    let post = [];

    post = data.update_post.returning[0];

    // success

    return res.status(200).json({
      data: post,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/delete', async (req, res) => {
  try {
    const { id, userId } = req.body;

    let postTable = HASURA_GET_POST_BY_ID;

    // Get post data from admin / user post tables
    const postData = await execute(postTable, {
      id,
    });

    if (postData.data.post_by_pk === null) {
      return res.status(200).json({
        message: 'The post does not exist',
      });
    }

    if (!isAdmin(userId)) {
      if (postData.data.post_by_pk.userId != userId) {
        return res.status(200).json({
          message: 'This user is not the owner of the post',
        });
      }
    }

    let queryName = HASURA_DELETE_POST;

    // execute the Hasura operation
    const { data, error } = await execute(queryName, {
      id,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const deletedPostData = data.delete_post.returning;

    return res.status(200).json({
      status: 'Post Deleted',
      data: deletedPostData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/all_giveaway', async (req, res) => {
  try {
    const { loggedInUserId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_ALL_GIVEAWAY);
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const all_giveaway = data.post;

    return res.status(200).json({
      data: all_giveaway,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/all_giveaway_active', async (req, res) => {
  try {
    const { loggedInUserId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_ALL_GIVEAWAY_ACTIVE);
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const all_giveaway = data.post;

    return res.status(200).json({
      data: all_giveaway,
    });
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

const isAdmin = (id) => {
  if (id === config.ADMIN_ID) {
    return true;
  }
  return false;
};

module.exports = router;
