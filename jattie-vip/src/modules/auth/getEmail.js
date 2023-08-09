const fetch = require("node-fetch");
const router = require("express").Router();

const HASURA_OPERATION = `
query MyQuery ($primaryEmail:String!) {
  users(where: {primaryEmail: {_eq: $primaryEmail}}) {
    primaryEmail
  }
}
`;

// execute the parent operation in Hasura
const execute = async (variables) => {
  const fetchResponse = await fetch("http://localhost:8080/v1/graphql", {
    method: "POST",
    body: JSON.stringify({
      query: HASURA_OPERATION,
      variables,
    }),
  });
  const data = await fetchResponse.json();
  // console.log('DEBUG: ', data);
  return data;
};

// Check Username
router.post("/getEmail", async (req, res) => {
  try {
    // get request input
    const { primaryEmail } = req.body;

    // run some business logic

    // execute the Hasura operation
    const { data, errors } = await execute({ primaryEmail });

    // if Hasura operation errors, then throw error
    //   if (errors) {
    //     return res.status(400).json(errors[0])
    //   }

    if (data.users.length !== 0) {
      return res.status(223).json({
        status: false,
        message:
          "Sorry, this email is already registred, please use another one.",
      });
    }
    // success
    return res.status(200).json({
      status: true,
      message: "no email Found",
    });
  } catch (error) {
    return res.json({
      error: error.message,
    });
  }
});

module.exports = router;
