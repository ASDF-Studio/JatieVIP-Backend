require("dotenv").config();
const Stripe = require("stripe");

const stripe = new Stripe(
  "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"
);

const createStripeUser = async ({ name, phone, email, jattieUserId }) => {
  // const testClock = await stripe.testHelpers.testClocks.create({
  //   frozen_time: Math.floor(Date.now() / 1000),
  //   name: "Test",
  // });

  return stripe.customers.create({
    email,
    name,
    phone,
    metadata: {
      jattieUserId,
    },
    // ...(testClock && {
    //   test_clock: testClock.id,
    // }),
  });
};

const createStripeSesion = async ({
  customerId,
  productName,
  withTrial = false,
}) =>
  stripe.checkout.sessions.create({
    success_url: "https://users.jatievip.com/dashboard",
    cancel_url: "https://users.jatievip.com",
    mode: "subscription",
    customer: customerId,
    // billing_address_collection: 'required',
    line_items: [
      {
        price: productName,
        quantity: 1,
      },
    ],
    ...(withTrial && {
      subscription_data: {
        trial_period_days: 7,
      },
    }),
  });

const cancelUserSubscription = ({ susbscriptionId, endAtThePeriod }) => {
  return stripe.subscriptions.update(susbscriptionId, {
    cancel_at_period_end: endAtThePeriod,
  });
};

const getCustomerStripeSubscription = async ({ susbscriptionId }) => {
  return stripe.subscriptions.retrieve(susbscriptionId);
};

const getUpcomingInvoice = ({ susbscriptionId }) => {
  return stripe.invoices.retrieveUpcoming({
    subscription: susbscriptionId,
  });
};

const getListInvoice = ({ susbscriptionId, startingAfter = null }) => {
  return stripe.invoices.list({
    subscription: susbscriptionId,
    limit: 3,
    status: "paid",
    ...(startingAfter && {
      starting_after: startingAfter,
    }),
  });
};

const createSchedule = async ({ currentSubscription, productId }) => {
  const schedule = await stripe.subscriptionSchedules.create({
    from_subscription: currentSubscription.id,
  });

  const updatedSchedulesSub = await stripe.subscriptionSchedules.update(
    schedule.id,
    {
      phases: [
        {
          proration_behavior: "none",
          start_date: currentSubscription.current_period_start,
          end_date: currentSubscription.current_period_end,
          items: [
            {
              price: currentSubscription.items.data[0].price.id,
            },
          ],
        },
        {
          proration_behavior: "none",
          start_date: currentSubscription.current_period_end,
          items: [
            {
              price: productId,
            },
          ],
        },
      ],
      expand: ["subscription.schedule"],
    }
  );
  return updatedSchedulesSub.subscription;
};

const updateSubscription = ({ currentSub, productId }) => {
  return stripe.subscriptions.update(currentSub.id, {
    payment_behavior: "error_if_incomplete",
    proration_behavior: "none",
    items: [
      {
        quantity: 1,
        id: currentSub.items.data[0].id,
        deleted: true,
      },
      {
        quantity: 1,
        price: productId,
      },
    ],
    off_session: true,
  });
};

const releaseSchedule = ({ subScheduleId }) => {
  return stripe.subscriptionSchedules.release(subScheduleId, {
    preserve_cancel_date: true,
  });
};

module.exports = {
  createStripeUser,
  createStripeSesion,
  cancelUserSubscription,
  getCustomerStripeSubscription,
  getUpcomingInvoice,
  getListInvoice,
  createSchedule,
  releaseSchedule,
  updateSubscription,
};
