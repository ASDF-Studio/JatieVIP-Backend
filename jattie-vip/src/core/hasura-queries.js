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
};
