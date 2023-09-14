require('dotenv').config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const config = require('../../core/config');
const { uploadImage } = require('../../core/s3');

// fetch hasura quries
const {
  HASURA_EXCLUSIVE_CREATE,
  HASURA_EXCLUSIVE_UPDATE,
  HASURA_GET_POST_BY_ID,
  HASURA_DELETE_POST,
  HASURA_GET_ALL_EXCLUSIVE_POST,
  HASURA_GET_EXCLUSIVE_POST_BY_ID,
  HASURA_GET_FCM_TOKEN_LIST_EXCLUSIVE,
} = require('../../core/hasura-queries');

const multer = require('multer');
const { scheduleExclusivePosts } = require('../../core/schedule');
const { pushNotification } = require('../../core/push_notification_firebase');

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

router.post(
  '/create',
  upload.fields([
    { name: 'myimage', maxCount: 3 },
    { name: 'videoPoster', maxCount: 3 },
  ]),
  async (req, res) => {
    try {
      const { userId, postTitle, postBody, isVIPonly } = req.body;
      let { postImg, isScheduled, scheduleDetails } = req.body;
      const imgFile = req.files;
      const isExclusive = true;
      const isAdminPost = true;
      let isVisible = true;

      if (isScheduled === 'true') {
        isVisible = false;
      } else {
        isScheduled = false;
        scheduleDetails = null;
      }

      const defaultVideoCover =
        'https://images.pexels.com/photos/8465948/pexels-photo-8465948.jpeg?auto=compress&cs=tinysrgb&w=600&h=250';

      // Upload to S3
      let postVideo = [];
      let postMediaContent = [];

      let imageArray = [];
      let videoArray = [];
      let mediaContentArray = [];
      let videoCount = 0;

      imgFile && imgFile.myimage && imgFile.myimage.length >= 3
        ? () => {
            return res.status(200).json({
              message: 'Can not upload more than 3 items',
            });
          }
        : '';

      if (imgFile.myimage && imgFile.myimage.length > 0) {
        for (let i = 0; i < imgFile.myimage.length; i++) {
          const photoFileName = `photo-${+new Date()}`;
          await uploadImage(imgFile.myimage[i], photoFileName);
          if (imgFile.myimage[i].mimetype.split('/')[0] === 'image') {
            const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
            imageArray.push(imageName);
            mediaContentArray.push({
              url: imageName,
              mimetype: imgFile.myimage[i].mimetype,
              cover: '',
            });
          }
          if (imgFile.myimage[i].mimetype.split('/')[0] === 'video') {
            if (imgFile.videoPoster && imgFile.videoPoster.length > 0) {
              const videoName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
              const coverFileName = `photo-${+new Date()}`;
              await uploadImage(imgFile.videoPoster[videoCount], coverFileName);
              const coverName = `https://d2wwqw32p0xkid.cloudfront.net/${coverFileName}`;
              // videoArray[videoCount] = { url: videoName };
              mediaContentArray.push({
                url: videoName,
                mimetype: imgFile.myimage[i].mimetype,
                cover: coverName,
              });
              videoCount++;
            } else {
              const videoName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
              // videoArray[videoCount] = { url: videoName };
              mediaContentArray.push({
                url: videoName,
                mimetype: imgFile.myimage[i].mimetype,
                cover: defaultVideoCover,
              });
              videoCount++;
            }
          }
        }
      }
      postImg = `{${imageArray}}`;
      postVideo = JSON.stringify(videoArray);
      postMediaContent = JSON.stringify(mediaContentArray);

      // execute the Hasura operation
      const { data, error } = await execute(HASURA_EXCLUSIVE_CREATE, {
        userId,
        postTitle,
        postBody,
        postImg,
        postVideo,
        postMediaContent,
        isExclusive,
        isVIPonly,
        isScheduled,
        scheduleDetails,
        isVisible,
        isAdminPost,
      });
      // if Hasura operation errors, then throw error
      if (error) {
        return res.status(400).json({
          message: error.message,
        });
      }

      let post = data.insert_post_one;

      if (isScheduled || isScheduled == 'true') {
        await scheduleExclusivePosts();
      }

      // success

      if (!isScheduled || isScheduled == 'false') {
        const fcm_token_list = await execute(
          HASURA_GET_FCM_TOKEN_LIST_EXCLUSIVE
        );
        let fcm_token_array = [];
        if (fcm_token_list.data.push_notification.length > 0) {
          fcm_token_list.data.push_notification.map((item) => {
            fcm_token_array.push(item.fcm_token);
          });
        }

        if (fcm_token_array.length > 0) {
          let messageToNotifyWIthTokens = {
            notification: {
              title: 'JatieVIP - New exclusive post',
              body: 'Jatie added a new exclusive post',
            },
            tokens: fcm_token_array,
            data: {
              screenName: 'singlePost',
              postId: post.id,
            },
          };
          await pushNotification(messageToNotifyWIthTokens);
        }
      }

      return res.status(200).json({
        data: post,
      });
    } catch (error) {
      return res.json({
        error: error.message,
      });
    }
  }
);

router.post(
  '/update',
  upload.fields([
    { name: 'myimage', maxCount: 3 },
    { name: 'videoPoster', maxCount: 3 },
  ]),
  async (req, res) => {
    try {
      const {
        id,
        userId,
        postTitle,
        postBody,
        isVIPonly,
        isScheduled,
        scheduleDetails,
      } = req.body;
      let { postImg, postVideo, postMediaContent } = req.body;
      const imgFile = req.files;
      const isExclusive = true;
      const defaultVideoCover =
        'https://images.pexels.com/photos/8465948/pexels-photo-8465948.jpeg?auto=compress&cs=tinysrgb&w=600&h=250';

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
      let videoArray = [];
      let mediaContentArray = [];

      if (postImg) {
        if (Array.isArray(postImg)) {
          imageArray = [...postImg];
        } else {
          imageArray = [postImg];
        }
      }

      if (postVideo) {
        if (Array.isArray(postVideo)) {
          videoArray = [...postVideo];
        } else {
          videoArray = [postVideo];
        }
      }

      if (postMediaContent.length > 0) {
        postMediaContent = JSON.parse(postMediaContent);
      }

      if (postMediaContent) {
        if (Array.isArray(postMediaContent)) {
          mediaContentArray = [...postMediaContent];
        } else {
          mediaContentArray = [postMediaContent];
        }
      }

      let videoCount = 0;

      imgFile && imgFile.myimage && imgFile.myimage.length >= 3
        ? () => {
            return res.status(200).json({
              message: 'Can not upload more than 3 items',
            });
          }
        : '';

      if (imgFile.myimage && imgFile.myimage.length > 0) {
        for (let i = 0; i < imgFile.myimage.length; i++) {
          const photoFileName = `photo-${+new Date()}`;
          await uploadImage(imgFile.myimage[i], photoFileName);
          if (imgFile.myimage[i].mimetype.split('/')[0] === 'image') {
            const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
            imageArray.push(imageName);
            mediaContentArray.push({
              url: imageName,
              mimetype: imgFile.myimage[i].mimetype,
              cover: '',
            });
          }
          if (imgFile.myimage[i].mimetype.split('/')[0] === 'video') {
            if (imgFile.videoPoster && imgFile.videoPoster.length > 0) {
              const videoName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
              const coverFileName = `photo-${+new Date()}`;
              await uploadImage(imgFile.videoPoster[videoCount], coverFileName);
              const coverName = `https://d2wwqw32p0xkid.cloudfront.net/${coverFileName}`;
              videoArray[videoCount] = { url: videoName };
              mediaContentArray.push({
                url: videoName,
                mimetype: imgFile.myimage[i].mimetype,
                cover: coverName,
              });
              videoCount++;
            } else {
              const videoName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
              videoArray[videoCount] = { url: videoName };
              mediaContentArray.push({
                url: videoName,
                mimetype: imgFile.myimage[i].mimetype,
                cover: defaultVideoCover,
              });
              videoCount++;
            }
          }
        }
      }
      postImg = `{${imageArray}}`;
      postVideo = JSON.stringify(videoArray);
      postMediaContent = JSON.stringify(mediaContentArray);

      let queryName = HASURA_EXCLUSIVE_UPDATE;

      // execute the Hasura operation
      const { data, error } = await execute(queryName, {
        id,
        userId,
        postTitle,
        postBody,
        postImg,
        postVideo,
        postMediaContent,
        isExclusive,
        isVIPonly,
        isScheduled,
        scheduleDetails,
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
  }
);

router.post('/delete', async (req, res) => {
  try {
    const { id, userId } = req.body;

    if (!isAdmin(userId)) {
      return res.status(200).json({
        message: 'This user is not authorized to perform this',
      });
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_DELETE_POST, {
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
      status: 'Exclusive Post Deleted',
      data: deletedPostData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/all_exclusive', async (req, res) => {
  try {
    const { loggedInUserId, previousDataFrom, postsFilter } = req.body;
    let { dateCursor } = req.body;
    if (!dateCursor) {
      let today = new Date();
      dateCursor = new Date(today.getTime());
    }
    let dateFrom = '2001-01-01T00:00:00.000+00:00';
    if (postsFilter === 'today') {
      let today = new Date().setHours(0, 0, 0, 0);
      dateFrom = new Date(today);
    }
    if (postsFilter === 'week') {
      let today = new Date().setHours(0, 0, 0, 0);
      dateFrom = new Date(today - 7 * 24 * 60 * 60 * 1000);
    }
    if (postsFilter === 'month') {
      let today = new Date().setHours(0, 0, 0, 0);
      dateFrom = new Date(today - 30 * 24 * 60 * 60 * 1000);
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_ALL_EXCLUSIVE_POST, {
      dateFrom,
      dateCursor,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    let all_exclusive = data.post;
    all_exclusive = parseMediaArray(all_exclusive);

    return res.status(200).json({
      data: all_exclusive,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/single_exclusive', async (req, res) => {
  try {
    const { loggedInUserId, id } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_EXCLUSIVE_POST_BY_ID, {
      id,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    let single_exclusive = data.post_by_pk;
    single_exclusive = parseMediaArray(single_exclusive);

    return res.status(200).json({
      data: single_exclusive,
    });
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

const parseMediaArray = (postArray) => {
  if (Array.isArray(postArray)) {
    for (let i = 0; i < postArray.length; i++) {
      postArray[i].postMediaContent = JSON.parse(postArray[i].postMediaContent);
    }
    return postArray;
  } else {
    postArray.postMediaContent = JSON.parse(postArray.postMediaContent);
    return postArray;
  }
};

module.exports = router;
