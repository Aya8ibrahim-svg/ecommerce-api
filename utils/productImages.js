const cloudinary = require("../config/cloudinary");

// Upload one image to Cloudinary
const uploadImage = async (file, folder = "products") => {
  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        format: "webp",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      },
    );

    stream.end(file.buffer);
  });

  return {
    url: result.secure_url,
    public_id: result.public_id,
  };
};

// Upload multiple images
const uploadImages = async (files, folder = "products") => {
  const uploadedImages = [];

  for (const file of files) {
    const image = await uploadImage(file, folder);
    uploadedImages.push(image);
  }

  return uploadedImages;
};

// Delete one image from Cloudinary
const deleteImage = async (publicId) => {
  if (!publicId) return null;

  return cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
  });
};

// Delete multiple images from Cloudinary

const deleteImages = async (publicIds = []) => {
  if (!Array.isArray(publicIds) || publicIds.length === 0) {
    return [];
  }

  const results = await Promise.allSettled(
    publicIds.map((publicId) => deleteImage(publicId)),
  );

  return results.map((result, index) => ({
    publicId: publicIds[index],
    status: result.status,
  }));
};

// Upload product cover and additional images
const uploadProductImages = async (files = {}) => {
  let imageCover = null;
  const images = [];

  try {
    if (files.imageCover?.length) {
      imageCover = await uploadImage(files.imageCover[0]);
    }

    if (files.images?.length) {
      for (const file of files.images) {
        const image = await uploadImage(file);
        images.push(image);
      }
    }

    return {
      imageCover,
      images,
    };
  } catch (error) {
    // Collect every successfully uploaded image ID
    const publicIds = [
      ...(imageCover ? [imageCover.public_id] : []),
      ...images.map((image) => image.public_id),
    ];

    // Try to remove uploaded images if another upload fails
    try {
      await deleteImages(publicIds);
    } catch (cleanupError) {
      console.error("Failed to clean up uploaded images:", cleanupError);
    }

    // Preserve the original upload error
    throw error;
  }
};

// Delete all images belonging to a product
const deleteProductImages = async (
  imageCoverPublicId,
  imagesPublicIds = [],
) => {
  const publicIds = [
    ...(imageCoverPublicId ? [imageCoverPublicId] : []),
    ...imagesPublicIds,
  ];

  return deleteImages(publicIds);
};

module.exports = {
  uploadImage,
  uploadImages,
  deleteImage,
  deleteImages,
  uploadProductImages,
  deleteProductImages,
};
