const { stripeProducts } = require("../../constants");
const {
  HASURA_VALIDATE_RECEIPT,
  execute,
  hasurade,
  HASURA_DELETE_SUBSCRIPTION,
} = require("./queries");
const { isEmpty } = require("lodash");

const checkProductAndReturnId = (productName) => {
  const productId = stripeProducts?.[productName]?.id;

  return productId;
};

const createSubscriptionOnUser = (stripeReceipt) =>
  execute(HASURA_VALIDATE_RECEIPT, stripeReceipt);

const deleteSubscriptionFromUser = async (id) =>
  execute(HASURA_DELETE_SUBSCRIPTION, {
    id,
  });

const products = {
  month: "price_1Nk2tTGp4Ud4v7XQlEXRyTBc",
  year: "price_1Nk2xzGp4Ud4v7XQSi2rtqkA",
};

module.exports = {
  checkProductAndReturnId,
  createSubscriptionOnUser,
  deleteSubscriptionFromUser,
  products,
};
