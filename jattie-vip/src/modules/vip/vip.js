require('dotenv').config();
const express = require('express');
const router = express.Router();
const fetch = require('node-fetch');
const config = require('../../core/config');
const appleReceiptVerify = require('node-apple-receipt-verify');
const { google } = require('googleapis');
const moment = require('moment');

appleReceiptVerify.config({
  secret: '6d527f077fae41f19d393440d0c61c7f',
  environment: ['sandbox'],
});

// fetch hasura quries
const {
  HASURA_VALIDATE_RECEIPT,
  HASURA_UPDATE_USER_TYPE,
  HASURA_TRANSACTION_CHECK,
} = require('../../core/hasura-queries');

const multer = require('multer');

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Execution query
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

const auth = new google.auth.GoogleAuth({
  // keyFile: "jatie-vip-394614-3226bbba5471.json",
  credentials: {
    client_id: '101487483533109004947',
    client_email:
      'jatie-vip@pc-api-8671421098163592109-989.iam.gserviceaccount.com',
    private_key:
      '-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQDR48+dsj5cGw8P\nec2N9iVx4hXeDeh6Nu/6yJ0XkuBoOX4R0GocAUhuNUA7Cqfzo/hv+BjmWkxRPUhg\nfOQY5V/b9BrGtDdnPBAzf924lNQul0p1Hj9+7FXjLmGrn8VRfnc7Z+vvFRh7DaYM\njkx5prh8YXtoXi/NJ7icyhw53bEEDW5jO1NgLfqzczzz0ss2L6CTxbP6WRCOzQVx\nWAlw5OxoOw5IehzIXWFziPdGqotHL43mtHYX2UfQueJ7Qj/PHnCebAvsbd2+w1cw\nLg6Ut+uO0jLFrCsC+aUuS0nhDZXfnyCkSu8+ocBwzw1V/Co58t8CKzPzME97sqjS\nutunBx0LAgMBAAECggEADR5Z1d4HK2CX/C9wjpfwI5vhVZ2CIByah6hnhGRH8s7t\nHa+GG+jLBMBlTfHOwsBHGrbjorowHPL7BbTb2OAbsenu80535aCJoeTMqej7d7IG\nRsDn1q07RqJmgZo2p6JQHeSf7xor2COBQAJ0FM872eJWtHsQLjJDLEf7PahClFS/\n/tzyDzMfxnr2537tHR5TjQ1/hF6c53edXBAhusCE2H0bj6lYZp5muiNU2mwuxu1g\nYPBLjeMFTwt9iqr1uh+5prZPIvvOwQdH2J4krGlrITS1REVOUiR1SVBlP0qoCQhE\nGAPc7FIEVBEvvS+EoZiCzrYMg2Y6lHzYYqA/mdaaKQKBgQDsxxfC9fQaiN9DXUK4\ne41nnBSi65VnAPO5Hn4D9Bl+Rkovs5Z9A9d9CJXjMIJ/wsMybKWNL9hMmE3HaVKX\na46z94rpbJF5paGk3kHwT1ZHafHtYxSoMQk9SDI1AIzeY4rSWIlK6Kdxe+o6H2fh\ncXiWlzCoUjxacj7Rp3HfbgS0lwKBgQDi7eniYHpC9hJlDdrk10rSjIGe7xuUEzwh\nDvMCGEvpXRQTvlFm/2hSdCU6AASL93VDRVGWlh80g3TH+gshuk3REtOesAZHxbVi\nevIsvFHiE7ZH8uYlK++d2RGIynW7/c3dKKxfMLVVcESlHgB6XG/CGRqq1jEEmpgF\njMQHDeLlrQKBgQDZIX490BSpHKk4+lYMHWlAAVa/TLC2Q549PaQr9fZG4Sh49ARl\n4lcDFxN0wvB5Pt6H6DAs+Bovq19wJbqSlxTHHpNpmaESX/yK1zK6r9acKKCto7W2\nwzkI1KMODdIgwkH0wTIt2opqvErAQDqf99Gwrzb0tG0aODg5RIddcGOqQwKBgFky\natwwT95CGrjd2UxZ028vC0QNeCmb5eaYmawZIL15eIrKI/T4L2k5fehuWVsqyUzH\n0mn+WAWsJhr0jauUL0IexE97oPxVGha7fLVY0FasqNlfAFdcDbNdvyalbeGWwXRM\nqHRCEQSkPFcqk8WEz+jbNUAxMNM+cMK9sc+UBbuBAoGAfhX09CY9MqvMi3gV8yky\nGIiLQg6XnQQIAmZ2GkqI4xBFf/qWG6tCy+zFU8LtmHzjRBn3oOzaYSneYv/Iygub\nwBxloXqcOJPf4JzzqTNJlN5a0WpD6zCoxoRBaKo5X9uB3Up0c6UeQ3LT2qU+oc5m\nJLPeinbwEV6nU/e5GWTpxfI=\n-----END PRIVATE KEY-----\n',
  },
  scopes: ['https://www.googleapis.com/auth/androidpublisher'],
});

router.post('/receipt_validation', async (req, res) => {
  const { userId, receipt, platform } = req.body;

  if (receipt === '' || receipt === ' ') {
    return res.status(400).json({
      status: 'Invalid Receipt',
    });
  }

  if (isAdmin(userId)) {
    return res.status(200).json({
      message: 'This user is does not have permission',
    });
  }

  if (platform === 'ios') {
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
              message: 'Invalid Receipt',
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
              message: 'Invalid Receipt',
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
                  'Can not purchase from same Apple ID. Try different one or purchase through Stripe.',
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
            message: 'Valid Receipt',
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
  } else if (platform === 'android') {
    const parsedReceipt = JSON.parse(receipt);
    const { packageName, productId, purchaseToken } = parsedReceipt;

    try {
      const validatedReceipt = await google
        .androidpublisher('v3')
        .purchases.subscriptions.get({
          packageName,
          token: purchaseToken,
          auth: auth,
          subscriptionId: productId,
        });

      const { startTimeMillis, expiryTimeMillis, paymentState, orderId } =
        validatedReceipt.data;

      console.log(validatedReceipt.data);

      let queryName = HASURA_VALIDATE_RECEIPT;
      const currentSubPackage = productId;
      const purchaseDate = startTimeMillis;
      const expiryDate = expiryTimeMillis;
      const transactionId = orderId;
      const expiryDateCheck = expiryDate - Date.now();

      if (Math.sign(expiryDateCheck) === -1 || paymentState !== 1) {
        return res.status(400).json({
          key: 1,
          status: false,
          message: 'Invalid Receipt',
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
              'Can not purchase from same play store account. Try different one or purchase through Stripe.',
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
        message: 'Valid Receipt',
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
  } else if (platform === 'admin') {
    // let queryName = HASURA_VALIDATE_RECEIPT;
    // const currentSubPackage = receipt;
    // const purchaseDate = Date.now();
    // const transactionId = null;
    // let expiryDate = new Date().setDate(new Date().getDate() + 7);
    // if (receipt === '14d') {
    //   expiryDate = new Date().setDate(new Date().getDate() + 14);
    // } else if (receipt === '30d') {
    //   expiryDate = new Date().setMonth(new Date().getMonth() + 1);
    // } else if (receipt === '3m') {
    //   expiryDate = new Date().setMonth(new Date().getMonth() + 3);
    // } else if (receipt === '6m') {
    //   expiryDate = new Date().setMonth(new Date().getMonth() + 6);
    // } else if (receipt === '9m') {
    //   expiryDate = new Date().setMonth(new Date().getMonth() + 9);
    // } else if (receipt === '1y') {
    //   expiryDate = new Date().setFullYear(new Date().getFullYear() + 1);
    // } else if (receipt === 'forever') {
    //   expiryDate = new Date().setFullYear(new Date().getFullYear() + 10);
    // }

    // // execute the Hasura operation
    // const { data, error } = await execute(queryName, {
    //   currentSubPackage,
    //   purchaseDate,
    //   expiryDate,
    //   userId,
    //   transactionId,
    // });
    // // if Hasura operation errors, then throw error
    // if (error) {
    //   return res.status(400).json({
    //     message: error.message,
    //   });
    // }

    // const isVIP = true;

    // // execute the Hasura operation
    // await execute(HASURA_UPDATE_USER_TYPE, {
    //   userId,
    //   isVIP,
    // });

    // // success
    // const subscriptionData = data.insert_subscription_one;
    // const transactionData = data.insert_transaction_one;

    // return res.status(200).json({
    //   key: 4,
    //   status: true,
    //   message: 'Valid Receipt',
    //   data: {
    //     subscriptionData: subscriptionData,
    //     transactionData: transactionData,
    //   },
    // });

    return res.status(200).json({
      status: 'Admin In-progress',
    });
  } else if (platform === 'stripe') {
    return res.status(200).json({
      status: 'Stripe In-progress',
    });
  }
});

router.post('/update_user_type', async (req, res) => {
  try {
    const { userId, isVIP } = req.body;

    if (isAdmin(userId)) {
      return res.status(200).json({
        message: 'Can not change admin user type',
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
      status: 'User updated',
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
