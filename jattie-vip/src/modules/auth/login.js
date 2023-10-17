require('dotenv').config();
const router = require('express').Router();
const fetch = require('node-fetch');
const twilio = require('../../core/twilio.helper');
const {
    HASURA_INSERT_LOGIN_ATTEMPT,
    HASURA_IP_CHECK,
    HASURA_GET_LOGIN_ATTEMPTS,
    HASURA_INSERT_BLOCKED_IP,
    HASURA_IP_AND_LOGIN_ATTEMPT_CHECK,
} = require('../../core/hasura-queries');
// const bcrypt = require('bcryptjs');
// const jwt = require('jsonwebtoken');

const HASURA_LOGIN_OPERATION = `
query($phoneNumber:numeric!) {
  users(where: { contact: {_eq: $phoneNumber}}){
    id
    contact
    primaryEmail
    username
  }
}
`;

const HASURA_SIGNUP_OPERATION = `
mutation ($phoneNumber: numeric!) {
  insert_users_one(object: {
    contact: $phoneNumber,
  }) {
    id
    contact
  }
}
`;

const HASURA_UPDATE_USER = `
mutation ($phoneNumber: numeric!, $otpExpireTime: timestamp! $otp: numeric!) {
  update_users(where: {
    contact: {_eq: $phoneNumber}}, 
    _set: {
    otpExpireTime: $otpExpireTime, otp: $otp}) {
    returning {
      id
    }
  }
}
`;

// execute the parent operation in Hasura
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

const loginExecute = async (variables, reqHeaders) => {
    const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
        method: 'POST',
        headers: reqHeaders || {},
        body: JSON.stringify({
            query: HASURA_LOGIN_OPERATION,
            variables,
        }),
    });
    const data = await fetchResponse.json();
    // console.log('DEBUG: ', data);
    return data;
};

const signupExecute = async (variables, reqHeaders) => {
    const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
        method: 'POST',
        headers: reqHeaders || {},
        body: JSON.stringify({
            query: HASURA_SIGNUP_OPERATION,
            variables,
        }),
    });
    const data = await fetchResponse.json();
    return data;
};

const updateUser = async (variables, reqHeaders) => {
    const fetchResponse = await fetch('http://localhost:8080/v1/graphql', {
        method: 'POST',
        headers: reqHeaders || {},
        body: JSON.stringify({
            query: HASURA_UPDATE_USER,
            variables,
        }),
    });
    const data = await fetchResponse.json();
    return data;
};

function generateVerificationCode() {
    return Math.floor(10000 + Math.random() * 89999);
}

async function twilioMessage(user, token) {
    const msg = 'Your verification code for Jatie Vip is ' + token;
    return await twilio.sendMessage(user, msg);
}

// Login

router.post('/login', async (req, res) => {
    try {
        const { phoneNumber } = req.body;
        const ipAddress =
            req.headers['X-Forwarded-For'] ||
            req.headers['x-forwarded-for'] ||
            (req.socket ? req.socket.remoteAddress : null);

        // Check if the ip address is already in blocked_ip list
        const ipAndLoginAttemptCheck = await execute(
            HASURA_IP_AND_LOGIN_ATTEMPT_CHECK,
            {
                ipAddress,
            }
        );

        const ipExist = ipAndLoginAttemptCheck.data.blockedIP.length;

        if (ipExist > 0) {
            return res.status(400).send({ message: 'Please update your app!' });
        }

        // const loginAttemptsData = await execute(HASURA_GET_LOGIN_ATTEMPTS, {
        //     ipAddress,
        // });
        const didLogin = ipAndLoginAttemptCheck.data.loginAttempt.length;

        if (didLogin > 0) {
            const lastLoginAttemptTime =
                ipAndLoginAttemptCheck.data.loginAttempt[0].created_at;
            const currentTime = new Date();
            const prevLoginTime = new Date(lastLoginAttemptTime);

            const seconds = (currentTime - prevLoginTime) / 1000;
            if (seconds < 30) {
                await execute(HASURA_INSERT_BLOCKED_IP, {
                    ipAddress,
                });
                return res.status(400).json({
                    message: 'Please update your app!',
                });
            }
        }

        // Add to login attempt
        if (ipAddress != '::1') {
            await execute(HASURA_INSERT_LOGIN_ATTEMPT, {
                ipAddress,
            });
        }

        if (
            phoneNumber.toString().startsWith('+994') ||
            phoneNumber.toString().startsWith('+970') ||
            phoneNumber.toString().startsWith('+234') ||
            phoneNumber.toString().startsWith('+972') ||
            phoneNumber.toString().startsWith('+968') ||
            phoneNumber.toString().startsWith('+947') ||
            phoneNumber.toString().startsWith('+4474') ||
            phoneNumber.toString().startsWith('+291')
        ) {
            // Send them false error so that they don't know that they're being blocked!!!
            // console.log('---- ATTACK REMOTE ----');

            // return res.send(true);
            return res.status(400).json({
                message: 'Please update your app!',
            });
        }

        // run some business logic
        let otp = generateVerificationCode();
        const currentTime = new Date();
        const tokenExpiration = parseInt(process.env.TOKEN_EXPIRATION) || 125;
        let otpExpire = currentTime.setSeconds(
            currentTime.getSeconds() + tokenExpiration
        );

        // used hard coded number instead of process.env.REVIEWER_CONTACT_NUMBER
        if (phoneNumber === '+18181828211') {
            otp = process.env.REVIEWER_OTP;
            otpExpire = process.env.REVIEWER_TOKEN_EXPIRE_TIME;
        }

        if (phoneNumber === '+15863299346') {
            otp = 11111;
            otpExpire =
                process.env.REVIEWER_TOKEN_EXPIRE_TIME ||
                '2025-03-09 04:42:18.477';
        }
        if (phoneNumber === '+18181828210') {
            otp = 11100;
            otpExpire =
                process.env.REVIEWER_TOKEN_EXPIRE_TIME ||
                '2025-03-09 04:42:18.477';
        }
        if (phoneNumber === '+918568808287') {
            otp = 11111;
            otpExpire =
                process.env.REVIEWER_TOKEN_EXPIRE_TIME ||
                '2025-03-09 04:42:18.477';
        }
        if (phoneNumber === '+447977471726') {
            otp = 10101;
            otpExpire =
                process.env.REVIEWER_TOKEN_EXPIRE_TIME ||
                '2025-03-09 04:42:18.477';
        }
        if (phoneNumber != process.env.REVIEWER_CONTACT_NUMBER) {
            await twilioMessage(phoneNumber, otp);
        }
        // execute the Hasura operation
        const { data, errors } = await loginExecute({ phoneNumber });
        let user = data.users;

        if (errors) {
            return res.status(400).json({
                message: errors.message,
            });
        }

        let isregistered = false;

        if (user.length > 0) {
            if (user[0].primaryEmail && user[0].username) {
                isregistered = true;
            }
        }

        if (user.length === 0) {
            // if (sendMessae) {
            //   return res.status(400).json({
            //     message: sendMessae,
            //   });
            // }
            const { data, errors } = await signupExecute({ phoneNumber });
            user = data.insert_users_one;
            if (errors) {
                return res.status(400).json({
                    message: errors.message,
                });
            }
        }

        let otpExpireTime = new Date(otpExpire);
        const { result, error } = await updateUser({
            phoneNumber,
            otp,
            otpExpireTime,
        });
        // if Hasura operation errors, then throw error
        if (error) {
            return res.status(400).json({
                message: errors.message,
            });
        }

        // success

        return res.status(200).json({
            id: Array.isArray(user) ? user[0].id : user.id,
            isregistered: isregistered,
        });
    } catch (error) {
        return res.json({
            error: error.message,
        });
    }
});

router.post('/test', async (req, res) => {
    // res.send('Well done!');
    return res.status(200).json({
        message: 'well done',
    });
});

module.exports = router;
