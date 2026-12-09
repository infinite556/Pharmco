import { randomUUID } from "node:crypto";

import { PutObjectCommand } from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import r2 from "../config/r2.js";
import AppError from "../utils/appError.js";

export const generateUploadUrl = async (req, res, next) => {
  try {
    // 1. Get image information
    const { contentType, size } = req.body;

    // 2. Validate image type
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(contentType)) {
      return next(
        new AppError(
          "Invalid image type. Only JPEG, PNG, and WEBP are allowed.",
          400,
        ),
      );
    }

    // 3. Validate declared size  5 mb
    const MAX_SIZE = 5 * 1024 * 1024;

    if (!Number.isSafeInteger(size) || size <= 0 || size > MAX_SIZE) {
      return next(
        new AppError("Image must be less than 5MB", 400),
      );
    }

    // 4. Generate unique object key
    const key = `staging/${randomUUID()}`;

    // 5. Create upload command
    const command = new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
      ContentType: contentType,
    });

    // 6. Generate signed URL 5 minutes web2 b777777777
    const uploadUrl = await getSignedUrl(r2, command, {
      expiresIn: 300,
    });

    // 7. Return URL and key
    return res.status(200).json({
      success: true,
      data: {
        uploadUrl,
        key,
        expiresIn: 300,
      },
    });
  } catch (error) {
    console.error("Generate Upload URL Error:", error);

    return next(new AppError("Could not generate upload URL", 500));
  }
};
