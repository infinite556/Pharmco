import r2 from "../config/r2.js";

import { HeadBucketCommand } from "@aws-sdk/client-s3";

const testConnection = async () => {
  try {
    const command = new HeadBucketCommand({
      Bucket: process.env.R2_BUCKET_NAME,
    });

    await r2.send(command);

    console.log("R2 Connection Successful!");
    console.log("Bucket:", process.env.R2_BUCKET_NAME);
  } catch (error) {
    console.error("R2 Connection Failed!");
    console.error(error.name);
    console.error(error.message);

    process.exitCode = 1;
  }
};

testConnection();
