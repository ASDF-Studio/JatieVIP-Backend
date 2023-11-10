const fetch = require("node-fetch");
const router = require("express").Router();
const { isEmpty } = require("lodash");
const { HASURA_UPDATE_LOGIN_ATTEMPT } = require("../../core/hasura-queries");

const HASURA_VERIFY_OTP = `
query MyQuery($phoneNumber: numeric!, $otp: numeric!) {
  users(where: {contact: {_eq: $phoneNumber}, otp: {_eq: $otp}}) {
    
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
    notify_for_jatie_giveaway_post 
    notify_for_jatie_exclusive_post
    subscriptions(limit: 1, order_by: {created_at: desc}) {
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

// execute the parent operation in Hasura
const verifyotp = async (variables, reqHeaders) => {
  const fetchResponse = await fetch("http://localhost:8080/v1/graphql", {
    method: "POST",
    headers: reqHeaders || {},
    body: JSON.stringify({
      query: HASURA_VERIFY_OTP,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  // console.log('DEBUG: ', data);
  return data;
};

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

// Verify OTP
router.post("/verifyotp", async (req, res) => {
  try {
    // get request input
    const { phoneNumber, otp } = req.body;

    const ipAddress =
      req.headers["X-Forwarded-For"] ||
      req.headers["x-forwarded-for"] ||
      (req.socket ? req.socket.remoteAddress : null);

    // run some business logic

    // execute the Hasura operation
    const { data, errors } = await verifyotp({ phoneNumber, otp });

    if (data.users.length === 0) {
      return res.status(400).json({
        status: false,
        message: "Sorry, the code didn't match",
      });
    }

    if (data.users[0].otpExpireTime < new Date()) {
      return res.status(400).json({
        status: false,
        message: "otp expired",
      });
    }

    // if Hasura operation errors, then throw error
    if (errors) {
      return res.status(400).json(errors[0]);
    }

    const user = data.users[0];

    if (
      !isEmpty(user?.subscriptions) &&
      user?.subscriptions[0].expiryDate > Date.now()
    ) {
      user.isVIP = true;
    } else {
      user.isVIP = false;
    }

    if (user.isBanned) {
      return res.status(401).json({
        message: "Something went wrong! Please try again later",
      });
    }

    await execute(HASURA_UPDATE_LOGIN_ATTEMPT, {
      ipAddress,
      newCount: 0,
    });

    // success
    return res.json({
      status: true,
      id: user.id,
      contact: user.contact,
      username: user.username,
      fullName: user.fullName,
      profilePic: user.profilePic,
      primaryEmail: user.primaryEmail,
      contact: user.contact,
      location: user.location,
      followers: user.followers,
      following: user.following,
      isVIP: user.isVIP,
      isAdmin: user.isAdmin,
      isBanned: user.isBanned,
      dateOfBirth: user.dob,
      gender: user.gender,
      notify_for_jatie_live: user.notify_for_jatie_live,
      notify_for_jatie_post: user.notify_for_jatie_post,
      notify_for_one_hour_beofre_jatie_live:
        user.notify_for_one_hour_beofre_jatie_live,
      notify_for_someone_react_on_my_post:
        user.notify_for_someone_react_on_my_post,
      notify_for_someone_comments_on_my_post:
        user.notify_for_someone_comments_on_my_post,
      notify_for_following_user_post: user.notify_for_following_user_post,
      notify_for_jatie_giveaway_post: user.notify_for_jatie_giveaway_post,
      notify_for_jatie_exclusive_post: user.notify_for_jatie_exclusive_post,
      subscriptions: user.subscriptions,
      transactions: user.transactions,
      message: "otp verified",
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
