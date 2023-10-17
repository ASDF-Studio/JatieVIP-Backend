const fetch = require('node-fetch');
const router = require('express').Router();
const { isEmpty } = require('lodash');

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
    const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
        method: 'POST',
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

// Verify OTP
router.post('/verifyotp', async (req, res) => {
    try {
        // get request input
        const { phoneNumber, otp } = req.body;

        // run some business logic

        if (
            phoneNumber.toString().startsWith('994') ||
            phoneNumber.toString().startsWith('970') ||
            phoneNumber.toString().startsWith('234') ||
            phoneNumber.toString().startsWith('972') ||
            phoneNumber.toString().startsWith('968') ||
            phoneNumber.toString().startsWith('947') ||
            phoneNumber.toString().startsWith('4474') ||
            phoneNumber.toString().startsWith('291')
        ) {
            // Send them false error so that they don't know that they're being blocked!!!
            // console.log('---- ATTACK REMOTE ----');

            // return res.send(true);
            return res.status(400).json({
                message: 'Please update your app!',
            });
        }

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
                message: 'otp expired',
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
                message: 'Something went wrong! Please try again later',
            });
        }

        // const reqIP = req.headers['X-Forwarded-For'] || req.headers['x-forwarded-for'] || (req.socket ? req.socket.remoteAddress : null);

        // if (reqIP !== process.env.IGNORED_IP && reqIP !== '54.153.40.50') {
        //   return res.status(400).send({message: 'Please update your app!'});
        // }

        // if (
        //     phoneNumber.startsWith('+994') ||
        //     phoneNumber.startsWith('+970') ||
        //     phoneNumber.startsWith('+234') ||
        //     phoneNumber.startsWith('+972') ||
        //     phoneNumber.startsWith('+968') ||
        //     phoneNumber.startsWith('+947') ||
        //     phoneNumber.startsWith('+4474') ||
        //     phoneNumber.startsWith('+291')
        // ) {
        //     // Send them an error sg so that they don't know that they're being blocked!!!
        //     console.log('---- ATTACK REMOTE ' + reqIP + ' ----');

        //     // return res.send(true);
        //     return res.status(400).json({
        //         message: 'Please update your app!',
        //     });
        // }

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
            notify_for_jatie_exclusive_post:
                user.notify_for_jatie_exclusive_post,
            subscriptions: user.subscriptions,
            transactions: user.transactions,
            message: 'otp verified',
        });
    } catch (error) {
        return res.json({
            error: error.message,
        });
    }
});

module.exports = router;
