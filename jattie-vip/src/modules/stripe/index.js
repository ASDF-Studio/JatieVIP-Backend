const express = require("express");
const { isEmpty } = require("lodash");
const router = express.Router();
const {
  execute,
  HASURA_GET_USER_BY_ID,
  HASURA_UPDATE_USER,
} = require("./queries");
const {
  createStripeUser,
  createStripeSesion,
  cancelUserSubscription,
  getCustomerStripeSubscription,
  getUpcomingInvoice,
  getListInvoice,
  createSchedule,
  releaseSchedule,
  updateSubscription,
} = require("./stripe");
const { checkProductAndReturnId, products } = require("./helper");

router.post("/create_session", async (req, res) => {
  const { userId, productName } = req.body || {};

  if (!userId) {
    res.status(400).json({
      status: false,
      message: "user not found",
    });

    return;
  }

  if (!productName) {
    res.status(400).json({
      status: false,
      message: "product not found",
    });

    return;
  }

  const selectedProductId = checkProductAndReturnId(productName);

  if (!selectedProductId) {
    res.status(400).json({
      status: false,
      message: "productId is not valid",
    });

    return;
  }

  const { data, errors } = await execute(HASURA_GET_USER_BY_ID, {
    id: userId,
  });

  if (!isEmpty(errors)) {
    return res.status(400).json({
      status: false,
      message: errors[0].message,
    });
  }

  const { users } = data;

  if (isEmpty(users)) {
    return res.status(404).json({
      status: false,
      message: "not found",
    });
  }
  const [user] = users;
  let stripeCustomer = user?.stripe_user_id;

  const { primaryEmail, username, contact, id } = user;

  if (!stripeCustomer) {
    try {
      const createUserResponse = await createStripeUser({
        email: primaryEmail,
        name: username,
        phone: contact,
        jattieUserId: userId,
      });

      console.log("stipre subscription ==== ");
      stripeCustomer = createUserResponse.id;

      await execute(HASURA_UPDATE_USER, {
        stripeId: stripeCustomer,
        id: userId,
      });
    } catch (err) {
      console.log(err);
      res.status(403).json({
        status: false,
        message: "stripe error",
      });

      return;
    }
  }

  try {
    const { url } = await createStripeSesion({
      customerId: stripeCustomer,
      productName: selectedProductId,
    });

    res.status(200).json({
      status: true,
      data: {
        url: url,
      },
    });

    return;
  } catch (err) {
    res.status(403).json({
      status: false,
      message: "stripe error",
    });

    return;
  }
});

router.post("/update", async (req, res) => {
  const { userId, endAtThePeriod } = req.body;

  if (!userId) {
    res.status(400).json({
      status: false,
      message: "user not found",
    });

    return;
  }

  const { data, errors } = await execute(HASURA_GET_USER_BY_ID, {
    id: userId,
  });

  const { users } = data || {};

  if (isEmpty(users)) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }
  const [user] = users;
  const { stripe_user_id, subscriptions } = user;

  if (!stripe_user_id || isEmpty(subscriptions)) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }

  const userSubscription = subscriptions[0];

  if (!userSubscription) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }

  if (
    userSubscription.expiryDate < Date.now() ||
    !userSubscription?.stripe_subscription_id
  ) {
    res.status(403).json({
      status: false,
      message: "invalid subscription",
    });

    return;
  }

  let stripeSubscription = null;

  try {
    stripeSubscription = await getCustomerStripeSubscription({
      susbscriptionId: userSubscription.stripe_subscription_id,
    });
  } catch (err) {
    res.status(400).json({
      status: false,
    });

    return;
  }

  if (!stripeSubscription) {
    res.status(404).json({
      status: false,
      message: "subscription not found",
    });

    return;
  }

  if (stripeSubscription?.schedule) {
    try {
      await releaseSchedule({
        subScheduleId: stripeSubscription.schedule,
      });
    } catch (err) {
      res.status(400).json({
        status: false,
        message: "subscription schedule error",
      });

      return;
    }
  }

  try {
    const updatedSubscroption = await cancelUserSubscription({
      susbscriptionId: userSubscription.stripe_subscription_id,
      endAtThePeriod,
    });

    res.status(200).json({
      status: true,
      data: updatedSubscroption,
    });
  } catch (err) {
    console.log("=============================   ", err);
    res.status(400).json({
      status: false,
    });
  }
});

router.post("/getInvoice", async (req, res) => {
  const { userId } = req.body;

  if (!userId) {
    res.status(400).json({
      status: false,
      message: "user not found",
    });

    return;
  }

  const { data, errors } = await execute(HASURA_GET_USER_BY_ID, {
    id: userId,
  });

  const { users } = data || {};

  if (isEmpty(users)) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }
  const [user] = users;
  const { subscriptions } = user;

  const userSubscription = subscriptions[0];

  if (!userSubscription) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }

  if (
    userSubscription.expiryDate < Date.now() ||
    !userSubscription?.stripe_subscription_id
  ) {
    res.status(403).json({
      status: false,
      message: "invalid subscription",
    });

    return;
  }

  try {
    const upcomingInvoice = await getUpcomingInvoice({
      susbscriptionId: userSubscription.stripe_subscription_id,
    });

    res.status(200).json({
      status: true,
      data: upcomingInvoice,
    });
  } catch (err) {
    res.status(400).json({
      status: false,
    });
  }
});

router.post("/getListInvoice", async (req, res) => {
  const { userId, startingAfter } = req.body;

  if (!userId) {
    res.status(400).json({
      status: false,
      message: "user not found",
    });

    return;
  }

  const { data, errors } = await execute(HASURA_GET_USER_BY_ID, {
    id: userId,
  });

  const { users } = data || {};

  if (isEmpty(users)) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }
  const [user] = users;
  const { subscriptions } = user;

  const userSubscription = subscriptions[0];

  if (!userSubscription) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }

  if (
    userSubscription.expiryDate < Date.now() ||
    !userSubscription?.stripe_subscription_id
  ) {
    res.status(403).json({
      status: false,
      message: "invalid subscription",
    });

    return;
  }

  try {
    const listInvoice = await getListInvoice({
      susbscriptionId: userSubscription.stripe_subscription_id,
      startingAfter: startingAfter === "" ? null : startingAfter,
    });

    res.status(200).json({
      status: true,
      data: listInvoice,
    });
  } catch (err) {
    res.status(400).json({
      status: false,
    });
  }
});

router.post("/user", async (req, res) => {
  const { userId } = req.body;

  if (!userId) {
    res.status(400).json({
      status: false,
      message: "user not found",
    });

    return;
  }

  const { data, errors } = await execute(HASURA_GET_USER_BY_ID, {
    id: userId,
  });

  const { users } = data || {};

  if (isEmpty(users)) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }
  const [user] = users;
  const { subscriptions } = user;

  const userSubscription = subscriptions[0];

  if (!userSubscription) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }

  if (
    userSubscription.expiryDate < Date.now() ||
    !userSubscription?.stripe_subscription_id
  ) {
    res.status(403).json({
      status: false,
      message: "invalid subscription",
    });

    return;
  }

  try {
    const stripeSubscription = await getCustomerStripeSubscription({
      susbscriptionId: userSubscription.stripe_subscription_id,
    });

    res.status(200).json({
      status: true,
      data: stripeSubscription,
    });
  } catch (err) {
    res.status(400).json({
      status: false,
    });
  }
});

router.post("/change", async (req, res) => {
  const { userId, changeProductId } = req.body;

  if (!userId) {
    res.status(400).json({
      status: false,
      message: "user not found",
    });

    return;
  }

  const { data, errors } = await execute(HASURA_GET_USER_BY_ID, {
    id: userId,
  });

  const { users } = data || {};

  if (isEmpty(users)) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }
  const [user] = users;
  const { subscriptions } = user;

  const userSubscription = subscriptions[0];

  if (!userSubscription) {
    res.status(404).json({
      status: false,
      message: "not found",
    });

    return;
  }

  if (
    userSubscription.expiryDate < Date.now() ||
    !userSubscription?.stripe_subscription_id
  ) {
    res.status(403).json({
      status: false,
      message: "invalid subscription",
    });

    return;
  }

  let stripeSubscription = null;

  try {
    stripeSubscription = await getCustomerStripeSubscription({
      susbscriptionId: userSubscription.stripe_subscription_id,
    });
  } catch (err) {
    res.status(400).json({
      status: false,
    });

    return;
  }

  if (!stripeSubscription) {
    res.status(404).json({
      status: false,
      message: "subscription not found",
    });

    return;
  }

  if (stripeSubscription?.schedule) {
    try {
      await releaseSchedule({
        subScheduleId: stripeSubscription.schedule,
      });
    } catch (err) {
      res.status(400).json({
        status: false,
        message: "subscription schedule error",
      });

      return;
    }
  }

  if (changeProductId === products.year) {
    try {
      const subscription = updateSubscription({
        productId: changeProductId,
        currentSub: stripeSubscription,
      });

      console.log(subscription);

      res.status(200).json({
        status: true,
        data: subscription,
      });
    } catch (err) {
      console.log(err);
      res.send(400).json({
        status: false,
        message: "subscirption update error",
      });
    }
  } else {
    try {
      const subscription = await createSchedule({
        currentSubscription: stripeSubscription,
        productId: changeProductId,
      });

      res.status(200).json({
        status: true,
        data: subscription,
      });
    } catch (err) {
      console.log(err);
      res.status(400).json({
        status: false,
        message: "pzda",
      });

      return;
    }
  }
});

module.exports = router;
