const express = require('express');
const bodyParser = require('body-parser');
// const apiRoute = require('./modules/imageupload');
const apiRoutes = require('./modules/index');

const app = express();

const PORT = process.env.PORT || 4005;

app.use(bodyParser.json());

app.post('/:route', (req, res) => {
  console.log('this');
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

app.get('/', function (req, res, next) {
  return res.status(200).send({
    msg: 'everything is working fine.',
    host: req.get('host'),
  });
});

// app.use('/api', apiRoute);
app.use('/api', apiRoutes);

app.listen(PORT);
console.log('server is running on ' + PORT);
