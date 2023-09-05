const express = require("express");
const bodyParser = require("body-parser");
// const apiRoute = require('./modules/imageupload');
const apiRoutes = require("./modules/index");
const { schedulePosts, endGiveaway } = require("./core/schedule");
const cors = require("cors");
// const { pushNotification } = require('./core/push_notification_firebase');
// const schedule = require('node-schedule');

const app = express();

const PORT = process.env.PORT || 4005;


const parseJSON = bodyParser.json({ limit: "50mb" });

app.use(cors());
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

// let i = 46;
// let j = 0;
// const test = async () => {
//   while (i < 50) {
//     const date = new Date(2023, 4, 30, 17, 48, j);
//     console.log('set job', i);
//     console.log('set time', date);
//     const job = schedule.scheduleJob(date, function () {
//       console.log('All the mysteries');
//     });
//     i++;
//     j = j + 10;
//   }
// };

// test();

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
app.use("/api", apiRoutes);

app.listen(PORT);
console.log("server is running on " + PORT);
