require('dotenv').config();
const router = require('express').Router();
const fetch = require('node-fetch');
const { uploadImage } = require('../../core/s3');

const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const HASURA_CREATE_POST = `
mutation ($userId: uuid!, $postTitle: String!, $postBody: String!, $postImg: _text!) {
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

const HASURA_GET_POST_BY_ID = `
query MyQuery ($id: uuid!) {
  post_by_pk(id: $id) {
    id
    userId
    postTitle
    postBody
    postImg
  }
}
`;

const HASURA_GET_POST_BY_USER_ID = `
query MyQuery($userId: uuid!) {
  post (where: {userId: {_eq: $userId}}) {
    id
    postTitle
    postBody
    postImg
  }
} `;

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
  console.log('DEBUG: ', data);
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

const getPostById = async (variables) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    body: JSON.stringify({
      query: HASURA_GET_POST_BY_ID,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  // console.log('DEBUG: ', data);
  return data;
};

const getPostByUserId = async (variables) => {
  const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
    method: 'POST',
    body: JSON.stringify({
      query: HASURA_GET_POST_BY_USER_ID,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  // console.log('DEBUG: ', data);
  return data;
};

// Login

router.post('/create', upload.array('postImg', 3), async (req, res) => {
  try {
    console.log('#########   ', req.files);
    const { userId, postTitle, postBody } = req.body;
    const imgFile = req.files;
    // const photoFileName = `photo-${+new Date()}.jpg`;

    // run some business logic

    let imageArray = [];

    // Upload to S3
    let postImg = `{''}`;

    // if (imgFile) {
    //   await uploadImage(imgFile, photoFileName);
    //   postImg = `{'https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}'}`;
    // }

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

router.post('/update', upload.single('postImg'), async (req, res) => {
  try {
    const { id, userId, postTitle, postBody } = req.body;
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

router.post('/single_post', async (req, res) => {
  try {
    const { id } = req.body;

    // execute the Hasura operation
    const { data, error } = await getPostById({
      id,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      console.log(error);
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const post = data.post_by_pk;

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

router.post('/post_by_user_id', async (req, res) => {
  try {
    const { userId } = req.body;

    // execute the Hasura operation
    const { data, error } = await getPostByUserId({
      userId,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      console.log(error);
      return res.status(400).json({
        message: error.message,
      });
    }

    console.log(data.post);
    // success
    const posts = data.post;

    return res.status(200).json({
      data: posts,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
