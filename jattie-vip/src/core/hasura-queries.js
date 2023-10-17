module.exports = {
    HASURA_INSERT_LOGIN_ATTEMPT: `
  mutation MyMutation ($ipAddress: String!) {
    insert_loginAttempt_one(object: {ipAddress: $ipAddress}) {
      id
      ipAddress
      created_at
      updated_at
    }
  }
  `,
    HASURA_GET_LOGIN_ATTEMPTS: `
  query MyQuery($ipAddress: String!) {
    loginAttempt(
      where: {ipAddress: {_eq: $ipAddress}},
      order_by: {created_at: desc}
      ) {
      ipAddress
      created_at
      updated_at
    }
  }
  `,
    HASURA_INSERT_BLOCKED_IP: `
  mutation MyMutation($ipAddress: String!) {
    insert_blockedIP_one(object: {ipAddress: $ipAddress}) {
      ipAddress
    }
  }
  `,
    HASURA_IP_CHECK: `
  query MyQuery($ipAddress: String!) {
    blockedIP(where: {ipAddress: {_eq: $ipAddress}}) {
      ipAddress
    }
  }
  `,
    HASURA_IP_AND_LOGIN_ATTEMPT_CHECK: `
  query MyQuery($ipAddress: String!) {
    blockedIP(where: {ipAddress: {_eq: $ipAddress}}) {
        ipAddress
      }
    
    loginAttempt(
      where: {ipAddress: {_eq: $ipAddress}}, 
      order_by: {created_at: desc}
    ) {
      ipAddress
      created_at
      updated_at
    }
  }
  `,
    HASURA_CREATE_POST: `
mutation (
  $userId: uuid!, 
  $postTitle: String!, 
  $postBody: String!, 
  $postImg: _text!, 
  $postVideo: jsonb!, 
  $postMediaContent: jsonb!,
  $isVIPonly: Boolean!,
  ) {
  insert_post_one(object: {
    userId: $userId, 
    postTitle: $postTitle, 
    postBody: $postBody, 
    postImg: $postImg, 
    postVideo: $postVideo, 
    postMediaContent: $postMediaContent,
    isVIPonly: $isVIPonly,
  }) {
    id
    userId
    postTitle
    postBody
    postImg
    postVideo
    postMediaContent
    isVIPonly
  }
}
`,
    HASURA_GET_POST_BY_ID: `
query MyQuery ($id: uuid!) {
  post_by_pk(id: $id) {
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
`,
    HASURA_UPDATE_POST: `
mutation ($id: uuid!, $userId: uuid!, $postTitle: String! $postBody: String!, $postImg: _text!) {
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
`,
    HASURA_DELETE_POST: `
mutation ($id: uuid!) {
  delete_post(
    where: {
    id: {_eq: $id},
  }) {
    returning {
      id
    }
  }
}
`,
    HASURA_UPVOTE_POST_WITH_ACTIVITY_UPDATE: `
mutation MyMutation  (
  $id: uuid!, 
  $upVote: Int!, 
  $upVoteUserId: _text!, 
  $downVote: Int!, 
  $downVoteUserId: _text!,
  $likeUserID: uuid!,
  ) {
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
  insert_user_activity_one(object: {
    userId: $likeUserID, 
    activityObjectId: $id, 
    activityObjectType: "post", 
    activityDetails: "upvoted this"}) {
    id
  }
}
`,
    HASURA_UPVOTE_NOTIFICATION: `
mutation MyMutation  (
  $id: uuid!, 
  $likeUserID: uuid!,
  $postOwnerId: uuid!,
  ) {
  insert_notifications_one(object: {
    userToNotify: $postOwnerId, 
    userWhoFiredEvent: $likeUserID, 
    objectId: $id,
    type: "upvote", 
    text: "upvoted this", 
    seenByUser: false
  }) {
    id
    userToNotify
    userWhoFiredEvent
    type
    text
    seenByUser 
    objectId
    created_at
    updated_at
  }
}
`,
    HASURA_DOWNVOTE_POST_WITH_ACTIVITY_UPDATE: `
mutation MyMutation  (
  $id: uuid!, 
  $upVote: Int!, 
  $upVoteUserId: _text!, 
  $downVote: Int!, 
  $downVoteUserId: _text!,
  $unlikeUserID: uuid!,
  ) {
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
  insert_user_activity_one(object: {
    userId: $unlikeUserID, 
    activityObjectId: $id, 
    activityObjectType: "post", 
    activityDetails: "downvoted this"}) {
    id
  }
}
`,
    HASURA_DOWNVOTE_NOTIFICATION: `
mutation MyMutation  (
  $id: uuid!, 
  $unlikeUserID: uuid!,
  $postOwnerId: uuid!,
  ) {
  insert_notifications_one(object: {
    userToNotify: $postOwnerId, 
    userWhoFiredEvent: $unlikeUserID, 
    objectId: $id,
    type: "downvote", 
    text: "downvoted this", 
    seenByUser: false
  }) {
    id
    userToNotify
    userWhoFiredEvent
    type
    text
    seenByUser 
    objectId
    created_at
    updated_at
  }
}
`,
    HASURA_DELETE_USER: `
  mutation MyMutation($id: uuid!) {
    delete_users(where: {
      id: {_eq: $id}, 
    }) {
      returning {
        id
        username
      }
    }
    delete_post(where: {userId: {_eq: $id}}) {
      returning {
        id
      }
    }
    delete_push_notification(where: {userId: {_eq: $id}}) {
      returning {
        id
        userId
      }
    }
  }
`,
    HASURA_GET_USER_ACTIVITY_BY_USER_ID: `
query MyQuery (
  $loggedInUserId: uuid!,
  $dateCursor: timestamptz!,
  ) {
  user_activity(
    where: {
      userId: {_eq: $loggedInUserId},
      created_at: {_lt: $dateCursor},
    }, 
    order_by: {created_at: desc}
    ) {
    id
    userId
    activityDetails
    activityObjectId
    activityObjectType
    created_at
    updated_at
  }
}
`,
    HASURA_GET_USER_NOTIFICATION_BY_USER_ID: `
query MyQuery ($loggedInUserId: uuid!) {
  notifications(
    where: {
      userToNotify: {_eq: $loggedInUserId}, 
      userWhoFiredEvent: {_neq: $loggedInUserId}
    }, 
    order_by: {created_at: desc},
    limit: 30
    ) {
      id
      objectId
      userToNotify
      userWhoFiredEvent
      userByUserwhofiredevent {
        id
        username
        fullName
        profilePic
      }
      type
      text
      seenByUser
      created_at
      updated_at
  }
}
`,
    HASURA_GET_UNREAD_USER_NOTIFICATION_BY_USER_ID: `
query MyQuery ($loggedInUserId: uuid!) {
  notifications(
    where: {
      userToNotify: {_eq: $loggedInUserId},
      userWhoFiredEvent: {_neq: $loggedInUserId},
      seenByUser: {_eq: false},
    }, 
    order_by: {created_at: desc},
    limit: 30
    ) {
      id
      objectId
      userToNotify
      userWhoFiredEvent
      userByUserwhofiredevent {
        id
        username
        fullName
        profilePic
      }
      type
      text
      seenByUser
      created_at
      updated_at
  }
}
`,
    HASURA_NOTIFICATION_MARK_AS_READ: `
mutation MyMutation($loggedInUserId: uuid!) {
  update_notifications(
    where: {
      userToNotify: {_eq: $loggedInUserId}}, 
    _set: {seenByUser: true}
    ) {
    returning {
      id
      objectId
      userToNotify
      userWhoFiredEvent
      type
      text
      seenByUser
      created_at
      updated_at
    }
  }
}
`,
    HASURA_NOTIFICATION_SETTINGS: `
mutation MyMutation (
  $loggedInUserId: uuid!,
  $notify_for_jatie_live: Boolean!,
  $notify_for_jatie_post: Boolean!,
  $notify_for_one_hour_beofre_jatie_live: Boolean!,
  $notify_for_someone_react_on_my_post: Boolean!,
  $notify_for_someone_comments_on_my_post: Boolean!,
  $notify_for_following_user_post: Boolean!,
  $notify_for_jatie_giveaway_post: Boolean!,
  $notify_for_jatie_exclusive_post: Boolean!,
  ) {
update_users_by_pk(
    pk_columns: {id: $loggedInUserId}, 
    _set: {
      notify_for_jatie_live: $notify_for_jatie_live
      notify_for_jatie_post: $notify_for_jatie_post
      notify_for_one_hour_beofre_jatie_live: $notify_for_one_hour_beofre_jatie_live
      notify_for_someone_react_on_my_post: $notify_for_someone_react_on_my_post
      notify_for_someone_comments_on_my_post: $notify_for_someone_comments_on_my_post
      notify_for_following_user_post: $notify_for_following_user_post
      notify_for_jatie_giveaway_post: $notify_for_jatie_giveaway_post
      notify_for_jatie_exclusive_post: $notify_for_jatie_exclusive_post
    }
    ) {
    id
    username
    notify_for_jatie_live
    notify_for_jatie_post
    notify_for_one_hour_beofre_jatie_live
    notify_for_someone_react_on_my_post
    notify_for_someone_comments_on_my_post
    notify_for_following_user_post
    notify_for_jatie_giveaway_post
    notify_for_jatie_exclusive_post
  }
}
`,
    HASURA_SINGLE_NOTIFICATION_READ: `
mutation MyMutation($loggedInUserId: uuid!, $notificationId: uuid!) {
  update_notifications(
    where: {
      userToNotify: {_eq: $loggedInUserId},
      id: {_eq: $notificationId}
    }, 
    _set: {seenByUser: true}
    ) {
    returning {
      id
      objectId
      userToNotify
      userWhoFiredEvent
      type
      text
      seenByUser
      created_at
      updated_at
    }
  }
}
`,
    HASURA_SAVE_FCM_TOKEN: `
mutation MyMutation ($fcm_token: String!, $topic: String!, $userId: uuid!) {
  insert_push_notification_one(object: {fcm_token: $fcm_token, topic: $topic, userId: $userId}) {
    id
    fcm_token
    topic
    created_at
    updated_at
  }
}
`,
    HASURA_GET_FCM_TOKEN_LIST: `
  query MyQuery {
    push_notification(
      where: {
        topic: {_eq: "general"}, 
        user: {notify_for_jatie_live: {_eq: true}},
      }, 
      limit: 490,
      order_by: {created_at: asc}
      ) {
      fcm_token
    }
  }   
`,
    HASURA_GET_FCM_TOKEN_LIST_POST: `
  query MyQuery {
    push_notification(
      where: {
        topic: {_eq: "general"}, 
        user: {notify_for_jatie_post: {_eq: true}},
      }, 
      limit: 490
      ) {
      fcm_token
    }
  }   
`,
    HASURA_GET_FCM_TOKEN_LIST_GIVEAWAY: `
  query MyQuery {
    push_notification(
      where: {
        topic: {_eq: "general"}, 
        user: {notify_for_jatie_giveaway_post: {_eq: true}},
      }, 
      limit: 490,
      order_by: {created_at: asc}
      ) {
      fcm_token
    }
  }   
`,
    HASURA_GET_FCM_TOKEN_LIST_EXCLUSIVE: `
query MyQuery {
  push_notification(
    where: {
      topic: {_eq: "general"}, 
      user: {notify_for_jatie_exclusive_post: {_eq: true}},
    }, 
    limit: 490,
    order_by: {created_at: asc}
    ) {
    fcm_token
  }
}   
`,
    HASURA_GET_FCM_TOKEN_FOR_SINGLE_USER: `
query MyQuery (
  $postOwnerId: uuid!, 
  $userId: uuid!,
  ) {
  push_notification(
    where: {
      topic: {_eq: "general"}, 
      userId: {_eq: $postOwnerId},
    }, 
    limit: 490
    ) {
    fcm_token
  }

  users_by_pk(id: $userId) {
    id
    username
  }
}    
`,
    HASURA_USER_FOLLOWERS: `
query MyQuery ($id: uuid!) {
  users(where: {id: {_eq: $id}}) {
    username
    id
    following
    followers
  }
}
`,
    HASURA_FOLLOW_USER: `
mutation MyMutation ($followingUserId: uuid!, $followerUserId: uuid!) {
  insert_follower_list(
    objects: {
    followingUserId: $followingUserId, 
    followerUserId: $followerUserId}) {
    returning {
      followerUserId
      followingUserId
    }
  }
}

`,
    HASURA_UNFOLLOW_USER: `
mutation MyMutation ($followingUserId: uuid!, $followerUserId: uuid!) {
  delete_follower_list(
    where: {
    followingUserId: {_eq: $followingUserId}, 
    followerUserId: {_eq: $followerUserId}}
    ) {
    returning {
      followerUserId
      followingUserId
    }
  }
}
`,
    HASURA_USER_FOLLOWER_FOLLOWING_LIST: `
  query MyQuery($loggedInUserId: uuid!, $id: uuid!) {
    follower_list(where: {
      followingUserId: {
        _eq: $id}}) {
      id
      followerUserId
      created_at
      user {
        id
        username
        fullName
        profilePic
        created_at
      }
    }
    following_list: follower_list(where: {
      followerUserId: {
        _eq: $id}}) {
      id
      followingUserId
      created_at
      userByFollowinguserid {
        id
        username
        fullName
        profilePic
      }
    }
    
    user_following_list: follower_list(where: {
      followerUserId: {
        _eq: $loggedInUserId}}) {
      id
      followingUserId
      created_at
      userByFollowinguserid {
        id
        username
        fullName
        profilePic
      }
    }
  }
`,
    HASURA_USER_FOLLOWING_LIST: `
  query MyQuery($id: uuid!) {
    following_list: follower_list(where: {
      followerUserId: {
        _eq: $id}}) {
      id
      followingUserId
      created_at
      userByFollowinguserid {
        id
        username
        fullName
        profilePic
      }
    }
  }
`,
    HASURA_USER_FOLLOWER_LIST: `
  query MyQuery($id: uuid!) {
    following_list: follower_list(where: {
      followingUserId: {
        _eq: $id}}) {
      id
      followerUserId
      created_at
    }
  }
`,
    HASURA_USER_TYPE_BY_USER_ID: `
  query MyQuery($userId: uuid!) {
    users_by_pk(id: $userId) {
      id
      username
      fullName
      isAdmin
      isVIP
      subscriptions (
        order_by: {created_at: desc}
        ) {
        id
        userId
        currentSubPackage
        purchaseDate
        expiryDate
      }
    }
  }  
`,
    HASURA_USER_FOLLOWER_NOTIFICATION_LIST: `
  query MyQuery($id: uuid!) {
    following_list: follower_list(
      where: {
        followingUserId: {_eq: $id}, 
        user: {
          notify_for_following_user_post: {_eq: true}
        }
      }) {
      id
      followerUserId
      created_at
      user {
        push_notifications {
          userId
          fcm_token
        }
      }
    }
  }
`,
    HASURA_GET_BLOCK_LIST_BY_USER_ID: `
query MyQuery ($id: uuid!) {
  block_list(where: {blockedByUser: {_eq: $id}}) {
    id
    blockedByUser
    blockedUser
    userByBlockeduser {
      id
      fullName
      username
      profilePic
      created_at
    }
  }
}

`,
    HASURA_BAN_USER: `
mutation MyMutation($userId: uuid!) {
  insert_banned_users_one(object: {userId: $userId}) {
    user {
      id
      username
      fullName
      profilePic
    }
  }
  update_users_by_pk(pk_columns: {id: $userId}, _set: {isBanned: true}) {
    id
    isBanned
    username
  }
}
`,
    HASURA_UNBAN_USER: `
mutation MyMutation($userId: uuid!) {
  delete_banned_users(where: {userId: {_eq: $userId}}) {
    returning {
      userId
    }
  }
  update_users_by_pk(pk_columns: {id: $userId}, _set: {isBanned: false}) {
    id
    isBanned
    username
  }
}
`,
    HASURA_GET_ALL_BANNED_USERS: `
query MyQuery {
  banned_users(order_by: {user: {username: asc}}) {
    id
    created_at
    userId
    user {
      fullName
      id
      profilePic
      username
    }
  }
}
`,
    HASURA_BLOCKLIST_BY_USER_ID: `
query MyQuery($id: uuid!) {
  block_list(where: {blockedByUser: {_eq: $id}}) {
    blockedUser
  }
}
`,
    HASURA_GET_ALL_USERS: `
query MyQuery($offset: Int, $limit: Int) {
  users(
    order_by: {id: desc}, 
    limit: $limit, 
    offset: $offset,
    ) {
    id
    username
    fullName
    contact
    dob
    gender
    isAdmin
    isBanned
    isVIP
    followers
    following
    location
    otp
    otpExpireTime
    primaryEmail
    profilePic
    profileRole
    notify_for_following_user_post
    notify_for_jatie_live
    notify_for_jatie_post
    notify_for_one_hour_beofre_jatie_live
    notify_for_someone_comments_on_my_post
    notify_for_someone_react_on_my_post
    created_at
    updated_at
    subscriptions(order_by: {created_at: desc}, limit: 1) {
      currentSubPackage
      expiryDate
      id
      purchaseDate
      created_at
    }
  }
  users_aggregate {
    aggregate {
      count(columns: id)
    }
  }
  vipUsers: users_aggregate(where: {isVIP: {_eq: true}}) {
    aggregate {
      count(columns: id)
    }
  }
  freeUsers: users_aggregate(where: {isVIP: {_eq: false}}) {
    aggregate {
      count(columns: id)
    }
  }
  totalPost: post_aggregate {
    aggregate {
      count(columns: id)
    }
  }
}
`,
    HASURA_GET_ALL_POST_NEWSFEED: `
query MyQuery(
  $userId: uuid!, 
  $created_at: timestamptz!, 
  $blockList: [uuid!],
  $followingList: [uuid!],
  $dateFrom: timestamptz!,
  $isVIPonly: Boolean!,
  $dateCursor: timestamptz!,
) {
  pinnedPost: post (
    limit: 3,
    order_by: {created_at: desc},
    where: {
      isPinned: {_eq: true},
      isVIPonly: {_eq: $isVIPonly},
      created_at: {_lt: $dateCursor},
      isVisible: {_eq: true},
    }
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
  post(limit: 3, 
    order_by: {
      created_at: desc, 
    }, 
    where: {
      userId: {_eq: $userId}, 
      isPinned: {_eq: false},
      isGiveaway: {_eq: false},
      isExclusive: {_eq: false},
      isVIPonly: {_eq: $isVIPonly},
      created_at: {_gt: $created_at},
      isVisible: {_eq: true},
      _and: {
        created_at: {_lt: $dateCursor},
      },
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
  followingUsersPost: post(limit: 20, 
    order_by: {
      created_at: desc, 
    }, 
    where: {
      userId: {_neq: $userId},
      created_at: {_gte: $dateFrom },
      isExclusive: {_eq: false},
      isGiveaway: {_eq: false},
      isVIPonly: {_eq: $isVIPonly},
      isVisible: {_eq: true}, 
      _and: {
        userId: {_in: $followingList},
        created_at: {_lt: $dateCursor},
      },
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
  allPost: post(limit: 20, 
    order_by: {
      created_at: desc, 
    }, 
    where: {
      userId: {_neq: $userId},
      created_at: {_gte: $dateFrom },
      isExclusive: {_eq: false},
      isGiveaway: {_eq: false},
      isVIPonly: {_eq: $isVIPonly},
      isVisible: {_eq: true},
      user: {isBanned: {_eq: false}},
      _and: {
        userId: {_nin: $blockList},
        created_at: {_lt: $dateCursor},
      },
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
`,
    HASURA_ALL_SCHEDULED_POST: `
query MyQuery {
post(
  where: {
    isScheduled: {_eq: true}, 
    isVisible: {_eq: false}
  }, 
  order_by: {scheduleDetails: desc}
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
    isVisible
    isScheduled
    scheduleDetails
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
}
}
`,
    HASURA_ALL_SCHEDULED_POST_EXCLUSIVE: `
query MyQuery {
  post(
    where: {
      isScheduled: {_eq: true}, 
      isVisible: {_eq: false},
      isExclusive: {_eq: true}
    }, 
    order_by: {scheduleDetails: desc}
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
      isVisible
      isScheduled
      scheduleDetails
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
  }
  }
`,
    HASURA_PUBLISH_SCHEDULED_POST: `
mutation MyMutation ($id: uuid!) {
  update_post_by_pk(pk_columns: {id: $id}, 
    _set: {
      isVisible: true,
      isPublished: true,
    }) {
    id
    isVisible
    isPublished
  }
}
`,
    HASURA_GIVEAWAY_CREATE: `
mutation (
      $userId: uuid!, 
      $postTitle: String!, 
      $postBody: String!, 
      $postImg: _text!,  
      $postVideo: jsonb!,
      $postMediaContent: jsonb!,
      $isGiveaway: Boolean!, 
      $isGiveawayActive: Boolean!,
      $postExpires: timestamptz!,
      $startDate: timestamptz!, 
      $endDate: timestamptz!, 
      $isVIPonly: Boolean!, 
      $isUSAonly: Boolean!
      $isAdminPost: Boolean!,
      $numOfWinners: Int!
    ) {
    insert_post_one(object: {
      userId: $userId, 
      postTitle: $postTitle, 
      postBody: $postBody, 
      postImg: $postImg,
      postVideo: $postVideo,
      postMediaContent: $postMediaContent,
      isGiveaway: $isGiveaway,
      isGiveawayActive: $isGiveawayActive,
      postExpires: $postExpires,
      startDate: $startDate, 
      endDate: $endDate, 
      isVIPonly: $isVIPonly, 
      isUSAonly: $isUSAonly,
      isAdminPost: $isAdminPost,
      numOfWinners: $numOfWinners,
    }) {
      id
      userId
      postTitle
      postBody
      postImg
      postVideo
      postMediaContent
      isGiveaway
      isGiveawayActive
      postExpires
      startDate
      endDate
      isVIPonly
      isUSAonly
      isAdminPost
      numOfWinners
    }
  }
`,
    HASURA_GIVEAWAY_UPDATE: `
mutation (
  $id: uuid!, 
  $userId: uuid!, 
  $postTitle: String!, 
  $postBody: String!, 
  $postImg: _text!, 
  $postVideo: jsonb!,
  $postMediaContent: jsonb!,
  $isGiveaway: Boolean!, 
  $isGiveawayActive: Boolean!,
  $postExpires: timestamptz!,
  $startDate: timestamptz!, 
  $endDate: timestamptz!, 
  $isVIPonly: Boolean!, 
  $isUSAonly: Boolean!
  $numOfWinners: Int!,
  ) {
  update_post(where: {
    id: {_eq: $id}, 
    userId: {_eq: $userId}}, 
    _set: {
      postTitle: $postTitle, 
      postBody: $postBody, 
      postImg: $postImg, 
      postVideo: $postVideo,
      postMediaContent: $postMediaContent,
      postExpires: $postExpires, 
      isGiveaway: $isGiveaway,
      isGiveawayActive: $isGiveawayActive,
      startDate: $startDate, 
      endDate: $endDate, 
      isVIPonly: $isVIPonly, 
      isUSAonly: $isUSAonly
      numOfWinners: $numOfWinners
    }) {
    returning {
      id
      userId
      postTitle
      postBody
      postImg
      postVideo
      postMediaContent
      postExpires
      isGiveaway
      isGiveawayActive
      numOfWinners
      startDate
      endDate
      isVIPonly
      isUSAonly
      created_at
      updated_at
    }
  }
}
`,
    HASURA_GET_ALL_GIVEAWAY: `
query MyQuery {
  post(order_by: {
    created_at: desc, 
    downVote: desc, 
    upVote: desc
  }, 
  where: {isGiveaway: {_eq: true}}) {
    id
    userId
    postTitle
    postBody
    postImg
    postVideo
    postMediaContent
    isExclusive
    isGiveaway
    isGiveawayActive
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
    giveaway_participants {
      participantId
      participantRank
    }
    winner_lists {
      id
      winnerList
      giveawayId
    }
  }
}
`,
    HASURA_GET_ALL_GIVEAWAY_ACTIVE: `
query MyQuery (
  $dateCursor: timestamptz!,
  ) {
post(order_by: {
  created_at: desc, 
  downVote: desc, 
  upVote: desc
}, 
where: {
  isGiveaway: {_eq: true}, 
  isGiveawayActive: {_eq: true},
  created_at: {_lt: $dateCursor},
}) {
  id
  userId
  postTitle
  postBody
  postImg
  postVideo
  postMediaContent
  isExclusive
  isGiveaway
  isGiveawayActive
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
  numOfWinners
  startDate
  endDate
  giveaway_participants {
    participantId
    participantRank
  }
  winner_lists {
    id
    winnerList
    giveawayId
  }
}
}
`,
    HASURA_GET_ALL_GIVEAWAY_PAST: `
query MyQuery (
  $dateCursor: timestamptz!,
  ) {
post(order_by: {
  created_at: desc, 
  downVote: desc, 
  upVote: desc
}, 
where: {
  isGiveaway: {_eq: true}, 
  isGiveawayActive: {_eq: false},
  created_at: {_lt: $dateCursor},
}) {
  id
  userId
  postTitle
  postBody
  postImg
  postVideo
  postMediaContent
  isExclusive
  isGiveaway
  isGiveawayActive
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
  giveaway_participants {
    participantId
    participantRank
    user {
      id
      username
      fullName
      profilePic
    }
  }
  winner_lists {
    id
    winnerList
    giveawayId
  }
}
}
`,
    HASURA_GET_GIVEAWAY_BY_ID: `
query MyQuery($id: uuid!, $winnersArray: [uuid!]) {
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
    isGiveawayActive
    isPinned
    isReported
    isUSAonly
    isVIPonly
    numOfWinners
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
      followers
      following
    }
    giveaway_participants {
      id
      giveawayId
      participantId
      participantRank
      user {
        id
        username
        fullName
        profilePic
      }
    }
    winner_lists {
      id
      winnerList
      giveawayId
    }
  }
  winnerList: users(where: {id: {_in: $winnersArray}}) {
    id
    username
    fullName
    profilePic
  }
}
`,
    HASURA_GET_GIVEAWAY_DETAILS_BY_ID: `
query MyQuery($id: uuid!,) {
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
    numOfWinners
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
      followers
      following
    }
    giveaway_participants {
      id
      giveawayId
      participantId
      participantRank
      user {
        id
        username
        fullName
        profilePic
      }
    }
    winner_lists {
      id
      winnerList
      giveawayId
    }
  }
}
`,
    HASURA_GET_WINNER_LIST_BY_GIVEAWAY_ID: `
query MyQuery($giveawayId: uuid!) {
  winner_list(where: {giveawayId: {_eq: $giveawayId}}) {
    id
    giveawayId
    winnerList
  }
}
`,
    HASURA_JOIN_GIVEAWAY: `
mutation MyMutation ($giveawayId: uuid!, $participantId: uuid!) {
  insert_giveaway_participant_one(object: {giveawayId: $giveawayId, participantId: $participantId}) {
    id
    giveawayId
    participantId
    participantRank
    created_at
    updated_at
    post {
      postTitle
      postImg
      postBody
      postExpires
      isGiveawayActive
      isGiveaway
      userId
    }
  }
}
`,
    HASURA_WITHDRAW_GIVEAWAY: `
mutation MyMutation($giveawayId: uuid!, $participantId: uuid!) {
  delete_giveaway_participant(where: {giveawayId: {_eq: $giveawayId}, participantId: {_eq: $participantId}}) {
    returning {
      id
      giveawayId
      participantId
    }
  }
}
`,
    HASURA_INSERT_WINNER_LIST: `
  mutation MyMutation($giveawayId: uuid!, $winnerList: _text!) {
    insert_winner_list_one(object: {
      giveawayId: $giveawayId, 
      winnerList: $winnerList
    }) {
      created_at
      giveawayId
      id
      updated_at
      winnerList
    }
    update_post(where: {id: {_eq: $giveawayId}}, _set: {isGiveawayActive: false}) {
      returning {
        id
        isGiveaway
        isGiveawayActive
      }
    }
  }
`,
    HASURA_EXCLUSIVE_CREATE: `
mutation (
      $userId: uuid!, 
      $postTitle: String!, 
      $postBody: String!, 
      $postImg: _text!, 
      $postVideo: jsonb!,
      $postMediaContent: jsonb!,
      $isExclusive: Boolean!, 
      $isVIPonly: Boolean!, 
      $isScheduled: Boolean!,
      $scheduleDetails: timestamptz!,
      $isVisible: Boolean!,
      $isAdminPost: Boolean!,

    ) {
    insert_post_one(object: {
      userId: $userId, 
      postTitle: $postTitle, 
      postBody: $postBody, 
      postImg: $postImg,
      postVideo: $postVideo,
      postMediaContent: $postMediaContent,
      isExclusive: $isExclusive,
      isVIPonly: $isVIPonly,
      isScheduled: $isScheduled,
      scheduleDetails: $scheduleDetails,
      isVisible: $isVisible,
      isAdminPost: $isAdminPost,
    }) {
      id
      userId
      postTitle
      postBody
      postImg
      postVideo
      postMediaContent
      isExclusive
      isVIPonly
      isUSAonly
      isScheduled
      scheduleDetails
      isVisible
      isAdminPost
      created_at
      updated_at
    }
  }
`,
    HASURA_EXCLUSIVE_UPDATE: `
mutation (
  $id: uuid!, 
  $userId: uuid!, 
  $postTitle: String!, 
  $postBody: String!, 
  $postImg: _text!, 
  $postVideo: jsonb!,
  $postMediaContent: jsonb!,
  $isExclusive: Boolean!, 
  $isVIPonly: Boolean!, 
  $isScheduled: Boolean!,
  $scheduleDetails: timestamptz!,
  ) {
  update_post(where: {
    id: {_eq: $id}, 
    userId: {_eq: $userId}}, 
    _set: {
      postTitle: $postTitle, 
      postBody: $postBody, 
      postImg: $postImg, 
      postVideo: $postVideo,
      postMediaContent: $postMediaContent,
      isExclusive: $isExclusive,
      isVIPonly: $isVIPonly,
      isScheduled: $isScheduled,
      scheduleDetails: $scheduleDetails,
    }) {
    returning {
      id
      userId
      postTitle
      postBody
      postImg
      postVideo
      postMediaContent
      isExclusive
      isVIPonly
      isScheduled
      scheduleDetails
      created_at
      updated_at
    }
  }
}
`,
    HASURA_GET_ALL_EXCLUSIVE_POST: `
query MyQuery(
  $dateFrom: timestamptz!,
  $dateCursor: timestamptz!,
  ) {
  post(order_by: {
    created_at: desc, 
    downVote: desc, 
    upVote: desc
  }, 
  where: {
    isExclusive: {_eq: true},
    isVisible: {_eq: true},
    created_at: {_gte: $dateFrom },
    _and: {
      created_at: {_lt: $dateCursor},
    },
  }) {
    id
    userId
    postTitle
    postBody
    postImg
    postVideo
    postMediaContent
    isExclusive
    isPinned
    isReported
    isVIPonly
    isUSAonly
    isScheduled
    scheduleDetails
    upVote
    upVoteUserId
    downVote
    downVoteUserId
    shared
    sharedUserId
    created_at
    updated_at
    user {
      id
      fullName
      username
      profilePic
    }
  }
}
`,
    HASURA_GET_EXCLUSIVE_POST_BY_ID: `
query MyQuery($id: uuid!) {
  post_by_pk(id: $id) {
    id
    userId
    postTitle
    postBody
    postImg
    postVideo
    postMediaContent
    isExclusive
    isPinned
    isReported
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
}
`,
    HASURA_REPORT_USER: `
mutation MyMutation (
  $userId: uuid!, 
  $reportedBy: uuid!, 
  $reportBody: String!, 
  $reportTitle: String!, 
  $reportImg: _text!) {
  insert_reported_user_one(object: {
    userId: $userId,
    reportedBy: $reportedBy, 
    reportBody: $reportBody, 
    reportTitle: $reportTitle,
    reportImg: $reportImg}) {
      id
      userId
      reportedBy
      reportTitle
      reportBody
      reportImg
      created_at
      updated_at
  }
}`,
    HASURA_REPORT_USER_ARCHIVE: `
  mutation MyMutation ($id: uuid!) {
    update_reported_user_by_pk(
      pk_columns: {id: $id}, 
      _set: {isArchived: true}) {
      id
      userId
      reportTitle
      reportBody
      reportImg
      reportedBy
      isArchived
      created_at
      updated_at
    }
  }`,
    HASURA_ALL_REPORT_USER: `
query MyQuery {
  reported_user(order_by: {created_at: desc}) {
    id
    userId
    reportedBy
    reportTitle
    reportBody
    reportImg
    isArchived
    reportedContent
    user {
      id
      username
      fullName
      profilePic
    }
    created_at
    updated_at
  }
}
`,
    HASURA_REPORT_USER_BY_ID: `
query MyQuery ($id: uuid!) {
  reported_user(where: {id: {_eq: $id}}) {
    id
    userId
    reportedBy
    reportTitle
    reportBody
    reportImg
    isArchived
    reportedContent
    user {
      id
      username
      fullName
      profilePic
    }
    created_at
    updated_at
  }
}`,
    HASURA_REPORT_POST_ARCHIVE: `
mutation MyMutation ($id: uuid!) {
  update_reported_post_by_pk(
    pk_columns: {id: $id}, 
    _set: {isArchived: true}) {
      id
      objectId
      reportedBy
      reportTitle
      reportBody
      reportImg
      isArchived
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
}`,
    HASURA_SINGLE_REPORT_READ: `
mutation MyMutation ($reportId: uuid!) {
  update_reported_post_by_pk(
    pk_columns: {id: $reportId}, 
    _set: {isReadByAdmin: true}
    ) {
    id
      objectId
      reportedBy
      isReadByAdmin
      reportTitle
      reportBody
      reportImg
      isArchived
      created_at
      updated_at
  }
}
`,
    HASURA_SINGLE_USER_REPORT_READ: `
mutation MyMutation ($reportId: uuid!) {
  update_reported_user_by_pk(
    pk_columns: {id: $reportId}, 
    _set: {isReadByAdmin: true}
    ) {
      id
      userId
      reportedBy
      isReadByAdmin
      reportTitle
      reportBody
      reportImg
      isArchived
      created_at
      updated_at
  }
}
`,
    HASURA_VALIDATE_RECEIPT: `
mutation MyMutation (
  $currentSubPackage: String!, 
  $purchaseDate: bigint!,
  $expiryDate: bigint!,
  $userId: uuid!,
  $transactionId: String,
) {
  insert_subscription_one(object: {
    currentSubPackage: $currentSubPackage, 
    purchaseDate: $purchaseDate, 
    expiryDate: $expiryDate, 
    userId: $userId
  }) {
    id
    userId
    currentSubPackage
    purchaseDate
    expiryDate
  }
  insert_transaction_one(object: {
    userId: $userId, 
    transactionId: $transactionId
  }) {
    id
    userId
    transactionId
    created_at
    updated_at
  }
}
`,
    HASURA_TRANSACTION_CHECK: `
query MyQuery ($transactionId: String!) {
  transaction(
    where: {
      transactionId: {_eq: $transactionId}
    }) {
    id
    userId
    transactionId
    created_at
    updated_at
    user {
      subscriptions(
        limit: 1, 
        order_by: {created_at: desc}
        ) {
        id
        userId
        currentSubPackage
        purchaseDate
        expiryDate
      }
    }
  }
}

`,
    HASURA_UPDATE_USER_TYPE: `
mutation MyMutation ($userId: uuid!, $isVIP: Boolean!) {
  update_users_by_pk(
    pk_columns: {id: $userId}, 
    _set: {isVIP: $isVIP}) {
    id
    username
    isVIP
    isAdmin
  }
}
`,
    HASURA_TRANSACTION_CHECK_USER: `
query MyQuery ($userId: uuid!, $transactionId: String!) {
  transaction(where: {
    userId: {_eq: $userId}, 
    transactionId: {_eq: $transactionId}
  }) {
    id
    userId
    transactionId
  }
}
`,
    HASURA_CHECK_FCM_TOKEN_DUPLICATION: `
query MyQuery (
  $userId: uuid!
  ) {
  push_notification(where: {
    userId: {_eq: $userId}
  }) {
    fcm_token
    userId
  }
}
`,
    HASURA_UPDATE_FCM_TOKEN: `
  mutation MyMutation(
    $userId: uuid!, 
    $fcm_token: String!
    ) {
    update_push_notification(
      where: {
        userId: {_eq: $userId}
      }, 
      _set: {fcm_token: $fcm_token}
    ) {
      returning {
        id
        userId
        fcm_token
        created_at
      }
    }
  }
  
`,
    HASURA_CHECK_COMMENT_NOTIFICATION_STATUS: `
query MyQuery ($postOwnerId: uuid!) {
  users_by_pk(id: $postOwnerId) {
    id
    notify_for_following_user_post
    notify_for_jatie_live
    notify_for_jatie_post
    notify_for_one_hour_beofre_jatie_live
    notify_for_someone_comments_on_my_post
    notify_for_someone_react_on_my_post
  }
}
`,
    HASURA_CREATE_COMMENT: `
mutation MyMutation (
  $postId: uuid!, 
  $userId: uuid!, 
  $commentBody: String!,
  $isAdminComment: Boolean!,
  ) {
  insert_comment(objects: {
    postId: $postId, 
    userId: $userId, 
    commentBody: $commentBody, 
    isAdminComment: $isAdminComment
  }) {
    returning {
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
        username
        fullName
        profilePic
        id
      }
    }
  }
  insert_user_activity_one(object: {
    userId: $userId, 
    activityObjectId: $postId, 
    activityObjectType: "post", 
    activityDetails: "commented on this"}) {
    id
  }
}
`,
    HASURA_CREATE_COMMENT_NOTIFICATION: `
mutation MyMutation (
  $postId: uuid!, 
  $userId: uuid!, 
  $postOwnerId: uuid!,
  ) {
  insert_notifications_one(object: {
    userToNotify: $postOwnerId, 
    userWhoFiredEvent: $userId, 
    objectId: $postId,
    type: "comment", 
    text: "commented on this", 
    seenByUser: false
  }) {
    id
    userToNotify
    userWhoFiredEvent
    type
    text
    seenByUser 
    objectId
    created_at
    updated_at
  }
}
`,
    HASURA_NOTIFICATION_BULK_INSERT: `
mutation MyMutation (
  $object: [notifications_insert_input!]!
  ) {
  insert_notifications(
    objects: $object
    ) {
    returning {
      id
    }
  }
}
`,
};
