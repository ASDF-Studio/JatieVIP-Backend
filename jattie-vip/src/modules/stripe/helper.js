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
  month: "price_1NnjNiGp4Ud4v7XQMExp3bDl",
  year: "price_1NnjNVGp4Ud4v7XQzdyAZpP3",
};

module.exports = {
  checkProductAndReturnId,
  createSubscriptionOnUser,
  deleteSubscriptionFromUser,
  products,
};
