const express = require('express');
const router = express.Router();
const imageUpload = require('./auth/imageupload');
const loginRoute = require('./auth/login');
const getUsername = require('./auth/getusername');
const verifyOTP = require('./auth/verifyotp');
const updateUser = require('./auth/updateuser');

router.use(
  '/auth',
  loginRoute,
  imageUpload,
  getUsername,
  verifyOTP,
  updateUser
);

module.exports = router;
