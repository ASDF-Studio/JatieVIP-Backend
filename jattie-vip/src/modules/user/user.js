require('dotenv').config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const { uploadImage } = require('../../core/s3');
const config = require('../../core/config');

const multer = require('multer');
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

const {
  HASURA_GET_BLOCK_LIST_BY_USER_ID,
  HASURA_USER_FOLLOWER_FOLLOWING_LIST,
  HASURA_FOLLOW_USER,
  HASURA_UNFOLLOW_USER,
  HASURA_BAN_USER,
  HASURA_UNBAN_USER,
  HASURA_GET_ALL_BANNED_USERS,
  HASURA_USER_FOLLOWING_LIST,
  HASURA_REPORT_USER,
  HASURA_REPORT_USER_ARCHIVE,
  HASURA_ALL_REPORT_USER,
  HASURA_REPORT_USER_BY_ID,
  HASURA_BLOCKLIST_BY_USER_ID,
  HASURA_GET_USER_ACTIVITY_BY_ID,
  HASURA_GET_USER_ACTIVITY_BY_USER_ID,
  HASURA_GET_USER_NOTIFICATION_BY_USER_ID,
  HASURA_NOTIFICATION_MARK_AS_READ,
  HASURA_GET_UNREAD_USER_NOTIFICATION_BY_USER_ID,
  HASURA_SAVE_FCM_TOKEN,
  HASURA_SINGLE_NOTIFICATION_READ,
  HASURA_SINGLE_USER_REPORT_READ,
  HASURA_NOTIFICATION_SETTINGS,
  HASURA_CHECK_FCM_TOKEN_DUPLICATION,
  HASURA_UPDATE_FCM_TOKEN,
  HASURA_USER_TYPE_BY_USER_ID,
  HASURA_UPDATE_USER_TYPE,
  HASURA_GET_ALL_USERS,
  HASURA_DELETE_USER,
} = require('../../core/hasura-queries');
const { isEmpty } = require('lodash');

// Hasura Queries
const HASURA_FOLLOW_UNFOLLOW_USER = `
mutation MyMutation (
  $id: uuid!,
  $followers: _text!,
  $following: _text!) {
  update_users(
    where: {id: {_eq: $id}},
    _set: {
      followers: $followers, 
      following: $following},
    ) {
    returning {
      id
      username
      followers
      following
    }
  }
}
`;

const HASURA_USER_FOLLOWERS = `
query MyQuery ($id: uuid!) {
  users(where: {id: {_eq: $id}}) {
    username
    id
    following
    followers
  }
}
`;

const HASURA_SEARCH_USER = `
query MyQuery (
  $username: String!,
  $blockList: [uuid!],
  ) {
  users(
    limit: 5,
    where: {_or: [
    {username: {_ilike: $username}}, 
    {fullName: {_ilike: $username}}, 
    {isBanned: {_eq: true}},
  ],
    _and: {
          id: {_nin: $blockList},
        },
}
  ) {
    id
    username
    fullName
    profilePic
    primaryEmail
    contact
    gender
    isAdmin
    isVIP
    isBanned
    location
    dob
    contact
    otp
    otpExpireTime
    profileRole
    followerListsByFollowinguserid {
      followerUserId
    }
    follower_lists {
      followingUserId
    }
    notify_for_following_user_post
    notify_for_jatie_live
    notify_for_jatie_post
    notify_for_one_hour_beofre_jatie_live
    notify_for_someone_comments_on_my_post
    notify_for_someone_react_on_my_post
    subscriptions {
      id
      userId
      currentSubPackage
      purchaseDate
      expiryDate
      created_at
      updated_at
    }
    transactions {
      id
      userId
      transactionId
      created_at
      updated_at
    }
    created_at
    updated_at
  }
}
`;

const HASURA_BLOCK_USER = `
mutation MyMutation ($blockedByUser: uuid!, $blockedUser: uuid!) {
  insert_block_list_one(object: {blockedByUser: $blockedByUser, blockedUser: $blockedUser}) {
    id
    blockedByUser
    blockedUser
    created_at
    updated_at
  }
}
`;

const HASURA_UNBLOCK_USER = `
mutation MyMutation ($blockedByUser: uuid!, $blockedUser: uuid!) {
  delete_block_list(where: {
    blockedByUser: {_eq: $blockedByUser}, 
    blockedUser: {_eq: $blockedUser}}) {
    returning {
      id
      blockedByUser
      blockedUser
      created_at
      updated_at
    }
  }
}
`;

const HASURA_USER_BY_USER_ID = `
query MyQuery ($id: uuid!) {
  users_by_pk(id: $id) {
    id
    username
    fullName
    profilePic
    primaryEmail
    gender
    isAdmin
    isVIP
    isBanned
    location
    dob
    contact
    otp
    otpExpireTime
    profileRole
    followerListsByFollowinguserid {
      followerUserId
    }
    follower_lists {
      followingUserId
    }
    notify_for_following_user_post
    notify_for_jatie_live
    notify_for_jatie_post
    notify_for_one_hour_beofre_jatie_live
    notify_for_someone_comments_on_my_post
    notify_for_someone_react_on_my_post
    subscriptions(order_by: {created_at: desc}, limit: 1) {
      id
      userId
      currentSubPackage
      purchaseDate
      expiryDate
      created_at
      updated_at
      stripe_subscription_id
    }
    transactions {
      id
      userId
      transactionId
      created_at
      updated_at
    }
    created_at
    updated_at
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
  // console.log('DEBUG: ', data);
  return data;
};

// ***** Endpoints *****

// Follow a user
// router.post('/follow', async (req, res) => {
//   try {
//     const { followerId, followId } = req.body;

//     let id = followerId;
//     const followerUserData = await execute(HASURA_USER_FOLLOWERS, {
//       id,
//     });
//     id = followId;
//     const followingUserData = await execute(HASURA_USER_FOLLOWERS, {
//       id,
//     });

//     let followingArray = [];
//     if (followerUserData.data.users[0].following.length != 0) {
//       followingArray = followerUserData.data.users[0].following;
//       const isFollowing = followingArray.find((user_id) => {
//         return user_id === followId;
//       });

//       if (isFollowing) {
//         return res.status(200).json({
//           message: 'This user is already following',
//         });
//       }
//     }
//     followingArray.push(followId);

//     let followersArray = [];
//     if (followerUserData.data.users[0].followers.length != 0) {
//       followersArray = followerUserData.data.users[0].followers;
//     }

//     // run some business logic

//     let following = `{${followingArray}}`;
//     let followers = `{${followersArray}}`;
//     id = followerId;

//     // execute the Hasura operation
//     const follower_user_data = await execute(HASURA_FOLLOW_UNFOLLOW_USER, {
//       id,
//       followers,
//       following,
//     });

//     // if Hasura operation errors, then throw error
//     // if (error) {
//     //   return res.status(400).json({
//     //     message: error.message,
//     //   });
//     // }

//     followingArray = [];
//     if (followingUserData.data.users[0].following.length != 0) {
//       followingArray = followingUserData.data.users[0].following;
//     }

//     followersArray = [];
//     if (followingUserData.data.users[0].followers.length != 0) {
//       followersArray = followingUserData.data.users[0].followers;
//     }
//     followersArray.push(id);

//     following = `{${followingArray}}`;
//     followers = `{${followersArray}}`;
//     id = followId;

//     const following_user_data = await execute(HASURA_FOLLOW_UNFOLLOW_USER, {
//       id,
//       followers,
//       following,
//     });

//     // if Hasura operation errors, then throw error
//     // if (err) {
//     //   return res.status(400).json({
//     //     message: err.message,
//     //   });
//     // }

//     // success
//     const first_User = follower_user_data.data.update_users.returning;
//     const second_user = following_user_data.data.update_users.returning;

//     return res.status(200).json({
//       status: 'Follower added',
//       follower_user: first_User,
//       following_user: second_user,
//     });
//   } catch (error) {
//     return res.json({
//       error: error.message,
//     });
//   }
// });

// Follow a user
router.post('/follow', async (req, res) => {
  try {
    const { followerId, followId } = req.body;
    const followingUserId = followId;
    const followerUserId = followerId;

    if (followerUserId == followingUserId) {
      return res.status(200).json({
        status: 'Can not follow your own account',
      });
    }

    const id = followerId;
    const existingFollowers = await execute(HASURA_USER_FOLLOWING_LIST, {
      id,
    });

    if (existingFollowers.data.following_list.length > 0) {
      const following_List = existingFollowers.data.following_list.filter(
        (item) => {
          return item.followingUserId === followingUserId;
        }
      );

      if (following_List.length > 0) {
        return res.status(200).json({
          status: 'Already following',
        });
      }
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_FOLLOW_USER, {
      followingUserId,
      followerUserId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: err.message,
      });
    }

    // success
    const followList = data.insert_follower_list.returning;

    return res.status(200).json({
      status: 'Follower added',
      data: followList,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

// Unfollow a user
// router.post('/unfollow', async (req, res) => {
//   try {
//     const { unfollowerId, followId } = req.body;

//     let id = unfollowerId;
//     const followerUserData = await execute(HASURA_USER_FOLLOWERS, {
//       id,
//     });
//     id = followId;
//     const followingUserData = await execute(HASURA_USER_FOLLOWERS, {
//       id,
//     });

//     let followingArray = [];
//     if (followerUserData.data.users[0].following.length != 0) {
//       followingArray = followerUserData.data.users[0].following;
//       followingArray = followingArray.filter((item) => {
//         return item != followId;
//       });
//     }

//     let followersArray = [];
//     if (followerUserData.data.users[0].followers.length != 0) {
//       followersArray = followerUserData.data.users[0].followers;
//     }

//     // run some business logic

//     let following = `{${followingArray}}`;
//     let followers = `{${followersArray}}`;
//     id = unfollowerId;

//     // execute the Hasura operation
//     const unfollower_user_data = await execute(HASURA_FOLLOW_UNFOLLOW_USER, {
//       id,
//       followers,
//       following,
//     });

//     // if Hasura operation errors, then throw error
//     // if (error) {
//     //   return res.status(400).json({
//     //     message: error.message,
//     //   });
//     // }

//     followingArray = [];
//     if (followingUserData.data.users[0].following.length != 0) {
//       followingArray = followingUserData.data.users[0].following;
//     }

//     followersArray = [];
//     if (followingUserData.data.users[0].followers.length != 0) {
//       followersArray = followingUserData.data.users[0].followers;
//       followersArray = followersArray.filter((item) => {
//         return item != unfollowerId;
//       });
//     }

//     following = `{${followingArray}}`;
//     followers = `{${followersArray}}`;
//     id = followId;

//     const following_user_data = await execute(HASURA_FOLLOW_UNFOLLOW_USER, {
//       id,
//       followers,
//       following,
//     });

//     // if Hasura operation errors, then throw error
//     // if (err) {
//     //   return res.status(400).json({
//     //     message: err.message,
//     //   });
//     // }

//     // success
//     const first_User = unfollower_user_data.data.update_users.returning;
//     const second_user = following_user_data.data.update_users.returning;

//     return res.status(200).json({
//       status: 'Follower removed',
//       unfollower_user: first_User,
//       following_user: second_user,
//     });
//   } catch (error) {
//     return res.json({
//       error: error.message,
//     });
//   }
// });

// Unfollow a user
router.post('/unfollow', async (req, res) => {
  try {
    const { unfollowerId, followId } = req.body;
    const followingUserId = followId;
    const followerUserId = unfollowerId;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_UNFOLLOW_USER, {
      followingUserId,
      followerUserId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: err.message,
      });
    }

    // success
    const followList = data.delete_follower_list.returning;

    return res.status(200).json({
      status: 'Follower removed',
      data: followList,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/get_follower_list', async (req, res) => {
  try {
    let { loggedInUserId, id } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_USER_FOLLOWER_FOLLOWING_LIST, {
      loggedInUserId,
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    id = loggedInUserId;
    const blockListData = await execute(HASURA_BLOCKLIST_BY_USER_ID, { id });
    let blockedList = [];

    const blockListLength = blockListData.data.block_list.length;
    if (blockListLength > 0) {
      blockedList = blockListData.data.block_list.map((item) => {
        return item.blockedUser;
      });
    }

    let follower_List = data.follower_list;
    let following_List = data.following_list;
    let followingUserData = data.user_following_list;
    const numOfFollowers = follower_List.length;
    const numOfFollowing = following_List.length;

    let followingList = [];
    if (followingUserData.length != 0) {
      followingList = followingUserData.map((item) => {
        return item.followingUserId;
      });
    }

    follower_List = followersCheck(follower_List, followingList);
    follower_List = blockedUserCheck(follower_List, blockedList);

    following_List = followersCheckForFollowing_List(
      following_List,
      followingList
    );

    following_List = blockedUserCheckForFollowing_List(
      following_List,
      blockedList
    );

    return res.status(200).json({
      data: {
        numOfFollowers,
        follower_List,
        numOfFollowing,
        following_List,
      },
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

// Search user by username
router.post('/search', async (req, res) => {
  try {
    const { searchWord, loggedInUserId } = req.body;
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
    const username = `%${searchWord}%`;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_SEARCH_USER, {
      username,
      blockList,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const foundUser = data.users;

    return res.status(200).json({
      data: foundUser,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/get_all_users', async (req, res) => {
  const { offset, limit } = req.body;
  const { data, error } = await execute(HASURA_GET_ALL_USERS, {
    offset,
    limit,
  });

  if (error) {
    return res.status(400).json({
      message: error.message,
    });
  }

  const users = data.users;
  const count = data.users_aggregate.aggregate.count;
  const vipUsers = data.vipUsers.aggregate.count;
  const freeUserscount = data.freeUsers.aggregate.count;
  const totalPost = data.totalPost.aggregate.count;

  return res.status(200).json({
    data: {
      count: count,
      vipUsers: vipUsers,
      freeUserscount: freeUserscount,
      totalPost: totalPost,
      users: users,
    },
  });
});

router.post('/get_user_type', async (req, res) => {
  try {
    const { userId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_USER_TYPE_BY_USER_ID, {
      userId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const foundUser = data.users_by_pk;
    let isVIP = foundUser.isVIP;

    if (foundUser.subscriptions.length === 0) {
      isVIP = false;
      const updateUser = await execute(HASURA_UPDATE_USER_TYPE, {
        userId,
        isVIP,
      }).catch((error) => {
        return res.status(400).json({
          message: error.message,
        });
      });

      const userData = updateUser.data.update_users_by_pk;

      return res.status(200).json({
        data: {
          userId: userData.id,
          isVIP: userData.isVIP,
          isAdmin: userData.isAdmin,
        },
      });
    }

    if (foundUser.subscriptions.length > 0) {
      const expiryDate =
        new Date(foundUser.subscriptions[0].expiryDate) - Date.now();
      if (Math.sign(expiryDate) === -1) {
        isVIP = false;
        const updateUser = await execute(HASURA_UPDATE_USER_TYPE, {
          userId,
          isVIP,
        }).catch((error) => {
          return res.status(400).json({
            message: error.message,
          });
        });

        const userData = updateUser.data.update_users_by_pk;

        return res.status(200).json({
          data: {
            userId: userData.id,
            isVIP: userData.isVIP,
            isAdmin: userData.isAdmin,
          },
        });
      }
      if (Math.sign(expiryDate) === 1) {
        isVIP = true;
        const updateUser = await execute(HASURA_UPDATE_USER_TYPE, {
          userId,
          isVIP,
        }).catch((error) => {
          return res.status(400).json({
            message: error.message,
          });
        });

        const userData = updateUser.data.update_users_by_pk;

        return res.status(200).json({
          data: {
            userId: userData.id,
            isVIP: userData.isVIP,
            isAdmin: userData.isAdmin,
          },
        });
      }
    }

    // return res.status(200).json({
    //   data: {
    //     userId: foundUser.id,
    //     isVIP: foundUser.isVIP,
    //     isAdmin: foundUser.isAdmin,
    //   },
    // });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/block', async (req, res) => {
  try {
    const { blockedByUser, blockedUser } = req.body;

    if (isAdmin(blockedUser)) {
      return res.status(200).json({
        status: 'Can not block admin',
      });
    }

    if (blockedByUser == blockedUser) {
      return res.status(200).json({
        status: 'Can not block your own account',
      });
    }

    let id = blockedByUser;
    const userBlockList = await execute(HASURA_GET_BLOCK_LIST_BY_USER_ID, {
      id,
    });

    if (userBlockList.data.block_list.length > 0) {
      const is_blocked = userBlockList.data.block_list.filter((item) => {
        return item.blockedUser === blockedUser;
      });

      if (is_blocked.length > 0) {
        return res.status(200).json({
          status: 'User already blocked',
        });
      }
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_BLOCK_USER, {
      blockedByUser,
      blockedUser,
    });

    let followerUserId = blockedByUser;
    let followingUserId = blockedUser;

    await execute(HASURA_UNFOLLOW_USER, {
      followingUserId,
      followerUserId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const blockList = data.insert_block_list_one;

    return res.status(200).json({
      status: 'User blocked',
      data: blockList,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/unblock', async (req, res) => {
  try {
    const { blockedByUser, blockedUser } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_UNBLOCK_USER, {
      blockedByUser,
      blockedUser,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const blockList = data.delete_block_list.returning;

    return res.status(200).json({
      status: 'User unblocked',
      data: blockList,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/ban_user', async (req, res) => {
  try {
    const { userId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_BAN_USER, {
      userId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const bannedUser = data;

    return res.status(200).json({
      status: 'User banned',
      data: bannedUser,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/unban_user', async (req, res) => {
  try {
    const { userId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_UNBAN_USER, {
      userId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const unbannedUser = data;

    return res.status(200).json({
      status: 'User unbanned',
      data: unbannedUser,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/all_banned', async (req, res) => {
  try {
    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_ALL_BANNED_USERS);

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const AllBannedUsers = data.banned_users;

    return res.status(200).json({
      data: AllBannedUsers,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/blocklist_by_userId', async (req, res) => {
  try {
    const { id } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_BLOCK_LIST_BY_USER_ID, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const blockList = data.block_list;

    return res.status(200).json({
      data: blockList,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/user_by_userId', async (req, res) => {
  try {
    const { id, loggedInUserId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_USER_BY_USER_ID, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const userData = data.users_by_pk;

    const is_following = data.users_by_pk.followerListsByFollowinguserid.filter(
      (item) => {
        return item.followerUserId === loggedInUserId;
      }
    );

    if (is_following.length > 0) {
      userData.is_following = true;
    } else {
      userData.is_following = false;
    }

    return res.status(200).json({
      data: userData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post(
  '/report_create',
  upload.array('reportImg', 3),
  async (req, res) => {
    try {
      const { userId, reportedBy, reportTitle, reportBody } = req.body;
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
      const { data, error } = await execute(HASURA_REPORT_USER, {
        userId,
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
      const reportedPost = data.insert_reported_user_one;

      return res.status(200).json({
        status: 'Reported',
        data: reportedPost,
      });
    } catch (error) {
      return res.json({
        error: error.message,
      });
    }
  }
);

router.post('/report_archive', async (req, res) => {
  try {
    const { id } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_REPORT_USER_ARCHIVE, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const archiveReport = data.update_reported_user_by_pk;

    return res.status(200).json({
      status: 'Report archived',
      data: archiveReport,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/all_report', async (req, res) => {
  try {
    // execute the Hasura operation
    const { data, error } = await execute(HASURA_ALL_REPORT_USER);

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const allReports = data.reported_user;

    return res.status(200).json({
      data: allReports,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/report_by_id', async (req, res) => {
  try {
    const { id } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_REPORT_USER_BY_ID, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const reportDetails = data.reported_user;

    return res.status(200).json({
      data: reportDetails,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/single_report_read', async (req, res) => {
  try {
    const { reportId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_SINGLE_USER_REPORT_READ, {
      reportId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const reportData = data.update_reported_user_by_pk;

    return res.status(200).json({
      data: reportData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/all_activity_by_user_id', async (req, res) => {
  try {
    const { loggedInUserId } = req.body;
    let { dateCursor } = req.body;
    if (!dateCursor) {
      let today = new Date();
      dateCursor = new Date(today.getTime());
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_GET_USER_ACTIVITY_BY_USER_ID, {
      loggedInUserId,
      dateCursor,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const userActivityData = data.user_activity;

    return res.status(200).json({
      data: userActivityData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/all_notification_by_user_id', async (req, res) => {
  try {
    const { loggedInUserId, viewStatus } = req.body;
    let hasuraQuery = HASURA_GET_USER_NOTIFICATION_BY_USER_ID;
    if (viewStatus === 'unread') {
      hasuraQuery = HASURA_GET_UNREAD_USER_NOTIFICATION_BY_USER_ID;
    }

    // execute the Hasura operation
    const { data, error } = await execute(hasuraQuery, {
      loggedInUserId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const userNotifications = data.notifications;

    return res.status(200).json({
      data: userNotifications,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/notification_mark_as_read', async (req, res) => {
  try {
    const { loggedInUserId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_NOTIFICATION_MARK_AS_READ, {
      loggedInUserId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const userNotifications = data.update_notifications.returning;

    return res.status(200).json({
      data: userNotifications,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/notification_settings', async (req, res) => {
  try {
    const {
      loggedInUserId,
      notify_for_jatie_live,
      notify_for_jatie_post,
      notify_for_one_hour_beofre_jatie_live,
      notify_for_someone_react_on_my_post,
      notify_for_someone_comments_on_my_post,
      notify_for_following_user_post,
    } = req.body;

    let { notify_for_jatie_giveaway_post, notify_for_jatie_exclusive_post } =
      req.body;

    if (
      notify_for_jatie_giveaway_post === null ||
      notify_for_jatie_giveaway_post === undefined ||
      notify_for_jatie_giveaway_post === '' ||
      notify_for_jatie_giveaway_post === ' '
    ) {
      notify_for_jatie_giveaway_post = true;
    }

    if (
      notify_for_jatie_exclusive_post === null ||
      notify_for_jatie_exclusive_post === undefined ||
      notify_for_jatie_exclusive_post === '' ||
      notify_for_jatie_exclusive_post === ' '
    ) {
      notify_for_jatie_exclusive_post = true;
    }

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_NOTIFICATION_SETTINGS, {
      loggedInUserId,
      notify_for_jatie_live,
      notify_for_jatie_post,
      notify_for_one_hour_beofre_jatie_live,
      notify_for_someone_react_on_my_post,
      notify_for_someone_comments_on_my_post,
      notify_for_following_user_post,
      notify_for_jatie_giveaway_post,
      notify_for_jatie_exclusive_post,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const notificationSettings = data;

    return res.status(200).json({
      data: notificationSettings,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/single_notification_read', async (req, res) => {
  try {
    const { loggedInUserId, notificationId } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_SINGLE_NOTIFICATION_READ, {
      loggedInUserId,
      notificationId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const userNotifications = data.update_notifications.returning;

    return res.status(200).json({
      data: userNotifications,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/save_fcm_token', async (req, res) => {
  try {
    const { loggedInUserId, fcm_token, topic, userId } = req.body;
    // const { deviceId } = req.body;

    // if (deviceId === '' || deviceId === ' ') {
    //   return res.status(400).json({
    //     message: 'Device ID can not be empty or blank',
    //   });
    // }

    if (fcm_token === '' || fcm_token === ' ') {
      return res.status(400).json({
        message: 'fcm token can not be empty or blank',
      });
    }
    const fcmTokenList = await execute(HASURA_CHECK_FCM_TOKEN_DUPLICATION, {
      userId,
    });

    const FCMexistingList = fcmTokenList.data.push_notification.filter(
      (item) => {
        return item.fcm_token === fcm_token;
      }
    );

    const isFCMexisting = FCMexistingList.length;

    if (isFCMexisting > 0) {
      return res.status(200).json({
        message: 'This token is already saved for this user',
      });
    }

    // const existingDeviceList = fcmTokenList.data.push_notification.filter(
    //   (item) => {
    //     return item.deviceId === deviceId;
    //   }
    // );

    // const isDeviceExisting = existingDeviceList.length;

    const hasFCMToken = fcmTokenList.data.push_notification.length;

    // if (hasFCMToken > 0 && isDeviceExisting > 0) {
    if (hasFCMToken > 0) {
      const updateFCM = await execute(HASURA_UPDATE_FCM_TOKEN, {
        userId,
        fcm_token,
        // deviceId,
      });

      const result = updateFCM.data.update_push_notification.returning;

      return res.status(200).json({
        data: result,
      });
    }

    // if (!isAdmin(loggedInUserId)) {
    //   return res.status(200).json({
    //     status: 'Unauthorised user',
    //   });
    // }
    // execute the Hasura operation
    const { data, error } = await execute(HASURA_SAVE_FCM_TOKEN, {
      fcm_token,
      topic,
      userId,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const fcm_token_data = data.insert_push_notification_one;

    return res.status(200).json({
      data: fcm_token_data,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/delete', async (req, res) => {
  try {
    const { id } = req.body;

    // execute the Hasura operation
    const { data, error } = await execute(HASURA_DELETE_USER, {
      id,
    });

    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const deletedUserData = data.delete_users.returning;
    const deletedUserPosts = data.delete_post.returning;
    const deletedUserPushNOtification = data.delete_push_notification.returning;

    return res.status(200).json({
      data: {
        deletedUserData: deletedUserData,
        deletedUserPosts: deletedUserPosts,
        deletedUserPushNOtification: deletedUserPushNOtification,
      },
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

router.post('/', async (req, res) => {
  try {
    const { userId } = req.body;

    const { data, error } = await execute(HASURA_USER_BY_USER_ID, {
      id: userId,
    });

    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    const userData = data.users_by_pk;

    delete userData.followerListsByFollowinguserid;
    delete userData.transactions;
    delete userData.follower_lists;

    if (!isEmpty(userData.subscriptions)) {
      const subscription = userData.subscriptions[0];
      const expiryDate = new Date(subscription.expiryDate) - Date.now();

      if (Math.sign(expiryDate) === 1) userData.isVIP = true;
      else userData.isVIP = false;
    }

    return res.status(200).json({
      data: userData,
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

const followersCheck = (postArray, followingList) => {
  const arrayLength = postArray.length;
  for (let i = 0; i < arrayLength; i++) {
    let dataOrigin = postArray[i];
    const followersArrayLength = followingList.length;
    if (followersArrayLength > 0) {
      const is_following = followingList.find((item) => {
        return item === dataOrigin.user.id;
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

const followersCheckForFollowing_List = (postArray, followingList) => {
  const arrayLength = postArray.length;
  for (let i = 0; i < arrayLength; i++) {
    let dataOrigin = postArray[i];
    const followersArrayLength = followingList.length;
    if (followersArrayLength > 0) {
      const is_following = followingList.find((item) => {
        return item === dataOrigin.userByFollowinguserid.id;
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

const blockedUserCheck = (postArray, blockedList) => {
  const arrayLength = postArray.length;
  for (let i = 0; i < arrayLength; i++) {
    let dataOrigin = postArray[i];
    const blockedListArrayLength = blockedList.length;
    if (blockedListArrayLength > 0) {
      const is_blocked = blockedList.find((item) => {
        return item === dataOrigin.user.id;
      });
      if (is_blocked) {
        dataOrigin.is_blocked = true;
      } else {
        dataOrigin.is_blocked = false;
      }
    } else {
      dataOrigin.is_blocked = false;
    }
  }
  return postArray;
};

const blockedUserCheckForFollowing_List = (postArray, blockedList) => {
  const arrayLength = postArray.length;
  for (let i = 0; i < arrayLength; i++) {
    let dataOrigin = postArray[i];
    const blockedListArrayLength = blockedList.length;
    if (blockedListArrayLength > 0) {
      const is_blocked = blockedList.find((item) => {
        return item === dataOrigin.userByFollowinguserid.id;
      });
      if (is_blocked) {
        dataOrigin.is_blocked = true;
      } else {
        dataOrigin.is_blocked = false;
      }
    } else {
      dataOrigin.is_blocked = false;
    }
  }
  return postArray;
};

const isAdmin = (id) => {
  if (id === config.ADMIN_ID) {
    return true;
  }
  return false;
};

module.exports = router;
