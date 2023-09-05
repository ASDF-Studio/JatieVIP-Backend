const fetch = require("node-fetch");

const execute = async (query, variables) => {
  const fetchResponse = await fetch("http://localhost:8080/v1/graphql", {
    method: "POST",
    headers: {},
    body: JSON.stringify({
      query: query,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  // console.log('DEBUG: ', data);
  return data;
};

const HASURA_UPDATE_USER = `
mutation ($stripeId: String!, $id: uuid!) {
  update_users(where: {id: {_eq: $id}}, _set: {stripe_user_id: $stripeId}) {
    returning {
      id
    }
  }
}
`;

const HASURA_VALIDATE_RECEIPT = `
mutation MyMutation (
  $currentSubPackage: String!, 
  $purchaseDate: bigint!,
  $expiryDate: bigint!,
  $userId: uuid!,
  $transactionId: String,
  $subscriptionId: String,
) {
  insert_subscription_one(object: {
    currentSubPackage: $currentSubPackage, 
    purchaseDate: $purchaseDate, 
    expiryDate: $expiryDate, 
    userId: $userId,
    stripe_subscription_id: $subscriptionId,
  }) {
    id
    userId
    currentSubPackage
    purchaseDate
    expiryDate
  }
  insert_transaction_one(object: {
    userId: $userId, 
    transactionId: $transactionId
  }) {
    id
    userId
    transactionId
    created_at
    updated_at
  }
}
`;

const HASURA_GET_USER_BY_ID = `
query GetUser($id: uuid!) {
    users(limit: 1, where: {id: {_eq: $id}}) {
      username
      fullName
      contact
      stripe_user_id
      primaryEmail
      subscriptions(limit: 1, order_by: {created_at: desc}) {
        expiryDate
        stripe_subscription_id
      }
    }
  }
`;

const HASURA_DELETE_SUBSCRIPTION = `
  mutation ($id: uuid!) {
    delete_subscription(where: {id: {_eq: $id}}) {
      returning {
        id
      }
    }
  }
`;

const HASURA_TRANSACTION_CHECK = `
query MyQuery ($transactionId: String!) {
  transaction(
    where: {
      transactionId: {_eq: $transactionId}
    }) {
    id
    userId
    transactionId
    created_at
    updated_at
    user {
      subscriptions(
        limit: 1, 
        order_by: {created_at: desc}
        ) {
        id
        userId
        currentSubPackage
        purchaseDate
        expiryDate
      }
    }
  }
}`;

module.exports = {
  execute,
  HASURA_GET_USER_BY_ID,
  HASURA_UPDATE_USER,
  HASURA_VALIDATE_RECEIPT,
  HASURA_DELETE_SUBSCRIPTION,
  HASURA_TRANSACTION_CHECK,
};
