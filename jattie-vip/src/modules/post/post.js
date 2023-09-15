require("dotenv").config();
const router = require("express").Router();
const fetch = require("node-fetch");
const { uploadImage } = require("../../core/s3");

const multer = require("multer");
const config = require("../../core/config");

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });
// const uploadVideo = multer({ storage: storage });

const {
  HASURA_GET_ALL_POST_NEWSFEED,
  HASURA_DELETE_POST,
  HASURA_USER_FOLLOWING_LIST,
  HASURA_GET_BLOCK_LIST_BY_USER_ID,
  HASURA_REPORT_POST_ARCHIVE,
  HASURA_UPVOTE_POST_WITH_ACTIVITY_UPDATE,
  HASURA_DOWNVOTE_POST_WITH_ACTIVITY_UPDATE,
  HASURA_GET_ALL_POST_VIP_NEWSFEED,
  HASURA_ALL_SCHEDULED_POST,
  HASURA_GET_FCM_TOKEN_LIST,
  HASURA_SINGLE_REPORT_READ,
  HASURA_CHECK_NOTIFICATION_STATUS,
  HASURA_CHECK_COMMENT_NOTIFICATION_STATUS,
  HASURA_CREATE_COMMENT,
  HASURA_CREATE_COMMENT_NOTIFICATION,
  HASURA_UPVOTE_NOTIFICATION,
  HASURA_DOWNVOTE_NOTIFICATION,
  HASURA_NOTIFICATION_BULK_INSERT,
  HASURA_USER_FOLLOWER_NOTIFICATION_LIST,
  HASURA_CREATE_POST,
  HASURA_GET_FCM_TOKEN_FOR_SINGLE_USER,
  HASURA_USER_TYPE_BY_USER_ID,
} = require("../../core/hasura-queries");
const { json } = require("body-parser");
const { pushNotification } = require("../../core/push_notification_firebase");
const { schedulePosts } = require("../../core/schedule");
const { query } = require("express");

const HASURA_CREATE_POST_ADMIN = `
mutation (
  $userId: uuid!, 
  $postTitle: String!, 
  $postBody: String!, 
  $postImg: _text!, 
  $postVideo: jsonb!, 
  $postMediaContent: jsonb!, 
  $isAdminPost: Boolean!,
  $isVIPonly: Boolean!,
  $isScheduled: Boolean!,
  $scheduleDetails: timestamptz!,
  $isAdvertisement: Boolean!,
  $publishDate: timestamptz!,
  $expiryDate: timestamptz!,
  $goingLive: Boolean!,
  $isVisible: Boolean!,
  $isPinned: Boolean!,
  $isPublished: Boolean!,
  ) {
  insert_post_one(object: {
    userId: $userId, 
    postTitle: $postTitle, 
    postBody: $postBody, 
    postImg: $postImg, 
    postVideo: $postVideo, 
    postMediaContent: $postMediaContent, 
    isAdminPost: $isAdminPost,
    isVIPonly: $isVIPonly,
    isScheduled: $isScheduled,
    scheduleDetails: $scheduleDetails,
    isAdvertisement: $isAdvertisement,
    publishDate: $publishDate,
    expiryDate: $expiryDate,
    goingLive: $goingLive,
    isVisible: $isVisible,
    isPinned: $isPinned,
    isPublished: $isPublished,
  }) {
    id
    userId
    postTitle
    postBody
    postImg
    postVideo
    postMediaContent
    isPinned
    isAdminPost
    isVIPonly
    isScheduled
    scheduleDetails
    isVisible
    isAdvertisement
    publishDate
    expiryDate
    goingLive
  }
}
`;

const HASURA_UPDATE_POST = `
mutation (
  $id: uuid!, 
  $userId: uuid!, 
  $postTitle: String! 
  $postBody: String!, 
  $postImg: _text!, 
  $postVideo: jsonb!, 
  $postMediaContent: jsonb!,
  $isVIPonly: Boolean!,
  $isScheduled: Boolean!,
  $scheduleDetails: timestamptz!,
  $goingLive: Boolean!,
  $isAdvertisement: Boolean!,
  $publishDate: timestamptz!,
  $expiryDate: timestamptz!,
  $isVisible: Boolean!,
  $isPinned: Boolean!,
  ) {
  update_post(where: {
    id: {_eq: $id},
    userId: {_eq: $userId}
  }, 
    _set: {
    postTitle: $postTitle, 
    postBody: $postBody, 
    postImg: $postImg, 
    postVideo: $postVideo, 
    postMediaContent: $postMediaContent,
    isVIPonly: $isVIPonly,
    isScheduled: $isScheduled,
    scheduleDetails: $scheduleDetails,
    goingLive: $goingLive,
    isAdvertisement: $isAdvertisement,
    publishDate: $publishDate,
    expiryDate: $expiryDate,
    isVisible: $isVisible,
    isPinned: $isPinned,
  }) {
    returning {
      id
      userId
      postTitle
      postBody
      postImg
      postVideo
      postMediaContent
      isVIPonly
      isScheduled
      scheduleDetails
      goingLive
      isAdvertisement
      publishDate
      expiryDate
      isVisible
      isPinned
    }
  }
}
`;

const HASURA_UPDATE_POST_ADMIN = `
mutation ($id: uuid!, $userId: uuid!, $postTitle: String! $postBody: String!, $postImg: _text!) {
  update_admin_post(where: {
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

// const HASURA_DELETE_POST = `
// mutation ($id: uuid!) {
//   delete_post(
//     where: {
//     id: {_eq: $id},
//   }) {
//     returning {
//       id
//     }
//   }
// }
// `;

const HASURA_DELETE_POST_ADMIN = `
mutation ($id: uuid!) {
  delete_admin_post(
    where: {
    id: {_eq: $id},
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
    postVideo
    postMediaContent
    isExclusive
    isGiveaway
    isPinned
    isReported
    isUSAonly
    isVIPonly
    upVote
    upVoteUserId
    downVote
    downVoteUserId
    shared
    sharedUserId
    postExpires
    created_at
    updated_at
    user {
      fullName
      username
      profilePic
      isVIP
      isAdmin
      isBanned
      followers
      following
    }
    comments_aggregate {
      aggregate {
        count(columns: id)
      }
    }
  }
}
`;

const HASURA_GET_SINGLE_POST_BY_ADMIN = `
query MyQuery ($id: uuid!) {
  admin_post_by_pk(id: $id) {
    id
    userId
    postTitle
    postBody
    postImg
    isExclusive
    isGiveaway
    isPinned
    isReported
    isUSAonly
    isVIPonly
    upVote
    upVoteUserId
    downVote
    downVoteUserId
    shared
    sharedUserId
    postExpires
    created_at
    updated_at
  }
}
`;

const HASURA_GET_POST_BY_USER_ID = `
query MyQuery(
  $where: post_bool_exp
  ) {
  post (
    where: $where, 
    order_by: {created_at: desc},
    limit: 15
    ) {
      id
      userId
      postTitle
      postBody
      postImg
      postVideo
      postMediaContent
      postExpires
      isExclusive
      isGiveaway
      isPinned
      isReported
      isUSAonly
      isVIPonly
      isAdminPost
      upVote
      upVoteUserId
      downVote
      downVoteUserId
      shared
      sharedUserId
      created_at
      updated_at
    	comments_aggregate {
      	aggregate {
        	count(columns: id)
      	}
    	}
  }
}
`;

const HASURA_CREATE_PINNED_POST = `
mutation ($id: uuid!) {
  update_post(where: {id: {_eq: $id}}, _set: {isPinned: true}) {
    returning {
      id
    userId
    postTitle
    postBody
    postImg
    postExpires
    isExclusive
    isGiveaway
    isPinned
    isReported
    isUSAonly
    isVIPonly
    isAdminPost
    upVote
    upVoteUserId
    downVote
    downVoteUserId
    shared
    sharedUserId
    created_at
    updated_at
    user {
      fullName
      username
      profilePic
      followers
      following
    }
    comments_aggregate {
      aggregate {
        count(columns: id)
      }
    }
    }
  }
}
`;

const HASURA_GET_ALL_PINNED_POST = `
query MyQuery {
  post(order_by: {created_at: desc}, 
    where: {isPinned: {_eq: true}}) {
    id
    postTitle
    postImg
    postVideo
    postBody
    userId
    updated_at
    upVoteUserId
    upVote
    sharedUserId
    shared
    postExpires
    jatieScore
    isVIPonly
    isUSAonly
    isPinned
    isReported
    isGiveaway
    isExclusive
    downVoteUserId
    downVote
    created_at
    user {
      fullName
      username
      profilePic
      followers
      following
    }
    comments_aggregate {
      aggregate {
        count(columns: id)
      }
    }
  }
}
`;

const HASURA_REMOVE_PINNED_POST = `
mutation ($id: uuid!) {
  update_post(where: {id: {_eq: $id}}, _set: {isPinned: false}) {
    returning {
      id
    userId
    postTitle
    postBody
    postImg
    postExpires
    isExclusive
    isGiveaway
    isPinned
    isReported
    isUSAonly
    isVIPonly
    isAdminPost
    upVote
    upVoteUserId
    downVote
    downVoteUserId
    shared
    sharedUserId
    created_at
    updated_at
    user {
      fullName
      username
      profilePic
      followers
      following
    }
    comments_aggregate {
      aggregate {
        count(columns: id)
      }
    }
    }
  }
}
`;

const HASURA_SEARCH_ALL_POST_NEWSFEED = `
query MyQuery(
  $searchString: String!, 
  $dateCursor: timestamptz!,
  $blockList: [uuid!],
  ) {
  post(
    limit: 20,
    order_by: {created_at: desc},
    where: {_or: [
      {postBody: {_ilike: $searchString}}, 
      {postTitle: {_ilike: $searchString}}, 
      {user: {username: {_ilike: $searchString}}}, 
      {user: {fullName: {_ilike: $searchString}}},
      {user: {isBanned: {_eq: true}}},
      {comments: {commentBody: {_ilike: $searchString}}}
  ],
    _and: {
      userId: {_nin: $blockList},
    },
    created_at: {_lt: $dateCursor},
}) 
  {
    id
    userId
    postTitle
    postBody
    postImg
    postVideo
    postMediaContent
    postExpires
    isExclusive
    isGiveaway
    isPinned
    isReported
    isUSAonly
    isVIPonly
    isAdminPost
    upVote
    upVoteUserId
    downVote
    downVoteUserId
    shared
    sharedUserId
    created_at
    updated_at
    user {
      fullName
      username
      profilePic
      followers
      following
    }
    comments_aggregate {
      aggregate {
        count(columns: id)
      }
    }
  }
}
`;

const HASURA_GET_ALL_POST_ADMIN = `
query MyQuery($created_at: timestamptz) {
  admin_post(
    order_by: {created_at: desc}) {
        id
        userId
        postTitle
        postBody
        postImg
        postExpires
        isExclusive
        isGiveaway
        isPinned
        isReported
        isUSAonly
        isVIPonly
        upVote
        upVoteUserId
        downVote
        downVoteUserId
        shared
        sharedUserId
        created_at
        updated_at
  }
}`;

const HASURA_REPORT_POST = `
mutation MyMutation (
  $objectId: uuid!, 
  $reportedBy: uuid!, 
  $reportBody: String!, 
  $reportTitle: String!, 
  $reportImg: _text!) {
  insert_reported_post_one(object: {
    objectId: $objectId,
    reportedBy: $reportedBy, 
    reportBody: $reportBody, 
    reportTitle: $reportTitle,
    reportImg: $reportImg}) {
      id
      objectId
      reportedBy
      reportTitle
      reportBody
      reportImg
      created_at
      updated_at
  }
}
`;

const HASURA_REPORT_REMOVE = `
mutation MyMutation ($id: uuid!) {
  delete_reported_post(where: {id: {_eq: $id}}) {
    returning {
      id
      objectId
      reportedBy
      reportTitle
      reportBody
      reportImg
      created_at
      updated_at
    }
  }
}
`;

const HASURA_ALL_REPORT = `
query MyQuery(
  $dateCursor: timestamptz!,
  $isArchived: Boolean!,
  ) {
  reported_post(
    order_by: {created_at: desc},
    where: {
      created_at: {_lt: $dateCursor},
      isArchived: {_eq: $isArchived},
    }
    ) {
    id
    objectId
    reportedBy
    reportTitle
    reportBody
    reportImg
    isArchived
    reportedContent
    isArchived
    isReadByAdmin
    created_at
    updated_at
    post {
      id
      userId
      user {
        id
        username
        fullName
        profilePic
        isBanned
      }
      postTitle
      postBody
      postImg
      isAdminPost
      isExclusive
      isGiveaway
      isGiveawayActive
      isPinned
      isReported
      isScheduled
      isUSAonly
      isVIPonly
      isVisible
      jatieScore
      numOfWinners
      postExpires
      scheduleDetails
      startDate
      endDate
      upVote
      upVoteUserId
      downVote
      downVoteUserId
      created_at
    }
    user {
      id
      username
      fullName
      profilePic
    }
  }
  reported_user(
    order_by: {created_at: desc},
    where: {
      created_at: {_lt: $dateCursor},
      isArchived: {_eq: $isArchived},
    }
    ) {
    id
    userId
    reportedBy
    reportTitle
    reportBody
    reportImg
    isArchived
    reportedContent
    isArchived
    isReadByAdmin
    user {
      id
      username
      fullName
      profilePic
    }
    userByReportedby {
      id
      username
      fullName
      profilePic
    }
    created_at
    updated_at
  }
}
`;

const HASURA_ALL_REPORT_UNREAD = `
query MyQuery(
  $dateCursor: timestamptz!,
  $isArchived: Boolean!,
  ) {
  reported_post(
    order_by: {created_at: desc},
    where: {
      created_at: {_lt: $dateCursor},
      isArchived: {_eq: $isArchived},
      isReadByAdmin: {_eq: false}
    }
    ) {
    id
    objectId
    reportedBy
    reportTitle
    reportBody
    reportImg
    isArchived
    reportedContent
    isArchived
    isReadByAdmin
    created_at
    updated_at
    post {
      id
      userId
      user {
        id
        username
        fullName
        profilePic
        isBanned
      }
      postTitle
      postBody
      postImg
      isAdminPost
      isExclusive
      isGiveaway
      isGiveawayActive
      isPinned
      isReported
      isScheduled
      isUSAonly
      isVIPonly
      isVisible
      jatieScore
      numOfWinners
      postExpires
      scheduleDetails
      startDate
      endDate
      upVote
      upVoteUserId
      downVote
      downVoteUserId
      created_at
    }
    user {
      id
      username
      fullName
      profilePic
    }
  }
  reported_user(
    order_by: {created_at: desc},
    where: {
      created_at: {_lt: $dateCursor},
      isArchived: {_eq: $isArchived},
      isReadByAdmin: {_eq: false}
    }
    ) {
    id
    userId
    reportedBy
    reportTitle
    reportBody
    reportImg
    isArchived
    reportedContent
    isArchived
    isReadByAdmin
    user {
      id
      username
      fullName
      profilePic
    }
    userByReportedby {
      id
      username
      fullName
      profilePic
    }
    created_at
    updated_at
  }
}
`;

const HASURA_REPORT_BY_ID = `
query MyQuery ($id: uuid!) {
  reported_post(where: {id: {_eq: $id}}) {
    id
    objectId
    reportedBy
    reportTitle
    reportBody
    reportImg
    isArchived
    reportedContent
    created_at
    updated_at
    post {
      id
      postTitle
      postBody
      postImg
      isAdminPost
      isExclusive
      isGiveaway
      isGiveawayActive
      isPinned
      isReported
      isScheduled
      isUSAonly
      isVIPonly
      isVisible
      jatieScore
      numOfWinners
      postExpires
      scheduleDetails
      startDate
      endDate
      upVote
      upVoteUserId
      downVote
      downVoteUserId
      created_at
    }
  }
}
`;

const HASURA_UPVOTE_DOWNVOTE_POST = `
mutation MyMutation  (
  $id: uuid!, 
  $upVote: Int!, 
  $upVoteUserId: _text!, 
  $downVote: Int!, 
  $downVoteUserId: _text!)  {
  update_post(
    where: {id: {_eq: $id}}, 
    _set: {
      downVoteUserId: $downVoteUserId, 
      upVoteUserId: $upVoteUserId, 
      upVote: $upVote, 
      downVote: $downVote
    }) {
    returning {
      upVote
      upVoteUserId
      downVote
      downVoteUserId
    }
  }
}
`;

const HASURA_UPVOTE_DOWNVOTE_POST_ADMIN = `
mutation MyMutation  (
  $id: uuid!, 
  $upVote: Int!, 
  $upVoteUserId: _text!, 
  $downVote: Int!, 
  $downVoteUserId: _text!)  {
  update_admin_post(
    where: {id: {_eq: $id}}, 
    _set: {
      downVoteUserId: $downVoteUserId, 
      upVoteUserId: $upVoteUserId, 
      upVote: $upVote, 
      downVote: $downVote
    }) {
    returning {
      upVote
      upVoteUserId
      downVote
      downVoteUserId
    }
  }
}
`;

const HASURA_GET_SINGLE_COMMENT = `
query MyQuery (
  $id: uuid!,
) {
  comment(where: {id: {_eq: $id}}) {
    updated_at
    postId
    isVisible
    isOffensive
    parentCommentId
    id
    created_at
    commentBody
    userId
  }
}
`;

const HASURA_UPDATE_COMMENT = `
mutation MyMutation (
  $id: uuid!, 
  $commentBody: String!,) {
  update_comment(
    where: {id: {_eq: $id}}, 
    _set: {commentBody: $commentBody}) {
    returning {
      id
      postId
      commentBody
      created_at
      isOffensive
      isVisible
      parentCommentId
      updated_at
      upVote
      upVoteUserId
      downVote
      downVoteUserId
      userId
      user {
        username
        fullName
        profilePic
        id
      }
    }
  }
}
`;

const HASURA_DELETE_COMMENT = `
mutation MyMutation  ($id: uuid!) {
  delete_comment(where: {id: {_eq: $id}}) {
    returning {
      id
    }
  }
}
`;

const HASURA_UPDATE_COMMENT_VISIBILITY = `
mutation MyMutation (
  $id: uuid!, 
  $isVisible: Boolean!,
  $isOffensive: Boolean!,
  ) {
  update_comment(
    where: {id: {_eq: $id}}, 
    _set: {
      isVisible: $isVisible,
      isOffensive: $isOffensive
    }) {
    returning {
      id
      postId
      userId
      isVisible
      isOffensive
      created_at
      updated_at
    }
  }
}
`;

const HASURA_COMMENTS_BY_POST_ID = `
query MyQuery ($postId: uuid!) {
  comment(
    where: {postId: {_eq: $postId}}, 
    order_by: {created_at: asc}) {
    id
    postId
    commentBody
    created_at
    isOffensive
    isVisible
    isAdminComment
    parentCommentId
    updated_at
    upVote
    upVoteUserId
    downVote
    downVoteUserId
    userId
    user {
      id
      username
      fullName
      profilePic
      followers
      following
    }
  }
}

`;

const HASURA_COMMENT_BY_ID = `
query MyQuery ($id: uuid!) {
  comment_by_pk(id: $id) {
    id
    postId
    userId
    parentCommentId
    commentBody
    upVote
    upVoteUserId
    downVote
    downVoteUserId
    isOffensive
    isVisible
    created_at
    updated_at
  }
}
`;

const HASURA_UPVOTE_DOWNVOTE_COMMENT = `
mutation MyMutation  (
  $id: uuid!, 
  $upVote: Int!, 
  $upVoteUserId: _text!, 
  $downVote: Int!, 
  $downVoteUserId: _text!)  {
  update_comment(
    where: {id: {_eq: $id}}, 
    _set: {
      downVoteUserId: $downVoteUserId, 
      upVoteUserId: $upVoteUserId, 
      upVote: $upVote, 
      downVote: $downVote
    }) {
    returning {
      upVote
      upVoteUserId
      downVote
      downVoteUserId
    }
  }
}
`;

// const HASURA_BLOCKLIST_BY_USER_ID = `
// query MyQuery($id: uuid!) {
//   block_list(where: {blockedByUser: {_eq: $id}}) {
//     blockedUser
//   }
// }
// `;

const execute = async (query, variables) => {
  const fetchResponse = await fetch("http://localhost:8080/v1/graphql", {
    method: "POST",
    body: JSON.stringify({
      query: query,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  // console.log('DEBUG: ', data);
  return data;
};

// Login

router.post(
  "/create",
  upload.fields([
    { name: "myimage", maxCount: 3 },
    { name: "videoPoster", maxCount: 3 },
  ]),
  async (req, res) => {
    try {
      const { userId, postTitle, postBody } = req.body;
      let { postImg, isVIPonly } = req.body;
      const imgFile = req.files;
      if (!isVIPonly) {
        isVIPonly = false;
      }

      // Upload to S3
      let postVideo = [];
      let postMediaContent = [];

      let imageArray = [];
      let videoArray = [];
      let mediaContentArray = [];

      imgFile && imgFile.myimage && imgFile.myimage.length >= 3
        ? () => {
            return res.status(200).json({
              message: "Can not upload more than 3 items",
            });
          }
        : "";

      if (imgFile && imgFile.myimage) {
        for (let i = 0; i < imgFile.myimage.length; i++) {
          if (imgFile.myimage[i].mimetype.split("/")[0] === "video") {
            return res.status(200).json({
              message: "Users are not allowed to upload videos",
            });
          }

          const photoFileName = `photo-${+new Date()}`;
          await uploadImage(imgFile.myimage[i], photoFileName);
          if (imgFile.myimage[i].mimetype.split("/")[0] === "image") {
            const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
            imageArray.push(imageName);
            mediaContentArray.push({
              url: imageName,
              mimetype: imgFile.myimage[i].mimetype,
              cover: "",
            });
          }
          // if (imgFile.myimage[i].mimetype.split('/')[0] === 'video') {
          //   const videoName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
          //   videoArray.push(videoName);
          // }
        }
      }
      postImg = `{${imageArray}}`;
      postVideo = JSON.stringify(videoArray);
      postMediaContent = JSON.stringify(mediaContentArray);

      let id = userId;
      const followerListData = await execute(
        HASURA_USER_FOLLOWER_NOTIFICATION_LIST,
        {
          id,
        }
      ).catch((error) => {
        return res.status(400).json({
          message: error.message,
        });
      });

      // execute the Hasura operation
      const { data, error } = await execute(HASURA_CREATE_POST, {
        userId,
        postTitle,
        postBody,
        postImg,
        postVideo,
        postMediaContent,
        isVIPonly,
      });
      // if Hasura operation errors, then throw error
      if (error) {
        return res.status(400).json({
          message: error.message,
        });
      }

      let post = data.insert_post_one;

      const fcm_token_array = [];

      const object = [];
      followerListData.data.following_list.map((item) => {
        const eachUser = {
          userToNotify: item.followerUserId,
          userWhoFiredEvent: userId,
          objectId: post.id,
          type: "post",
          text: "added new",
          seenByUser: false,
        };
        object.push(eachUser);
      });

      const FCMtokenExist = item.user.push_notifications.length;
      if (FCMtokenExist) {
        item.user.push_notifications.map((userDetails) => {
          fcm_token_array.push(userDetails.fcm_token);
        });
      }

      await execute(HASURA_NOTIFICATION_BULK_INSERT, {
        object,
      }).catch((error) => {
        return res.status(400).json({
          message: error.message,
        });
      });

      if (fcm_token_array.length > 0) {
        let messageToNotifyWIthTokens = {
          notification: {
            title: "JatieVIP - New post",
            body: "Jatie added a new post!",
          },
          tokens: fcm_token_array,
          data: {
            screenName: "singlePost",
            postId: post.id,
          },
        };

        await pushNotification(messageToNotifyWIthTokens);
      }

      // success

      return res.status(200).json({
        id: Array.isArray(post) ? post[0].id : post.id,
        postTitle: post.postTitle,
        postBody: post.postBody,
        postImg: post.postImg,
        postVideo: post.postVideo,
        postMediaContent: post.postMediaContent,
        isVIPonly: post.isVIPonly,
      });
    } catch (error) {
      return res.json({
        error: error.message,
      });
    }
  }
);

router.post(
  "/create_post_admin",
  upload.fields([
    { name: "myimage", maxCount: 3 },
    { name: "videoPoster", maxCount: 3 },
  ]),
  async (req, res) => {
    try {
      const { userId, postTitle, postBody, isPinned } = req.body;
      let {
        postImg,
        isVIPonly,
        isScheduled,
        scheduleDetails,
        goingLive,
        isAdvertisement,
        publishDate,
        expiryDate,
      } = req.body;
      const imgFile = req.files;
      const defaultVideoCover =
        "https://images.pexels.com/photos/8465948/pexels-photo-8465948.jpeg?auto=compress&cs=tinysrgb&w=600&h=250";

      const isAdminPost = true;
      let isVisible = true;
      let isPublished = true;
      // isScheduled ? (isVisible = false) : '';
      if (isScheduled || isScheduled == "true") {
        isVisible = false;
        isPublished = false;
      }
      if (!isScheduled) {
        isScheduled = false;
        scheduleDetails = null;
      }

      if (!isVIPonly) {
        isVIPonly = false;
      }
      if (!isAdvertisement) {
        isAdvertisement = false;
        publishDate = null;
        expiryDate = null;
      }
      if (!goingLive) {
        goingLive = false;
      }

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
              message: "Can not upload more than 3 items",
            });
          }
        : "";
      if (imgFile.myimage && imgFile.myimage.length > 0) {
        for (let i = 0; i < imgFile.myimage.length; i++) {
          const photoFileName = `photo-${+new Date()}`;
          await uploadImage(imgFile.myimage[i], photoFileName);
          if (imgFile.myimage[i].mimetype.split("/")[0] === "image") {
            const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
            imageArray.push(imageName);
            mediaContentArray.push({
              url: imageName,
              mimetype: imgFile.myimage[i].mimetype,
              cover: "",
            });
          }
          if (imgFile.myimage[i].mimetype.split("/")[0] === "video") {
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
      if (imgFile.videoPoster && imgFile.videoPoster.length > 0) {
        for (let i = 0; i < imgFile.videoPoster.length; i++) {
          const photoFileName = `photo-${+new Date()}`;
          await uploadImage(imgFile.videoPoster[i], photoFileName);
          const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
          videoArray[i].cover = imageName;
        }
      }

      postImg = `{${imageArray}}`;
      // postVideo = `{${videoArray}}`;
      postVideo = JSON.stringify(videoArray);
      postMediaContent = JSON.stringify(mediaContentArray);

      let id = userId;
      const followerListData = await execute(
        HASURA_USER_FOLLOWER_NOTIFICATION_LIST,
        {
          id,
        }
      ).catch((error) => {
        return res.status(400).json({
          message: error.message,
        });
      });

      // execute the Hasura operation
      const { data, error } = await execute(HASURA_CREATE_POST_ADMIN, {
        userId,
        postTitle,
        postBody,
        postImg,
        postVideo,
        postMediaContent,
        isAdminPost,
        isVIPonly,
        isScheduled,
        scheduleDetails,
        goingLive,
        isAdvertisement,
        publishDate,
        expiryDate,
        isVisible,
        isPinned,
        isPublished,
      });
      // if Hasura operation errors, then throw error
      if (error) {
        return res.status(400).json({
          message: error.message,
        });
      }

      let post = data.insert_post_one;

      // success

      const fcm_token_list = await execute(HASURA_GET_FCM_TOKEN_LIST);
      let fcm_token_array = [];
      if (fcm_token_list.data.push_notification.length > 0) {
        fcm_token_list.data.push_notification.map((item) => {
          fcm_token_array.push(item.fcm_token);
        });
      }

      if (
        goingLive === false ||
        (goingLive === "false" && isScheduled === false)
      ) {
        let messageToNotifyWIthTokens = {
          notification: {
            title: "JatieVIP - New post",
            body: "Jatie added a new post!",
          },
          tokens: fcm_token_array,
          data: {
            screenName: "singlePost",
            postId: post.id,
          },
        };

        await pushNotification(messageToNotifyWIthTokens);
      }

      if (goingLive === true || goingLive === "true") {
        let messageToNotifyWIthTokens = {
          notification: {
            title: "JatieVIP",
            body: "Jatie going live!",
          },
          tokens: fcm_token_array,
          data: {
            screenName: "singlePost",
            postId: post.id,
          },
        };

        await pushNotification(messageToNotifyWIthTokens);
      }

      if (isScheduled || isScheduled == "true") {
        await schedulePosts();
      }

      if (!isScheduled || isScheduled == "false") {
        const object = [];
        followerListData.data.following_list.map((item) => {
          const eachUser = {
            userToNotify: item.followerUserId,
            userWhoFiredEvent: userId,
            objectId: post.id,
            type: "post",
            text: "added new",
            seenByUser: false,
          };
          object.push(eachUser);
        });

        const result = await execute(HASURA_NOTIFICATION_BULK_INSERT, {
          object,
        }).catch((error) => {
          return res.status(400).json({
            message: error.message,
          });
        });
      }

      return res.status(200).json({
        id: Array.isArray(post) ? post[0].id : post.id,
        postTitle: post.postTitle,
        postBody: post.postBody,
        postImg: post.postImg,
        postVideo: post.postVideo,
        postMediaContent: post.postMediaContent,
        isAdminPost: post.isAdminPost,
        isVIPonly: post.isVIPonly,
        isScheduled: post.isScheduled,
        scheduleDetails: post.scheduleDetails,
        isAdvertisement: post.isAdvertisement,
        goingLive: post.goingLive,
        publishDate: post.publishDate,
        expiryDate: post.expiryDate,
      });
    } catch (error) {
      return res.json({
        error: error.message,
      });
    }
  }
);

router.post(
  "/update",
  upload.fields([
    { name: "myimage", maxCount: 3 },
    { name: "videoPoster", maxCount: 3 },
  ]),
  async (req, res) => {
    try {
      const { id, userId, postTitle, postBody, isVIPonly, isPinned } = req.body;
      let {
        postImg,
        postVideo,
        postMediaContent,
        isScheduled,
        scheduleDetails,
        goingLive,
        isAdvertisement,
        publishDate,
        expiryDate,
      } = req.body;
      const imgFile = req.files;
      const defaultVideoCover =
        "https://images.pexels.com/photos/8465948/pexels-photo-8465948.jpeg?auto=compress&cs=tinysrgb&w=600&h=250";

      // run some business logic
      let isVisible = true;
      // isScheduled ? (isVisible = false) : '';
      if (isScheduled || isScheduled == "true") {
        isVisible = false;
      }
      if (!isScheduled) {
        isScheduled = false;
        scheduleDetails = null;
      }

      if (!isVIPonly) {
        isVIPonly = false;
      }
      if (!isAdvertisement) {
        isAdvertisement = false;
        publishDate = null;
        expiryDate = null;
      }
      if (!goingLive) {
        goingLive = false;
      }

      let postTable = HASURA_GET_POST_BY_ID;

      // Get post data from admin / user post tables
      const postData = await execute(postTable, {
        id,
      });

      if (postData.data.post_by_pk === null) {
        return res.status(200).json({
          message: "The post does not exist",
        });
      }

      if (postData.data.post_by_pk.userId != userId) {
        return res.status(200).json({
          message: "This user is not the owner of the post",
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

      // postMediaContent = [];

      // postMediaContent = JSON.stringify(postMediaContent);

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
              message: "Can not upload more than 3 items",
            });
          }
        : "";

      if (imgFile.myimage && imgFile.myimage.length > 0) {
        for (let i = 0; i < imgFile.myimage.length; i++) {
          if (
            !isAdmin(userId) &&
            imgFile.myimage[i].mimetype.split("/")[0] === "video"
          ) {
            return res.status(200).json({
              message: "Users are not allowed to upload videos",
            });
          }

          const photoFileName = `photo-${+new Date()}`;
          await uploadImage(imgFile.myimage[i], photoFileName);
          if (imgFile.myimage[i].mimetype.split("/")[0] === "image") {
            const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
            imageArray.push(imageName);
            mediaContentArray.push({
              url: imageName,
              mimetype: imgFile.myimage[i].mimetype,
              cover: "",
            });
          }
          if (imgFile.myimage[i].mimetype.split("/")[0] === "video") {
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

      let queryName = HASURA_UPDATE_POST;

      // execute the Hasura operation
      const { data, error } = await execute(queryName, {
        id,
        userId,
        postTitle,
        postBody,
        postImg,
        postVideo,
        postMediaContent,
        isVIPonly,
        isScheduled,
        scheduleDetails,
        goingLive,
        isAdvertisement,
        publishDate,
        expiryDate,
        isVisible,
        isPinned,
      });
      // if Hasura operation errors, then throw error
      if (error) {
        return res.status(400).json({
          message: error.message,
        });
      }

      const post = data.update_post.returning[0];

      if (isScheduled || isScheduled == "true") {
        await schedulePosts();
      }

      return res.status(200).json({
        id: post.id,
        userId: post.userId,
        postTitle: post.postTitle,
        postBody: post.postBody,
        postImg: post.postImg,
        postVideo: post.postVideo,
        postMediaContent: post.postMediaContent,
        isVIPonly: post.isVIPonly,
        isScheduled: post.isScheduled,
        scheduleDetails: post.scheduleDetails,
        goingLive: post.goingLive,
        isAdvertisement: post.isAdvertisement,
        publishDate: post.publishDate,
        expiryDate: post.expiryDate,
        isVisible: post.isVisible,
        isPinned: post.isPinned,
      });
    } catch (error) {
      return res.json({
        error: error.message,
      });
    }
  }
);

router.post("/delete", async (req, res) => {
  try {
    const { id, postUserID, userId, userType } = req.body;

    let postTable = HASURA_GET_POST_BY_ID;

    // Get post data from admin / user post tables
    const postData = await execute(postTable, {
      id,
    });

    if (postData.data.post_by_pk === null) {
      return res.status(200).json({
        message: "The post does not exist",
      });
    }

    if (!isAdmin(userId)) {
      if (postData.data.post_by_pk.userId != userId) {
        return res.status(200).json({
          message: "This user is not the owner of the post",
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
      status: "Post Deleted",
      data: deletedPostData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/single_post", async (req, res) => {
  try {
    let { id, loggedInUserId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_POST_BY_ID, {
      id,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    if (data.post_by_pk === null) {
      return res.status(200).json({
        status: "The post doesn't exist",
      });
    }

    id = loggedInUserId;
    const followingUserData = await execute(HASURA_USER_FOLLOWING_LIST, {
      id,
    });
    // console.log(followingUserData.data.following_list);
    let followingList = [];
    if (followingUserData.data.following_list.length != 0) {
      followingList = followingUserData.data.following_list.map((item) => {
        return item.followingUserId;
      });
    }

    // success
    let post = upvoteDownvoteCheckSinglePost(data.post_by_pk, loggedInUserId);
    post = followersCheckSinglePost(post, loggedInUserId, followingList);
    post = parseMediaArray(post);

    return res.status(200).json({
      data: post,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/single_post_admin", async (req, res) => {
  try {
    const { id } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_POST_BY_ID, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    let post = data.post_by_pk;
    post = parseMediaArray(post);

    return res.status(200).json({
      data: post,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/post_by_user_id", async (req, res) => {
  try {
    const { loggedInUserId, userId } = req.body;
    let { dateCursor } = req.body;
    if (!dateCursor) {
      let today = new Date();
      dateCursor = new Date(today.getTime());
    }

    const query = `
    query MyQuery($loggedInUserId: uuid!) {
      users_by_pk(id: $loggedInUserId) {
        id
        username
        fullName
        isAdmin
        isVIP
      }
    }  
    `;

    const userDetails = await execute(query, {
      loggedInUserId,
    });

    const isVIPonly = userDetails.data.users_by_pk.isVIP;
    const isUserProfile = loggedInUserId === userId;

    const variables = {
      where: {
        userId: { _eq: userId },
        created_at: { _lt: dateCursor },
        isGiveaway: { _eq: false },
        isExclusive: { _eq: false },
        isVisible: { _eq: true },
        ...(!isVIPonly && !isUserProfile && { isVIPonly: { _eq: false } }),
      },
    };

    // execute the Hasura operation
    const { data, error } = await execute(
      HASURA_GET_POST_BY_USER_ID,
      variables
    );
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    let posts = data.post;
    posts = upvoteDownvoteCheck(posts, loggedInUserId);
    posts = parseMediaArray(posts);

    return res.status(200).json({
      data: posts,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/create_pinned_post", async (req, res) => {
  try {
    const { postId } = req.body;

    // run some business logic

    const pinnedPosts = await execute(HASURA_GET_ALL_PINNED_POST).catch(
      (error) => {
        return error.message;
      }
    );

    const alreadyPinned = pinnedPosts.data.post.find((item) => {
      return item.id === postId;
    });

    if (alreadyPinned) {
      return res.status(200).json({
        message: "This post is already pinned",
      });
    }

    let id = postId;
    // execute the Hasura operation
    const { data, error } = await execute(HASURA_CREATE_PINNED_POST, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    // console.log(data.update_post);
    const pinnedPost = data.update_post.returning[0];

    return res.status(200).json({
      message: "This post is pinned now",
      id: pinnedPost.id,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/all_pinned_post", async (req, res) => {
  try {
    const { loggedInUserId } = req.body;

    // run some business logic

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_ALL_PINNED_POST);

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    let pinnedPost = data.post;
    // const dataFrom = `pinnedPost`;
    pinnedPost = upvoteDownvoteCheck(pinnedPost, loggedInUserId);
    pinnedPost = followersCheck(pinnedPost, loggedInUserId);

    return res.status(200).json({
      data: pinnedPost,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/all_scheduled_post", async (req, res) => {
  try {
    // execute the Hasura operation
    const { data, error } = await execute(HASURA_ALL_SCHEDULED_POST);

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    let scheduledPost = data.post;
    scheduledPost = parseMediaArray(scheduledPost);

    return res.status(200).json({
      data: scheduledPost,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/remove_pinned_post", async (req, res) => {
  try {
    const { postId } = req.body;

    const pinnedPosts = await execute(HASURA_GET_ALL_PINNED_POST).catch(
      (error) => {
        return error.message;
      }
    );

    const alreadyPinned = pinnedPosts.data.post.find((item) => {
      return item.id === postId;
    });

    if (!alreadyPinned) {
      return res.status(200).json({
        message: "This post is not pinned",
      });
    }

    let id = postId;
    // execute the Hasura operation
    const { data, error } = await execute(HASURA_REMOVE_PINNED_POST, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const removedPinnedPost = data.update_post.returning[0];

    return res.status(200).json({
      status: "Pinned post removed",
      id: removedPinnedPost.id,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/all_post", async (req, res) => {
  try {
    const { loggedInUserId, followingOnly, isVIPonly, postsFilter } = req.body;
    let { dateCursor } = req.body;
    let currentDate = new Date();
    let created_at = new Date(currentDate.getTime() - 7 * 24 * 60 * 60 * 1000);
    if (!dateCursor) {
      let today = new Date();
      dateCursor = new Date(today.getTime());
    }
    let dateFrom = "2001-01-01T00:00:00.000+00:00";
    if (postsFilter === "today") {
      let today = new Date().setHours(0, 0, 0, 0);
      dateFrom = new Date(today);
    }
    if (postsFilter === "week") {
      let today = new Date().setHours(0, 0, 0, 0);
      dateFrom = new Date(today - 7 * 24 * 60 * 60 * 1000);
    }
    if (postsFilter === "month") {
      let today = new Date().setHours(0, 0, 0, 0);
      dateFrom = new Date(today - 30 * 24 * 60 * 60 * 1000);
    }

    // run some business logic

    let id = loggedInUserId;
    const blockListData = await execute(HASURA_GET_BLOCK_LIST_BY_USER_ID, {
      id,
    });
    let blockList = [];

    const blockListLength = blockListData.data.block_list.length;
    if (blockListLength > 0) {
      blockListData.data.block_list.map((item) => {
        blockList.push(item.blockedUser);
      });
    }
    const followingUserData = await execute(HASURA_USER_FOLLOWING_LIST, {
      id,
    });

    // const followingUserData = await execute(HASURA_USER_FOLLOWERS, {
    //   id,
    // });
    let followingList = [];
    // if (followingUserData.data.users[0].following.length != 0) {
    //   followingList = followingUserData.data.users[0].following;
    // }
    if (followingUserData.data.following_list.length != 0) {
      followingList = followingUserData.data.following_list.map((item) => {
        return item.followingUserId;
      });
    }

    const userId = config.ADMIN_ID;
    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_ALL_POST_NEWSFEED, {
      userId,
      created_at,
      blockList,
      followingList,
      dateFrom,
      isVIPonly,
      dateCursor,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success

    // const dataFrom = `pinnedPost`;
    const pinned_post = upvoteDownvoteCheck(data.pinnedPost, loggedInUserId);
    // pinned_post = followersCheck(pinned_post, loggedInUserId, dataFrom);
    const admin_post = upvoteDownvoteCheck(data.post, loggedInUserId);
    const followingUsersPost = upvoteDownvoteCheck(
      data.followingUsersPost,
      loggedInUserId
    );
    const regular_post = upvoteDownvoteCheck(data.allPost, loggedInUserId);
    // let allPosts = admin_post.concat(regular_post);
    let allPosts = [];
    if (followingOnly) {
      allPosts = pinned_post.concat(admin_post, followingUsersPost);
    } else {
      allPosts = pinned_post.concat(admin_post, regular_post);
    }

    allPosts = followersCheck(allPosts, loggedInUserId, followingList);
    allPosts = parseImageArray(allPosts);
    allPosts = parseMediaArray(allPosts);

    // allPosts = pinned_post.concat(allPosts);

    return res.status(200).json({
      data: allPosts,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/search_all_post", async (req, res) => {
  try {
    const { searchWord, loggedInUserId } = req.body;
    let { dateCursor } = req.body;
    if (!dateCursor) {
      let today = new Date();
      dateCursor = new Date(today.getTime());
    }

    let id = loggedInUserId;
    const blockListData = await execute(HASURA_GET_BLOCK_LIST_BY_USER_ID, {
      id,
    });
    let blockList = [];

    const blockListLength = blockListData.data.block_list.length;
    if (blockListLength > 0) {
      blockListData.data.block_list.map((item) => {
        blockList.push(item.blockedUser);
      });
    }

    // run some business logic
    const searchString = `%${searchWord}%`;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_SEARCH_ALL_POST_NEWSFEED, {
      searchString,
      dateCursor,
      blockList,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // id = loggedInUserId;
    const followingUserData = await execute(HASURA_USER_FOLLOWING_LIST, {
      id,
    });
    let followingList = [];

    if (followingUserData.data.following_list.length != 0) {
      followingList = followingUserData.data.following_list.map((item) => {
        return item.followingUserId;
      });
    }

    // success

    let searchResult = upvoteDownvoteCheck(data.post, loggedInUserId);

    searchResult = followersCheck(searchResult, loggedInUserId, followingList);
    searchResult = parseMediaArray(searchResult);

    return res.status(200).json({
      data: searchResult,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/all_post_admin", async (req, res) => {
  try {
    const { loggedInUserId } = req.body;
    let { dateCursor, isVIPonly } = req.body;
    if (!isVIPonly) {
      isVIPonly = false;
    }
    if (!dateCursor) {
      let today = new Date();
      dateCursor = new Date(today.getTime());
    }
    const userId = config.ADMIN_ID;
    // run some business logic

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_POST_BY_USER_ID, {
      userId,
      dateCursor,
      isVIPonly,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    let allPost = data.post;
    allPost = upvoteDownvoteCheck(allPost, loggedInUserId);
    allPost = parseMediaArray(allPost);

    return res.status(200).json({
      data: allPost,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/report", upload.array("reportImg", 3), async (req, res) => {
  try {
    const { objectId, reportedBy, reportTitle, reportBody } = req.body;
    let reportImg = `{''}`;
    const imgFile = req.files;

    // Upload to S3

    let imageArray = [];
    if (imgFile) {
      for (let i = 0; i < imgFile.length; i++) {
        const photoFileName = `report_photo-${+new Date()}`;
        await uploadImage(imgFile[i], photoFileName);
        const imageName = `https://d2wwqw32p0xkid.cloudfront.net/${photoFileName}`;
        imageArray.push(imageName);
      }
    }
    reportImg = `{${imageArray}}`;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_REPORT_POST, {
      objectId,
      reportedBy,
      reportTitle,
      reportBody,
      reportImg,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const reportedPost = data.insert_reported_post_one;

    return res.status(200).json({
      status: "Reported",
      data: reportedPost,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/report_archive", async (req, res) => {
  try {
    const { id } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_REPORT_POST_ARCHIVE, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const archiveReport = data.update_reported_post_by_pk;

    return res.status(200).json({
      status: "Report archived",
      data: archiveReport,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/report_remove", async (req, res) => {
  try {
    const { id } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_REPORT_REMOVE, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const removedReport = data.delete_reported_post.returning;

    return res.status(200).json({
      status: "Report removed",
      data: removedReport,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/all_report", async (req, res) => {
  try {
    const { isArchived, viewStatus } = req.body;
    let { dateCursor } = req.body;
    let hasuraQuery = HASURA_ALL_REPORT;
    if (viewStatus === "unread") {
      hasuraQuery = HASURA_ALL_REPORT_UNREAD;
    }

    if (!dateCursor) {
      let today = new Date();
      dateCursor = new Date(today.getTime());
    }
    // execute the Hasura operation
    const { data, error } = await execute(hasuraQuery, {
      isArchived,
      dateCursor,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const allReports = data;

    return res.status(200).json({
      data: allReports,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/single_report_read", async (req, res) => {
  try {
    const { reportId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_SINGLE_REPORT_READ, {
      reportId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const reportData = data.update_reported_post_by_pk;

    return res.status(200).json({
      data: reportData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/report_by_id", async (req, res) => {
  try {
    const { id } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_REPORT_BY_ID, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const reportDetails = data.reported_post;

    return res.status(200).json({
      data: reportDetails,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/upvote", async (req, res) => {
  try {
    const { id, likeUserID } = req.body;

    let postTable = HASURA_GET_POST_BY_ID;
    let upvoteQuery = HASURA_UPVOTE_POST_WITH_ACTIVITY_UPDATE;

    // Get post data from admin / user post tables
    const postData = await execute(postTable, {
      id,
    });

    if (postData.data.post_by_pk === null) {
      return res.status(200).json({
        message: "The post does not exist",
      });
    }

    let dataQueryString = postData.data.post_by_pk;
    const postOwnerId = postData.data.post_by_pk.userId;
    let upVoteUserIdArray = [];
    let upVote = 0;
    let arrayLength = dataQueryString.upVoteUserId.length;

    if (arrayLength && arrayLength > 0) {
      upVoteUserIdArray = dataQueryString.upVoteUserId;
      upVote = dataQueryString.upVote;
      const alreadyLiked = upVoteUserIdArray.find((item) => {
        return item === likeUserID;
      });

      if (alreadyLiked) {
        upVote = upVote - 1;
        upVoteUserIdArray = upVoteUserIdArray.filter((userId) => {
          return userId != likeUserID;
        });
      } else {
        upVote = upVote + 1;
        upVoteUserIdArray.push(likeUserID);
      }
    } else {
      upVote = upVote + 1;
      upVoteUserIdArray.push(likeUserID);
    }

    let downVoteUserIdArray = [];
    let downVote = 0;
    if (dataQueryString.downVoteUserId != null) {
      downVoteUserIdArray = dataQueryString.downVoteUserId;
      downVote = dataQueryString.downVote;
      const alreadyUnliked = downVoteUserIdArray.find((item) => {
        return item === likeUserID;
      });

      if (alreadyUnliked) {
        downVoteUserIdArray = downVoteUserIdArray.filter((userId) => {
          return userId != likeUserID;
        });
        downVote = downVote - 1;
      }
    }

    const upVoteUserId = `{${upVoteUserIdArray}}`;
    const downVoteUserId = `{${downVoteUserIdArray}}`;

    const postReactionNotificationStatus = await execute(
      HASURA_CHECK_COMMENT_NOTIFICATION_STATUS,
      {
        postOwnerId,
      }
    );

    const checkStatus =
      postReactionNotificationStatus.data.users_by_pk
        .notify_for_someone_react_on_my_post;

    // execute the Hasura operation
    const { data, error } = await execute(upvoteQuery, {
      id,
      upVote,
      upVoteUserId,
      downVote,
      downVoteUserId,
      likeUserID,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    await execute(HASURA_UPVOTE_NOTIFICATION, {
      id,
      likeUserID,
      postOwnerId,
    }).catch((error) => {
      return res.status(400).json({
        message: error.message,
      });
    });
    if (checkStatus === true) {
      const userId = likeUserID;
      const fcm_token_list = await execute(
        HASURA_GET_FCM_TOKEN_FOR_SINGLE_USER,
        {
          postOwnerId,
          userId,
        }
      );
      const username = fcm_token_list.data.users_by_pk.username;
      let fcm_token_array = [];
      if (fcm_token_list.data.push_notification.length > 0) {
        fcm_token_list.data.push_notification.map((item) => {
          fcm_token_array.push(item.fcm_token);
        });
      }

      let messageToNotifyWIthTokens = {
        notification: {
          title: "JatieVIP -  new upvote",
          body: `${username} upvoted your post`,
        },
        tokens: fcm_token_array,
        data: {
          screenName: "singlePost",
          postId: id,
        },
      };

      await pushNotification(messageToNotifyWIthTokens);
    }

    // success

    const postAfterUpvoted = data.update_post.returning;

    return res.status(200).json({
      status: "Post upvoted",
      data: postAfterUpvoted,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/downvote", async (req, res) => {
  try {
    const { id, unlikeUserID } = req.body;

    let postTable = HASURA_GET_POST_BY_ID;
    let downvoteQuery = HASURA_DOWNVOTE_POST_WITH_ACTIVITY_UPDATE;

    // Get post data from admin / user post tables
    const postData = await execute(postTable, {
      id,
    });

    if (postData.data.post_by_pk === null) {
      return res.status(200).json({
        message: "The post does not exist",
      });
    }

    const postOwnerId = postData.data.post_by_pk.userId;

    let dataQueryString = postData.data.post_by_pk;

    let downVoteUserIdArray = [];
    let downVote = 0;
    let arrayLength = dataQueryString.downVoteUserId.length;

    if (arrayLength && arrayLength > 0) {
      downVoteUserIdArray = dataQueryString.downVoteUserId;
      downVote = dataQueryString.downVote;
      const alreadyUnliked = downVoteUserIdArray.find((item) => {
        return item === unlikeUserID;
      });

      if (alreadyUnliked) {
        downVote = downVote - 1;
        downVoteUserIdArray = downVoteUserIdArray.filter((userId) => {
          return userId != unlikeUserID;
        });
      } else {
        downVote = downVote + 1;
        downVoteUserIdArray.push(unlikeUserID);
      }
    } else {
      downVote = downVote + 1;
      downVoteUserIdArray.push(unlikeUserID);
    }

    let upVoteUserIdArray = [];
    let upVote = 0;
    if (dataQueryString.upVoteUserId != null) {
      upVoteUserIdArray = dataQueryString.upVoteUserId;
      upVote = dataQueryString.upVote;
      const alreadyLiked = upVoteUserIdArray.find((item) => {
        return item === unlikeUserID;
      });

      if (alreadyLiked) {
        upVoteUserIdArray = upVoteUserIdArray.filter((userId) => {
          return userId != unlikeUserID;
        });
        upVote = upVote - 1;
      }
    }

    const upVoteUserId = `{${upVoteUserIdArray}}`;
    const downVoteUserId = `{${downVoteUserIdArray}}`;

    const postReactionNotificationStatus = await execute(
      HASURA_CHECK_COMMENT_NOTIFICATION_STATUS,
      {
        postOwnerId,
      }
    );

    const checkStatus =
      postReactionNotificationStatus.data.users_by_pk
        .notify_for_someone_react_on_my_post;

    // execute the Hasura operation
    const { data, error } = await execute(downvoteQuery, {
      id,
      upVote,
      upVoteUserId,
      downVote,
      downVoteUserId,
      unlikeUserID,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    await execute(HASURA_DOWNVOTE_NOTIFICATION, {
      id,
      unlikeUserID,
      postOwnerId,
    }).catch((error) => {
      return res.status(400).json({
        message: error.message,
      });
    });
    if (checkStatus === true) {
      const userId = unlikeUserID;
      const fcm_token_list = await execute(
        HASURA_GET_FCM_TOKEN_FOR_SINGLE_USER,
        {
          postOwnerId,
          userId,
        }
      );
      const username = fcm_token_list.data.users_by_pk.username;
      let fcm_token_array = [];
      if (fcm_token_list.data.push_notification.length > 0) {
        fcm_token_list.data.push_notification.map((item) => {
          fcm_token_array.push(item.fcm_token);
        });
      }

      let messageToNotifyWIthTokens = {
        notification: {
          title: "JatieVIP -  new upvote",
          body: `${username} downvoted your post`,
        },
        tokens: fcm_token_array,
        data: {
          screenName: "singlePost",
          postId: id,
        },
      };

      await pushNotification(messageToNotifyWIthTokens);
    }

    // success

    const postAfterDownvoted = data.update_post.returning;

    return res.status(200).json({
      status: "Post downvoted",
      data: postAfterDownvoted,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/create_comment", async (req, res) => {
  try {
    const { postId, userId, commentBody, postOwnerId } = req.body;
    let isAdminComment = false;

    if (isAdmin(userId)) {
      isAdminComment = true;
    }

    const commentNotificationStatus = await execute(
      HASURA_CHECK_COMMENT_NOTIFICATION_STATUS,
      {
        postOwnerId,
      }
    );

    const checkStatus =
      commentNotificationStatus.data.users_by_pk
        .notify_for_someone_comments_on_my_post;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_CREATE_COMMENT, {
      postId,
      userId,
      commentBody,
      isAdminComment,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    await execute(HASURA_CREATE_COMMENT_NOTIFICATION, {
      postId,
      userId,
      postOwnerId,
    }).catch((error) => {
      return res.status(400).json({
        message: error.message,
      });
    });

    if (checkStatus === true) {
      const fcm_token_list = await execute(
        HASURA_GET_FCM_TOKEN_FOR_SINGLE_USER,
        {
          postOwnerId,
          userId,
        }
      );
      const username = fcm_token_list.data.users_by_pk.username;
      let fcm_token_array = [];
      if (fcm_token_list.data.push_notification.length > 0) {
        fcm_token_list.data.push_notification.map((item) => {
          fcm_token_array.push(item.fcm_token);
        });
      }

      let messageToNotifyWIthTokens = {
        notification: {
          title: "JatieVIP new comment",
          body: `${username} commented on your post`,
        },
        tokens: fcm_token_array,
        data: {
          screenName: "singlePost",
          postId: postId,
        },
      };

      await pushNotification(messageToNotifyWIthTokens);
    }

    // success

    const commentData = data.insert_comment.returning;
    commentData[0].has_upvoted = false;
    commentData[0].has_downvoted = false;

    return res.status(200).json({
      status: "Comment Created",
      data: commentData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/update_comment", async (req, res) => {
  try {
    const { id, userId, commentBody } = req.body;

    const commentDetails = await execute(HASURA_GET_SINGLE_COMMENT, { id });

    if (commentDetails.data.comment.length === 0) {
      return res.status(200).json({
        message: "This comment does not exist",
      });
    }

    if (commentDetails.data.comment[0].userId != userId) {
      return res.status(200).json({
        message: "This user is not the owner of the comment",
      });
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_UPDATE_COMMENT, {
      id,
      commentBody,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success

    // const commentData = data.update_comment.returning;

    const commentData = upvoteDownvoteCheck(
      data.update_comment.returning,
      userId
    );

    return res.status(200).json({
      status: "Comment Updated",
      data: commentData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/delete_comment", async (req, res) => {
  try {
    const { id, userId } = req.body;

    const commentDetails = await execute(HASURA_GET_SINGLE_COMMENT, { id });
    if (commentDetails.data.comment.length === 0) {
      return res.status(200).json({
        message: "This comment does not exist",
      });
    }

    if (!isAdmin(userId)) {
      if (commentDetails.data.comment[0].userId != userId) {
        return res.status(200).json({
          message: "This user is not the owner of the comment",
        });
      }
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_DELETE_COMMENT, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success

    const commentData = data.delete_comment.returning;

    return res.status(200).json({
      status: "Comment deleted",
      data: commentData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/update_comment_visibility", async (req, res) => {
  try {
    const { id, userId, isVisible, isOffensive } = req.body;

    const commentDetails = await execute(HASURA_GET_SINGLE_COMMENT, { id });
    if (commentDetails.data.comment.length === 0) {
      return res.status(200).json({
        message: "This comment does not exist",
      });
    }

    if (!isAdmin(userId)) {
      if (commentDetails.data.comment[0].userId != userId) {
        return res.status(200).json({
          message: "This user is not the owner of the comment",
        });
      }
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_UPDATE_COMMENT_VISIBILITY, {
      id,
      isVisible,
      isOffensive,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success

    const commentData = data.update_comment.returning;

    return res.status(200).json({
      status: "Comment Visibility Updated",
      data: commentData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/comments_by_postId", async (req, res) => {
  try {
    const { postId, loggedInUserId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_COMMENTS_BY_POST_ID, {
      postId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    id = loggedInUserId;
    const followingUserData = await execute(HASURA_USER_FOLLOWING_LIST, {
      id,
    });
    let followingList = [];
    if (followingUserData.data.following_list.length != 0) {
      followingList = followingUserData.data.following_list.map((item) => {
        return item.followingUserId;
      });
    }

    // success

    let commentData = upvoteDownvoteCheck(data.comment, loggedInUserId);
    commentData = followersCheck(commentData, loggedInUserId, followingList);

    // const commentData = data.comment;

    return res.status(200).json({
      data: commentData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/comment_upvote", async (req, res) => {
  try {
    const { id, likeUserID } = req.body;

    let commentTable = HASURA_COMMENT_BY_ID;
    let upvoteQuery = HASURA_UPVOTE_DOWNVOTE_COMMENT;

    // Get post data from admin / user post tables
    const postData = await execute(commentTable, {
      id,
    });

    if (postData.data.comment_by_pk === null) {
      return res.status(200).json({
        message: "The post does not exist",
      });
    }

    let dataQueryString = postData.data.comment_by_pk;
    let upVoteUserIdArray = [];
    let upVote = 0;
    let arrayLength = dataQueryString.upVoteUserId.length;

    if (arrayLength && arrayLength > 0) {
      upVoteUserIdArray = dataQueryString.upVoteUserId;
      upVote = dataQueryString.upVote;
      const alreadyLiked = upVoteUserIdArray.find((item) => {
        return item === likeUserID;
      });

      if (alreadyLiked) {
        upVote = upVote - 1;
        upVoteUserIdArray = upVoteUserIdArray.filter((userId) => {
          return userId != likeUserID;
        });
      } else {
        upVote = upVote + 1;
        upVoteUserIdArray.push(likeUserID);
      }
    } else {
      upVote = upVote + 1;
      upVoteUserIdArray.push(likeUserID);
    }

    let downVoteUserIdArray = [];
    let downVote = 0;
    if (dataQueryString.downVoteUserId != null) {
      downVoteUserIdArray = dataQueryString.downVoteUserId;
      downVote = dataQueryString.downVote;
      const alreadyUnliked = downVoteUserIdArray.find((item) => {
        return item === likeUserID;
      });

      if (alreadyUnliked) {
        downVoteUserIdArray = downVoteUserIdArray.filter((userId) => {
          return userId != likeUserID;
        });
        downVote = downVote - 1;
      }
    }

    const upVoteUserId = `{${upVoteUserIdArray}}`;
    const downVoteUserId = `{${downVoteUserIdArray}}`;
    // execute the Hasura operation
    const { data, error } = await execute(upvoteQuery, {
      id,
      upVote,
      upVoteUserId,
      downVote,
      downVoteUserId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    // let resultQueryString = data.update_post;

    const postAfterUpvoted = data.update_comment.returning;

    return res.status(200).json({
      status: "Comment upvoted",
      data: postAfterUpvoted,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post("/comment_downvote", async (req, res) => {
  try {
    const { id, unlikeUserID } = req.body;

    let commentTable = HASURA_COMMENT_BY_ID;
    let downvoteQuery = HASURA_UPVOTE_DOWNVOTE_COMMENT;

    // Get post data from admin / user post tables
    const postData = await execute(commentTable, {
      id,
    });

    if (postData.data.comment_by_pk === null) {
      return res.status(200).json({
        message: "The post does not exist",
      });
    }

    let dataQueryString = postData.data.comment_by_pk;

    let downVoteUserIdArray = [];
    let downVote = 0;
    let arrayLength = dataQueryString.downVoteUserId.length;

    if (arrayLength && arrayLength > 0) {
      downVoteUserIdArray = dataQueryString.downVoteUserId;
      downVote = dataQueryString.downVote;
      const alreadyUnliked = downVoteUserIdArray.find((item) => {
        return item === unlikeUserID;
      });

      if (alreadyUnliked) {
        downVote = downVote - 1;
        downVoteUserIdArray = downVoteUserIdArray.filter((userId) => {
          return userId != unlikeUserID;
        });
      } else {
        downVote = downVote + 1;
        downVoteUserIdArray.push(unlikeUserID);
      }
    } else {
      downVote = downVote + 1;
      downVoteUserIdArray.push(unlikeUserID);
    }

    let upVoteUserIdArray = [];
    let upVote = 0;
    if (dataQueryString.upVoteUserId != null) {
      upVoteUserIdArray = dataQueryString.upVoteUserId;
      upVote = dataQueryString.upVote;
      const alreadyLiked = upVoteUserIdArray.find((item) => {
        return item === unlikeUserID;
      });

      if (alreadyLiked) {
        upVoteUserIdArray = upVoteUserIdArray.filter((userId) => {
          return userId != unlikeUserID;
        });
        upVote = upVote - 1;
      }
    }

    const upVoteUserId = `{${upVoteUserIdArray}}`;
    const downVoteUserId = `{${downVoteUserIdArray}}`;
    // execute the Hasura operation
    const { data, error } = await execute(downvoteQuery, {
      id,
      upVote,
      upVoteUserId,
      downVote,
      downVoteUserId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success

    const postAfterDownvoted = data.update_comment.returning;

    return res.status(200).json({
      status: "Comment downvoted",
      data: postAfterDownvoted,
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

const upvoteDownvoteCheck = (postArray, userId, dataFrom) => {
  const arrayLength = postArray.length;
  for (let i = 0; i < arrayLength; i++) {
    let dataOrigin = postArray[i];
    if (dataFrom === "pinnedPost") {
      dataOrigin = postArray[i].post;
    }
    if (dataOrigin.upVoteUserId.length > 0) {
      const has_upvoted = dataOrigin.upVoteUserId.find((item) => {
        return item === userId;
      });
      if (has_upvoted) {
        dataOrigin.has_upvoted = true;
      } else {
        dataOrigin.has_upvoted = false;
      }
    } else {
      dataOrigin.has_upvoted = false;
    }

    if (dataOrigin.downVoteUserId.length > 0) {
      const has_downvoted = dataOrigin.downVoteUserId.find((item) => {
        return item === userId;
      });
      if (has_downvoted) {
        dataOrigin.has_downvoted = true;
      } else {
        dataOrigin.has_downvoted = false;
      }
    } else {
      dataOrigin.has_downvoted = false;
    }
  }
  return postArray;
};

const followersCheck = (postArray, userId, followingList) => {
  const arrayLength = postArray.length;
  for (let i = 0; i < arrayLength; i++) {
    let dataOrigin = postArray[i];
    const followersArrayLength = followingList.length;
    if (followersArrayLength > 0) {
      const is_following = followingList.find((item) => {
        return item === dataOrigin.userId;
      });
      if (is_following) {
        dataOrigin.is_following = true;
      } else {
        dataOrigin.is_following = false;
      }
    } else {
      dataOrigin.is_following = false;
    }
  }
  return postArray;
};

// const followersCheck = (postArray, userId, dataFrom) => {
//   const arrayLength = postArray.length;
//   for (let i = 0; i < arrayLength; i++) {
//     let dataOrigin = postArray[i];
//     if (dataFrom === 'pinnedPost') {
//       dataOrigin = postArray[i].post;
//     }
//     const followersArrayLength = dataOrigin.user.followers.length;
//     if (followersArrayLength > 0) {
//       const is_following = dataOrigin.user.followers.find((item) => {
//         return item === userId;
//       });
//       if (is_following) {
//         dataOrigin.is_following = true;
//       } else {
//         dataOrigin.is_following = false;
//       }
//     } else {
//       dataOrigin.is_following = false;
//     }
//   }
//   return postArray;
// };

const upvoteDownvoteCheckSinglePost = (postArray, userId, dataFrom) => {
  // const arrayLength = postArray.length;
  // for (let i = 0; i < arrayLength; i++) {
  let dataOrigin = postArray;
  if (dataOrigin.upVoteUserId.length > 0) {
    const has_upvoted = dataOrigin.upVoteUserId.find((item) => {
      return item === userId;
    });
    if (has_upvoted) {
      dataOrigin.has_upvoted = true;
    } else {
      dataOrigin.has_upvoted = false;
    }
  } else {
    dataOrigin.has_upvoted = false;
  }

  if (dataOrigin.downVoteUserId.length > 0) {
    const has_downvoted = dataOrigin.downVoteUserId.find((item) => {
      return item === userId;
    });
    if (has_downvoted) {
      dataOrigin.has_downvoted = true;
    } else {
      dataOrigin.has_downvoted = false;
    }
  } else {
    dataOrigin.has_downvoted = false;
  }
  // }
  return postArray;
};

// const followersCheckSinglePost = (postArray, userId) => {
//   let dataOrigin = postArray;
//   const followersArrayLength = dataOrigin.user.followers.length;
//   if (followersArrayLength > 0) {
//     const is_following = dataOrigin.user.followers.find((item) => {
//       return item === userId;
//     });
//     if (is_following) {
//       dataOrigin.is_following = true;
//     } else {
//       dataOrigin.is_following = false;
//     }
//   } else {
//     dataOrigin.is_following = false;
//   }
//   return postArray;
// };

const followersCheckSinglePost = (postArray, userId, followingList) => {
  let dataOrigin = postArray;
  const followersArrayLength = followingList.length;
  if (followersArrayLength > 0) {
    const is_following = followingList.find((item) => {
      return item === dataOrigin.userId;
    });
    if (is_following) {
      dataOrigin.is_following = true;
    } else {
      dataOrigin.is_following = false;
    }
  } else {
    dataOrigin.is_following = false;
  }
  return postArray;
};

const parseImageArray = (postArray) => {
  for (let i = 0; i < postArray.length; i++) {
    postArray[i].postVideo = JSON.parse(postArray[i].postVideo);
  }
  return postArray;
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
