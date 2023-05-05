module.exports = {
  HASURA_GIVEAWAY_CREATE: `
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
  HASURA_GET_ALL_POST_NEWSFEED: `
query MyQuery(
  $userId: uuid!, 
  $created_at: timestamptz, 
  $blockList: [uuid!],
  $followingList: [uuid!],
  $dateFrom: timestamptz,
) {
  pinnedPost: post (
    order_by: {created_at: desc},
    where: {isPinned: {_eq: true}}
  ) {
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
  post(limit: 3, 
    order_by: {
      created_at: desc, 
      downVote: desc, 
      upVote: desc
    }, 
    where: {
      userId: {_eq: $userId}, 
      isGiveaway: {_eq: false},
      created_at: {_gt: $created_at}})
      {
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
  followingUsersPost: post(limit: 20, 
    order_by: {
      created_at: desc, 
      downVote: desc, 
      upVote: desc}, 
    where: {
      userId: {_neq: $userId},
      created_at: {_gte: $dateFrom },
      _and: {
        userId: {_in: $followingList}
      },
    }) 
    {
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
  allPost: post(limit: 20, 
    order_by: {
      created_at: desc, 
      downVote: desc, 
      upVote: desc}, 
    where: {
      userId: {_neq: $userId},
      created_at: {_gte: $dateFrom },
      _and: {
        userId: {_nin: $blockList}
      },
    }) 
    {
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
`,
};
