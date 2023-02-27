const AWS = require('aws-sdk');
const sharp = require('sharp');
const dotenv = require ('dotenv')
//import dotenv from 'dotenv';

dotenv.config();
const s3 = new AWS.S3({
  endpoint: process.env.STORAGE_ENDPOINT,
  bucketName: process.env.AWS_BUCKET_NAME,
  region: process.env.AWS_BUCKET_REGION,
  accessKeyId: process.env.AWS_ACCESS_KEY,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
});

exports.imageUpload = async (
  filename,
  folder,
  fileData,
  width = false,
  height = false
) => {
  const key = folder ? folder + '/' + filename : filename;
  return await imageUploadFunc(
    key,
    fileData,
    'image/jpeg',
    'base64',
    'public-read',
    width,
    height
  );
};

const imageUploadFunc = async (
  key,
  fileData,
  contentType,
  contentEncoding,
  acl,
  width,
  height
) => {
  let s3FileData = null;
  try {
    let buffer = Buffer.from(
      fileData.replace(/^data:image\/\w+;base64,/, ''),
      'base64'
    );

    if (width && height) {
      buffer = await sharp(buffer)
        .resize(width, height, { fit: 'cover' })
        .withMetadata()
        .toBuffer();
    }

    const fileObject = {
      Body: buffer,
      ContentEncoding: 'base64',
      ContentType: contentType,
      Bucket: bucketName,
      ACL: acl,
      Key: key,
    };

    s3FileData = await s3.putObject(fileObject).promise();
  } catch (err) {
    return err.message;
  }

  if (s3FileData) {
    return process.env.CDN_ENDPOINT + key;
  } else {
    throw 'Failed to upload';
  }
};
