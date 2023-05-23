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

    // run some business logic

    // Upload to S3

    let imageArray = [];
    let videoArray = [];

    if (imgFile) {
      for (let i = 0; i < imgFile.length; i++) {
        const photoFileName = `photo-${+new Date()}`;
        await uploadImage(imgFile[i], photoFileName);
        if (imgFile[i].mimetype.split('/')[0] === 'image') {
          const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
          imageArray.push(imageName);
        }
        if (imgFile[i].mimetype.split('/')[0] === 'video') {
          const videoName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
          videoArray.push(videoName);
        }
      }
    }
    postImg = `{${imageArray}}`;
    postVideo = `{${videoArray}}`;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GIVEAWAY_CREATE, {
      userId,
      postTitle,
      postBody,
      postImg,
      postVideo,
      postVideo,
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
    let { postImg, postVideo } = req.body;
    const imgFile = req.files;
    const isGiveaway = true;
    const isGiveawayActive = true;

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

    if (imgFile) {
      for (let i = 0; i < imgFile.length; i++) {
        const photoFileName = `photo-${+new Date()}`;
        await uploadImage(imgFile[i], photoFileName);
        if (imgFile[i].mimetype.split('/')[0] === 'image') {
          const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
          imageArray.push(imageName);
        }
        if (imgFile[i].mimetype.split('/')[0] === 'video') {
          const videoName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
          videoArray.push(videoName);
        }
      }
    }
    postImg = `{${imageArray}}`;
    postVideo = `{${videoArray}}`;

    let queryName = HASURA_GIVEAWAY_UPDATE;

    // execute the Hasura operation
    const { data, error } = await execute(queryName, {
      id,
      userId,
      postTitle,
      postBody,
      postImg,
      postVideo,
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

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_ALL_GIVEAWAY_ACTIVE);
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

router.post('/all_giveaway_past', async (req, res) => {
  try {
    const { loggedInUserId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_ALL_GIVEAWAY_PAST);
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

module.exports = router;
