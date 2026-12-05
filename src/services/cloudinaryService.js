import cloudinary from "../config/cloudinary.js";

const uploadImage = (fileBuffer, folder) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    uploadStream.end(fileBuffer);
  });
};

const deleteImage = async (publicId) => {
 if (!publicId) {
   return;
 } 

  return cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
  });
};

export { uploadImage, deleteImage };
