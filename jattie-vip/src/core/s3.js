const dotenv = require('dotenv');
dotenv.config();
const S3 = require('aws-sdk/clients/s3');

const fs = require('fs');

const bucketName = process.env.AWS_BUCKET_NAME;
const region = process.env.AWS_BUCKET_REGION;
const accessKeyId = process.env.AWS_ACCESS_KEY;
const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;

const s3 = new S3({
  region,
  accessKeyId,
  secretAccessKey,
});

// const photoFileName = `photo-${+new Date()}.jpg`;

// Upload function
function uploadImage(imageFIle, photoFileName) {
  // const filestream = fs.createReadStream(imageFIle.path);
  const uploadParams = {
    Bucket: bucketName,
    Body: imageFIle.buffer,
    Key: photoFileName,
    ContentType: imageFIle.mimetype,
  };
  return s3.upload(uploadParams).promise();
}

module.exports = { uploadImage };
