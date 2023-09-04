const express = require("express");
const router = express.Router();
const imageUpload = require("./auth/imageupload");
const loginRoute = require("./auth/login");
const getUsername = require("./auth/getusername");
const verifyOTP = require("./auth/verifyotp");
const updateUser = require("./auth/updateuser");
const postRoute = require("./post/post");
const userRoute = require("./user/user");
const giveawayRoute = require("./giveaway/giveaway");
const exclusiveRoute = require("./exclusive/exclusive");
const vipRoute = require("./vip/vip");
const getEmail = require("./auth/getEmail");
const getUserId = require("./auth/getUserId");
const stripeRoute = require("./stripe");
const stripeWebhook = require("./stripe/webhook");

router.use(
  "/auth",
  loginRoute,
  imageUpload,
  getUsername,
  verifyOTP,
  updateUser,
  getEmail,
  getUserId
);

router.use("/post", postRoute);
router.use("/user", userRoute);
router.use("/giveaway", giveawayRoute);
router.use("/exclusive", exclusiveRoute);
router.use("/vip", vipRoute);
router.use("/stripe", stripeRoute, stripeWebhook);

module.exports = router;
