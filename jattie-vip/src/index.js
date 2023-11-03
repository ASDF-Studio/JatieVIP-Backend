const express = require("express");
const rateLimit = require("express-rate-limit");
const bodyParser = require("body-parser");
// const apiRoute = require('./modules/imageupload');
const apiRoutes = require("./modules/index");
const { schedulePosts, endGiveaway } = require("./core/schedule");
const cors = require("cors");
const requestIp = require("request-ip");

// const { pushNotification } = require('./core/push_notification_firebase');
// const schedule = require('node-schedule');

const app = express();

const PORT = process.env.PORT || 4005;

const parseJSON = bodyParser.json({ limit: "50mb" });

app.use(cors());

app.use(requestIp.mw());
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req, res) => {
    console.log("req ip ======== ", req.clientIp);
    return req.clientIp;
  },
});

app.use((req, res, next) => {
  if (req.path === "/api/stripe/webhook") {
    next();
  } else {
    parseJSON(req, res, next);
  }
});
// app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ limit: "50mb", extended: true }));

const scheduler = async () => {
  await schedulePosts();
  await endGiveaway();
};

scheduler();

app.post("/:route", (req, res) => {
  try {
    const handler = require(`./handlers/${req.params.route}`);
    if (!handler) {
      return res.status(404).json({
        message: `not found`,
      });
    }
    return handler(req, res);
  } catch (e) {
    console.error(e);
    return res.status(500).json({
      message: `unexpected error occured`,
    });
  }
});

app.get("/", function (req, res, next) {
  return res.status(200).send({
    msg: "everything is working fine.",
    host: req.get("host"),
  });
});

// app.use('/api', apiRoute);
app.use("/api/auth/login", limiter);
app.use("/api", apiRoutes);

app.listen(PORT);
console.log("server is running on " + PORT);
