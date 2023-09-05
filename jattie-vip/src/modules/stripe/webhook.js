const stripe = require("stripe")("sk_test_51I6PtEGp4Ud4v7XQDSbsW1MAZOtwLCfkirvMULzMatAUru8FO78A2IbKDEPOj2oKyvg0ZIeH1tdXQFJf9HvOcWX600CbiTOSoE");
const endpointSecret = "whsec_2KvIuO9DzaZhmFUsduLBC8U2fVQM5BQQ";
const express = require("express");
const bodyParser = require("body-parser");
const {
  createSubscriptionOnUser,
  deleteSubscriptionFromUser,
} = require("./helper");

const router = express.Router();

router.post(
  "/webhook",
  bodyParser.raw({ type: "application/json" }),
  async (request, response) => {
    console.log("event recieved =============== \n");
    let event = request.body;
    // Only verify the event if you have an endpoint secret defined.
    // Otherwise use the basic event deserialized with JSON.parse
    if (endpointSecret) {
      // Get the signature sent by Stripe
      const signature = request.headers["stripe-signature"];
      try {
        event = stripe.webhooks.constructEvent(
          request.body,
          signature,
          endpointSecret
        );
      } catch (err) {
        console.log(`⚠️  Webhook signature verification failed.`, err.message);
        return response.sendStatus(400);
      }
    }

    // Handle the event

    if (event.type === "customer.subscription.created") {
      const subscription = event.data.object;
      const customerId = subscription.customer;

      const {
        trial_end,
        trial_start,
        plan,
        current_period_end,
        current_period_start,
        id,
      } = subscription;
      const { metadata } = await stripe.customers.retrieve(customerId);
      const jatieUserId = metadata?.jattieUserId;

      if (subscription.status === "trialing") {
        await createSubscriptionOnUser({
          transactionId: id,
          currentSubPackage: plan?.id,
          purchaseDate: trial_start * 1000,
          expiryDate: trial_end * 1000,
          userId: jatieUserId,
        });
      }
      if (subscription.status === "active") {
        await createSubscriptionOnUser({
          transactionId: id,
          currentSubPackage: plan?.id,
          purchaseDate: current_period_start * 1000,
          expiryDate: current_period_end * 1000,
          userId: jatieUserId,
        });
      }
    }

    if (event.type === "customer.subscription.updated") {
      const subscription = event.data.object;
      const customerId = subscription.customer;
      const { metadata } = await stripe.customers.retrieve(customerId);
      const jatieUserId = metadata?.jattieUserId;
      const subscriptionId = metadata?.subscriptionId;

      const previousvalues = event.data.previous_attributes;

      const {
        current_period_end,
        current_period_start,
        plan,
        id,
        latest_invoice,
      } = subscription;

      if (previousvalues?.cancel_at !== undefined) {
        console.log(
          "subscription canceled or reactivated at end of the current period"
        );
        response.send({ received: true });

        return;
      }

      if (previousvalues?.schedule !== undefined) {
        console.log("schedule created or deleted");
        response.send({ received: true });

        return;
      }

      if (subscription.status === "active" && !isEmpty(previousvalues.plan)) {
        if (subscriptionId) {
          await deleteSubscriptionFromUser(subscriptionId);
        }

        const { data, error } = await createSubscriptionOnUser({
          transactionId: latest_invoice,
          currentSubPackage: plan?.id,
          purchaseDate: current_period_start * 1000,
          expiryDate: current_period_end * 1000,
          userId: jatieUserId,
          subscriptionId: id,
        });

        await stripe.customers.update(customerId, {
          metadata: {
            subscriptionId: error ? null : data.insert_subscription_one.id,
          },
        });

        response.send({
          received: true,
        });

        return;
      }

      if (
        subscription.status === "active" &&
        previousvalues?.current_period_end &&
        previousvalues?.current_period_start &&
        previousvalues?.latest_invoice
      ) {
        if (subscriptionId) {
          console.log("subscriptino id");
          await deleteSubscriptionFromUser(subscriptionId);
        }

        const { data, error } = await createSubscriptionOnUser({
          transactionId: latest_invoice,
          currentSubPackage: plan?.id,
          purchaseDate: current_period_start * 1000,
          expiryDate: current_period_end * 1000,
          userId: jatieUserId,
          subscriptionId: id,
        });

        await stripe.customers.update(customerId, {
          metadata: {
            subscriptionId: error ? null : data.insert_subscription_one.id,
          },
        });

        response.send({
          received: true,
        });

        return;
      }

      if (subscription.status === "active" && previousvalues?.status) {
        if (subscriptionId) {
          await deleteSubscriptionFromUser(subscriptionId);
        }

        const { data, error } = await createSubscriptionOnUser({
          transactionId: latest_invoice,
          currentSubPackage: plan?.id,
          purchaseDate: current_period_start * 1000,
          expiryDate: current_period_end * 1000,
          userId: jatieUserId,
          subscriptionId: id,
        });

        await stripe.customers.update(customerId, {
          metadata: {
            subscriptionId: error ? null : data.insert_subscription_one.id,
          },
        });

        response.send({
          received: true,
        });

        return;
      }
    }

    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object;
      const customerId = subscription.customer;
      const { metadata } = await stripe.customers.retrieve(customerId);
      const jatieUserId = metadata?.jattieUserId;
      const subscriptionId = metadata?.subscriptionId;

      if (subscription.status === "canceled") {
        if (subscriptionId) {
          await deleteSubscriptionFromUser(subscriptionId);
        } else {
          response.status(404).send({
            recieved: true,
            error: `user mobile subscription not found ${jatieUserId}`,
          });

          return;
        }

        await stripe.customers.update(customerId, {
          metadata: {
            subscriptionId: null,
          },
        });
      }
    }

    // Return a 200 response to acknowledge receipt of the event
    response.send();
  }
);

module.exports = router;
