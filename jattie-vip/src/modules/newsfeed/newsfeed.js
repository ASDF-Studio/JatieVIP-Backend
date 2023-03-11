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
    userId
    postTitle
    postBody
    postImg
  }
}
`;

const HASURA_UPDATE_POST = `
mutation ($id: uuid!, $userId: uuid!, $postTitle: String! $postBody: String!, $postImg: String!) {
  update_post(where: {
    id: {_eq: $id},
    userId: {_eq: $userId}
  }, 
    _set: {
    postTitle: $postTitle, postBody: $postBody, postImg: $postImg}) {
    returning {
      id
      userId
      postTitle
      postBody
      postImg
    }
  }
}
`;

const HASURA_DELETE_POST = `
mutation ($id: uuid!, $userId: uuid!) {
  delete_post(
    where: {
    id: {_eq: $id},
    userId: {_eq: $userId}
  }) {
    returning {
      id
    }
  }
}
`;

// execute the parent operation in Hasura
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
  // console.log('DEBUG: ', data);
  return data;
};

const updatePost = async (variables, reqHeaders) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_UPDATE_POST,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  console.log('DEBUG: ', data);
  return data;
};

const deletePost = async (variables, reqHeaders) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_DELETE_POST,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  console.log('DEBUG: ', data);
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
    let postImg = '';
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

    let post = data.insert_post_one;

    // success

    return res.status(200).json({
      id: Array.isArray(post) ? post[0].id : post.id,
      postTitle: postTitle,
      postBody: postBody,
      postImg: postImg,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/update', upload.single('postImg'), async (req, res) => {
  try {
    const { id, userId, postTitle, postBody } = req.body;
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
    const { data, error } = await updatePost({
      id,
      userId,
      postTitle,
      postBody,
      postImg,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      console.log(error);
      return res.status(400).json({
        message: error.message,
      });
    }

    console.log('######### ', data);
    let post = data.update_post.returning[0];

    // success

    return res.status(200).json({
      id: post.id,
      userId: post.userId,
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

router.post('/delete', async (req, res) => {
  try {
    const { id, userId } = req.body;
    console.log(req.body);

    // execute the Hasura operation
    const { data, error } = await deletePost({
      id,
      userId,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      console.log(error);
      return res.status(400).json({
        message: error.message,
      });
    }

    // success

    return res.status(200).json({
      status: 'Post Deleted',
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
