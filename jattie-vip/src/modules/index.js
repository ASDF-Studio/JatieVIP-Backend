const express = require('express');
const router = express.Router();
const imageUpload = require('./auth/imageupload');
const loginRoute = require('./auth/login');
const getUsername = require('./auth/getusername');
const verifyOTP = require('./auth/verifyotp');
const updateUser = require('./auth/updateuser');
const newsfeedRoute = require('./newsfeed/newsfeed');

router.use(
  '/auth',
  loginRoute,
  imageUpload,
  getUsername,
  verifyOTP,
  updateUser
);

router.use('/newsfeed', newsfeedRoute);

module.exports = router;
