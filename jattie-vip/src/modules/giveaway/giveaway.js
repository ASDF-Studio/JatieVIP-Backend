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
  HASURA_JOIN_GIVEAWAY,
  HASURA_WITHDRAW_GIVEAWAY,
  HASURA_GET_GIVEAWAY_BY_ID,
  HASURA_GET_ALL_GIVEAWAY_PAST,
  HASURA_INSERT_WINNER_LIST,
  HASURA_GET_WINNER_LIST_BY_GIVEAWAY_ID,
  HASURA_GET_GIVEAWAY_DETAILS_BY_ID,
  HASURA_GET_FCM_TOKEN_LIST_GIVEAWAY,
} = require('../../core/hasura-queries');

const multer = require('multer');
const {
  endGiveaway,
  notificationForGiveawayEnd,
} = require('../../core/schedule');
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
      const {
        userId,
        postTitle,
        postBody,
        postExpires,
        startDate,
        endDate,
        isVIPonly,
        isUSAonly,
        numOfWinners,
      } = req.body;
      let { postImg } = req.body;
      const imgFile = req.files;
      const isGiveaway = true;
      const isGiveawayActive = true;
      const isAdminPost = true;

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
      const { data, error } = await execute(HASURA_GIVEAWAY_CREATE, {
        userId,
        postTitle,
        postBody,
        postImg,
        postVideo,
        postVideo,
        postMediaContent,
        isGiveaway,
        isGiveawayActive,
        postExpires,
        startDate,
        endDate,
        isVIPonly,
        isUSAonly,
        isAdminPost,
        numOfWinners,
      });
      // if Hasura operation errors, then throw error
      if (error) {
        return res.status(400).json({
          message: error.message,
        });
      }

      let post = data.insert_post_one;
      await notificationForGiveawayEnd();
      await endGiveaway();

      // success

      const fcm_token_list = await execute(HASURA_GET_FCM_TOKEN_LIST_GIVEAWAY);
      let fcm_token_array = [];
      if (fcm_token_list.data.push_notification.length > 0) {
        fcm_token_list.data.push_notification.map((item) => {
          fcm_token_array.push(item.fcm_token);
        });
      }

      if (fcm_token_array.length > 0) {
        let messageToNotifyWIthTokens = {
          notification: {
            title: 'JatieVIP - New giveaway',
            body: 'Jatie added a new giveaway!',
          },
          tokens: fcm_token_array,
          data: {
            screenName: 'singlePost',
            postId: post.id,
          },
        };

        await pushNotification(messageToNotifyWIthTokens);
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
        postExpires,
        startDate,
        endDate,
        isVIPonly,
        isUSAonly,
        numOfWinners,
      } = req.body;
      let { postImg, postVideo, postMediaContent } = req.body;
      const imgFile = req.files;
      const isGiveaway = true;
      const isGiveawayActive = true;

      // run some business logic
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

      let queryName = HASURA_GIVEAWAY_UPDATE;

      // execute the Hasura operation
      const { data, error } = await execute(queryName, {
        id,
        userId,
        postTitle,
        postBody,
        postImg,
        postVideo,
        postMediaContent,
        isGiveaway,
        isGiveawayActive,
        postExpires,
        startDate,
        endDate,
        isVIPonly,
        isUSAonly,
        numOfWinners,
      });
      // if Hasura operation errors, then throw error
      if (error) {
        return res.status(400).json({
          message: error.message,
        });
      }

      let post = [];

      post = data.update_post.returning[0];
      await endGiveaway();

      // success

      await notificationForGiveawayEnd();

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
        message: 'This user is does not have permission',
      });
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
    await notificationForGiveawayEnd();

    const deletedGiveawayData = data.delete_post.returning;

    return res.status(200).json({
      status: 'Giveaway Deleted',
      data: deletedGiveawayData,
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
    let all_giveaway = data.post;

    all_giveaway = giveawayJoiningCheck(all_giveaway, loggedInUserId);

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
    let { dateCursor } = req.body;
    if (!dateCursor) {
      let today = new Date();
      dateCursor = new Date(today.getTime());
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_ALL_GIVEAWAY_ACTIVE, {
      dateCursor,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    let all_giveaway = data.post;
    all_giveaway = giveawayJoiningCheck(all_giveaway, loggedInUserId);
    all_giveaway = parseMediaArray(all_giveaway);

    return res.status(200).json({
      data: all_giveaway,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/all_giveaway_past', async (req, res) => {
  try {
    const { loggedInUserId } = req.body;
    let { dateCursor } = req.body;
    if (!dateCursor) {
      let today = new Date();
      dateCursor = new Date(today.getTime());
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_ALL_GIVEAWAY_PAST, {
      dateCursor,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    let all_giveaway = data.post;
    all_giveaway = giveawayJoiningCheck(all_giveaway, loggedInUserId);
    all_giveaway = parseMediaArray(all_giveaway);

    return res.status(200).json({
      data: all_giveaway,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/single_giveaway', async (req, res) => {
  try {
    const { loggedInUserId, giveawayId } = req.body;

    const winnerList = await execute(HASURA_GET_WINNER_LIST_BY_GIVEAWAY_ID, {
      giveawayId,
    });

    const winnerListLength = winnerList.data.winner_list.length;

    let winnersArray = [];
    if (winnerListLength > 0) {
      winnersArray = winnerList.data.winner_list[0].winnerList;
    }

    let id = giveawayId;
    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_GIVEAWAY_BY_ID, {
      id,
      winnersArray,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    let all_giveaway = data.post_by_pk;
    const winners = data.winnerList;
    all_giveaway = singleGiveawayJoiningCheck(all_giveaway, loggedInUserId);
    all_giveaway = parseMediaArray(all_giveaway);

    return res.status(200).json({
      data: {
        all_giveaway,
        winners,
      },
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/join', async (req, res) => {
  try {
    const { giveawayId, participantId } = req.body;
    // run some business logic

    let id = giveawayId;
    const giveawayDetails = await execute(HASURA_GET_GIVEAWAY_DETAILS_BY_ID, {
      id,
    });

    const arrayLength =
      giveawayDetails.data.post_by_pk.giveaway_participants.length;
    if (arrayLength > 0) {
      const hasJoined =
        giveawayDetails.data.post_by_pk.giveaway_participants.find((item) => {
          return item.participantId === participantId;
        });
      if (hasJoined) {
        return res.status(200).json({
          status: 'User already joined',
        });
      }
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_JOIN_GIVEAWAY, {
      giveawayId,
      participantId,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const giveawayData = data.insert_giveaway_participant_one;

    return res.status(200).json({
      data: giveawayData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/withdraw', async (req, res) => {
  try {
    const { giveawayId, participantId } = req.body;
    // run some business logic

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_WITHDRAW_GIVEAWAY, {
      giveawayId,
      participantId,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const giveawayData = data.delete_giveaway_participant.returning;

    return res.status(200).json({
      status: 'Participant withdrawn from the giveaway',
      data: giveawayData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/select_random_winners', async (req, res) => {
  try {
    const { giveawayId } = req.body;

    // run some business logic

    let id = giveawayId;
    // execute the Hasura operation
    const giveawayDetails = await execute(HASURA_GET_GIVEAWAY_DETAILS_BY_ID, {
      id,
    });
    if (giveawayDetails.data.post_by_pk.winner_lists.length > 0) {
      return res.status(200).json({
        status: 'Winner selection completed already',
      });
    }
    const numOfWinners = giveawayDetails.data.post_by_pk.numOfWinners;
    let participantBucket =
      giveawayDetails.data.post_by_pk.giveaway_participants.map((item) => {
        return item.participantId;
      });

    participantBucket = shuffledArray(participantBucket);

    let winnerList = `{${participantBucket.slice(0, numOfWinners)}}`;
    // execute the Hasura operation
    const { data, error } = await execute(HASURA_INSERT_WINNER_LIST, {
      giveawayId,
      winnerList,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const winnerData = data.insert_winner_list_one;

    return res.status(200).json({
      status: 'Winner selected',
      data: winnerData,
    });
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

const giveawayJoiningCheck = (postArray, userId) => {
  const arrayLength = postArray.length;
  for (let i = 0; i < arrayLength; i++) {
    let dataOrigin = postArray[i];
    const participantArrayLength = dataOrigin.giveaway_participants.length;
    if (participantArrayLength > 0) {
      const has_Joined = dataOrigin.giveaway_participants.find((item) => {
        return item.participantId === userId;
      });
      if (has_Joined) {
        dataOrigin.has_Joined = true;
      } else {
        dataOrigin.has_Joined = false;
      }
    } else {
      dataOrigin.has_Joined = false;
    }
  }
  return postArray;
};

const singleGiveawayJoiningCheck = (postArray, userId) => {
  // const arrayLength = postArray.length;
  // for (let i = 0; i < arrayLength; i++) {
  let dataOrigin = postArray;
  const participantArrayLength = dataOrigin.giveaway_participants.length;
  if (participantArrayLength > 0) {
    const has_Joined = dataOrigin.giveaway_participants.find((item) => {
      return item.participantId === userId;
    });
    if (has_Joined) {
      dataOrigin.has_Joined = true;
    } else {
      dataOrigin.has_Joined = false;
    }
  } else {
    dataOrigin.has_Joined = false;
  }
  // }
  return postArray;
};

const shuffledArray = (primaryArray) => {
  for (let i = primaryArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const secondaryArray = primaryArray[i];
    primaryArray[i] = primaryArray[j];
    primaryArray[j] = secondaryArray;
  }
  return primaryArray;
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
