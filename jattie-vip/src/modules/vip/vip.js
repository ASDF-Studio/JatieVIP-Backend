require("dotenv").config();
const express = require("express");
const router = express.Router();
const fetch = require("node-fetch");
const config = require("../../core/config");
const appleReceiptVerify = require("node-apple-receipt-verify");
const { google } = require("googleapis");
const moment = require("moment");

appleReceiptVerify.config({
  secret: "6d527f077fae41f19d393440d0c61c7f",
  environment: ["sandbox"],
});

// fetch hasura quries
const {
  HASURA_VALIDATE_RECEIPT,
  HASURA_UPDATE_USER_TYPE,
  HASURA_TRANSACTION_CHECK,
} = require("../../core/hasura-queries");

const multer = require("multer");

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Execution query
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

const auth = new google.auth.GoogleAuth({
  keyFile: "jatie-vip-394614-3226bbba5471.json",
  scopes: ["https://www.googleapis.com/auth/androidpublisher"],
});

router.post("/receipt_validation", async (req, res) => {
  const { userId, receipt, platform } = req.body;

  if (receipt === "" || receipt === " ") {
    return res.status(400).json({
      status: "Invalid Receipt",
    });
  }

  if (isAdmin(userId)) {
    return res.status(200).json({
      message: "This user is does not have permission",
    });
  }

  if (platform === "ios") {
    // if platform is iOS

    try {
      appleReceiptVerify.validate(
        {
          receipt: receipt,
        },
        async (err, products) => {
          if (err) {
            return err.message;
          }

          if (products.length === 0) {
            return res.status(400).json({
              key: 1,
              status: false,
              message: "Invalid Receipt",
            });
          }

          let queryName = HASURA_VALIDATE_RECEIPT;

          const currentSubPackage = products[0].productId;
          const purchaseDate = products[0].purchaseDate;
          const expiryDate = products[0].expirationDate;
          const transactionId = products[0].transactionId;

          const expiryDateCheck = new Date(expiryDate) - Date.now();

          if (Math.sign(expiryDateCheck) === -1) {
            return res.status(400).json({
              key: 1,
              status: false,
              message: "Invalid Receipt",
            });
          }

          const existingTransaction = await execute(HASURA_TRANSACTION_CHECK, {
            transactionId,
          }).catch((error) => {
            return res.status(400).json({
              message: error.message,
            });
          });
          const checkTransaction = existingTransaction.data.transaction.length;
          if (checkTransaction > 0) {
            const userIdFound = existingTransaction.data.transaction[0].userId;

            if (userIdFound != userId) {
              return res.status(400).json({
                key: 2,
                status: false,
                message:
                  "Can not purchase from same Apple ID. Try different one or purchase through Stripe.",
              });
            }

            if (userIdFound === userId) {
              const subscriptionDetails =
                existingTransaction.data.transaction[0].user.subscriptions[0];
              const subscriptionData = {
                id: subscriptionDetails.id,
                userId: subscriptionDetails.userId,
                currentSubPackage: subscriptionDetails.currentSubPackage,
                purchaseDate: subscriptionDetails.purchaseDate,
                expiryDate: subscriptionDetails.expiryDate,
              };

              const transactionDetails =
                existingTransaction.data.transaction[0];

              const transactionData = {
                id: transactionDetails.id,
                userId: transactionDetails.userId,
                transactionId: transactionDetails.transactionId,
                created_at: transactionDetails.created_at,
                updated_at: transactionDetails.updated_at,
              };
              return res.status(200).json({
                key: 3,
                status: true,
                data: {
                  subscriptionData: subscriptionData,
                  transactionData: transactionData,
                },
              });
            }
          }

          // execute the Hasura operation
          const { data, error } = await execute(queryName, {
            currentSubPackage,
            purchaseDate,
            expiryDate,
            userId,
            transactionId,
          });
          // if Hasura operation errors, then throw error
          if (error) {
            return res.status(400).json({
              message: error.message,
            });
          }

          const isVIP = true;

          // execute the Hasura operation
          await execute(HASURA_UPDATE_USER_TYPE, {
            userId,
            isVIP,
          });

          // success
          const subscriptionData = data.insert_subscription_one;
          const transactionData = data.insert_transaction_one;

          return res.status(200).json({
            key: 4,
            status: true,
            message: "Valid Receipt",
            data: {
              subscriptionData: subscriptionData,
              transactionData: transactionData,
            },
          });
        }
      );
    } catch (e) {
      if (e instanceof appleReceiptVerify.EmptyError) {
        return res.json({
          error: e.message,
        });
      } else if (e instanceof appleReceiptVerify.ServiceUnavailableError) {
        return res.json({
          error: e.message,
        });
      }
      return res.json({
        error: e.message,
      });
    }
  }
  if (platform === "android") {
    const parsedReceipt = JSON.parse(receipt);
    const { orderId, packageName, productId, purchaseToken } = parsedReceipt;

    try {
      // const res = await google
      // .androidpublisher("v3")
      // .purchases.subscriptions.get({
      //   packageName,
      //   subscriptionId: productId,
      //   token: purchaseToken,
      //   auth: auth,
      // });

      const timeStampNow = moment().unix();

      const response = {
        startTimeMillis: timeStampNow,
        expiryTimeMillis: timeStampNow + 300,
        autoRenewing: true,
        orderId: orderId,
        linkedPurchaseToken: purchaseToken,
        // "acknowledgementState": integer,
      };

      let queryName = HASURA_VALIDATE_RECEIPT;
      const currentSubPackage = productId;
      const purchaseDate = response.startTimeMillis;
      const expiryDate = response.expiryTimeMillis;
      const transactionId = response.orderId;
      const expiryDateCheck = expiryDate - moment().unix();

      if (Math.sign(expiryDateCheck) === -1) {
        return res.status(400).json({
          key: 1,
          status: false,
          message: "Invalid Receipt",
        });
      }

      const existingTransaction = await execute(HASURA_TRANSACTION_CHECK, {
        transactionId,
      }).catch((error) => {
        return res.status(400).json({
          message: error.message,
        });
      });

      const checkTransaction = existingTransaction.data.transaction.length;

      if (checkTransaction > 0) {
        const userIdFound = existingTransaction.data.transaction[0].userId;

        if (userIdFound != userId) {
          return res.status(400).json({
            key: 2,
            status: false,
            message:
              "Can not purchase from same play store account. Try different one or purchase through Stripe.",
          });
        }

        if (userIdFound === userId) {
          const subscriptionDetails =
            existingTransaction.data.transaction[0].user.subscriptions[0];
          const subscriptionData = {
            id: subscriptionDetails.id,
            userId: subscriptionDetails.userId,
            currentSubPackage: subscriptionDetails.currentSubPackage,
            purchaseDate: subscriptionDetails.purchaseDate,
            expiryDate: subscriptionDetails.expiryDate,
          };

          const transactionDetails = existingTransaction.data.transaction[0];

          const transactionData = {
            id: transactionDetails.id,
            userId: transactionDetails.userId,
            transactionId: transactionDetails.transactionId,
            created_at: transactionDetails.created_at,
            updated_at: transactionDetails.updated_at,
          };
          return res.status(200).json({
            key: 3,
            status: true,
            data: {
              subscriptionData: subscriptionData,
              transactionData: transactionData,
            },
          });
        }
      }

      const { data, error } = await execute(queryName, {
        currentSubPackage,
        purchaseDate,
        expiryDate,
        userId,
        transactionId,
      });
      // if Hasura operation errors, then throw error
      if (error) {
        return res.status(400).json({
          message: error.message,
        });
      }

      // execute the Hasura operation
      await execute(HASURA_UPDATE_USER_TYPE, {
        userId,
        isVIP: true,
      });

      // success
      const subscriptionData = data.insert_subscription_one;
      const transactionData = data.insert_transaction_one;

      return res.status(200).json({
        key: 4,
        status: true,
        message: "Valid Receipt",
        data: {
          subscriptionData: subscriptionData,
          transactionData: transactionData,
        },
      });
    } catch (e) {
      return res.json({
        error: e.message,
      });
    }
  }
});

router.post("/update_user_type", async (req, res) => {
  try {
    const { userId, isVIP } = req.body;

    if (isAdmin(userId)) {
      return res.status(200).json({
        message: "Can not change admin user type",
      });
    }

    let queryName = HASURA_UPDATE_USER_TYPE;

    // execute the Hasura operation
    const { data, error } = await execute(queryName, {
      userId,
      isVIP,
    });
    // if Hasura operation errors, then throw error
    if (error) {
      return res.status(400).json({
        message: error.message,
      });
    }

    // success
    const userData = data.update_users_by_pk;

    return res.status(200).json({
      status: "User updated",
      data: userData,
    });
  } catch (e) {
    return res.json({
      error: e.message,
    });
  }
});

const isAdmin = (id) => {
  if (id === config.ADMIN_ID) {
    return true;
  }
  return false;
};

module.exports = router;
