jest.mock("../../config/cloudinary", () => ({
  uploader: {
    upload: jest.fn(),
    upload_stream: jest.fn(),
    destroy: jest.fn(),
  },
}));

const cloudinary = require("../../config/cloudinary");

const {
  uploadImage,
  uploadImages,
  deleteImage,
  deleteImages,
  uploadProductImages,
  deleteProductImages,
} = require("../../utils/productImages");

// Helpers

const createFile = (overrides = {}) => ({
  mimetype: "image/jpeg",
  buffer: Buffer.from("fake-image-data"),
  originalname: "image.jpg",
  ...overrides,
});

const mockUploadResult = (id = "products/image-1") => ({
  secure_url: `https://res.cloudinary.com/demo/image/upload/${id}.jpg`,
  public_id: id,
});

const mockStreamSuccess = (result) => {
  cloudinary.uploader.upload_stream.mockImplementationOnce((options, cb) => ({
    end: jest.fn(() => cb(null, result)),
  }));
};

const mockStreamError = (error) => {
  cloudinary.uploader.upload_stream.mockImplementationOnce((options, cb) => ({
    end: jest.fn(() => cb(error)),
  }));
};

beforeEach(() => {
  jest.clearAllMocks();
});

// uploadImage

describe("uploadImage", () => {
  test("uploads one image and returns url and public_id", async () => {
    const file = createFile();

    mockStreamSuccess(mockUploadResult());

    const result = await uploadImage(file);

    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledWith(
      {
        folder: "products",
        resource_type: "image",
        format: "webp",
      },
      expect.any(Function),
    );

    expect(result).toEqual({
      url: mockUploadResult().secure_url,
      public_id: "products/image-1",
    });
  });

  test("uses custom folder when provided", async () => {
    mockStreamSuccess(mockUploadResult("avatars/user-1"));

    await uploadImage(createFile(), "avatars");

    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledWith(
      expect.objectContaining({
        folder: "avatars",
      }),
      expect.any(Function),
    );
  });

  test("throws error when Cloudinary upload fails", async () => {
    const error = new Error("Upload failed");

    mockStreamError(error);

    await expect(uploadImage(createFile())).rejects.toBe(error);
  });
});

// uploadImages

describe("uploadImages", () => {
  test("uploads multiple images and returns their data", async () => {
    const files = [createFile(), createFile({ originalname: "image-2.jpg" })];

    mockStreamSuccess(mockUploadResult("products/1"));
    mockStreamSuccess(mockUploadResult("products/2"));

    const result = await uploadImages(files);

    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledTimes(2);

    expect(result).toHaveLength(2);

    expect(result[0].public_id).toBe("products/1");
    expect(result[1].public_id).toBe("products/2");
  });

  test("passes custom folder to all uploads", async () => {
    mockStreamSuccess(mockUploadResult());
    mockStreamSuccess(mockUploadResult());

    await uploadImages([createFile(), createFile()], "gallery");

    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledTimes(2);

    for (const call of cloudinary.uploader.upload_stream.mock.calls) {
      expect(call[0].folder).toBe("gallery");
    }
  });

  test("returns empty array when files array is empty", async () => {
    const result = await uploadImages([]);

    expect(result).toEqual([]);
    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  test("rejects when one upload fails", async () => {
    const error = new Error("Upload failed");

    mockStreamSuccess(mockUploadResult());
    mockStreamError(error);

    await expect(uploadImages([createFile(), createFile()])).rejects.toBe(
      error,
    );
  });
});

// deleteImage

describe("deleteImage", () => {
  test("deletes one image using its public_id", async () => {
    cloudinary.uploader.destroy.mockResolvedValue({
      result: "ok",
    });

    const result = await deleteImage("products/image-1");

    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith(
      "products/image-1",
      {
        resource_type: "image",
      },
    );

    expect(result).toEqual({ result: "ok" });
  });

  test("returns null when publicId is missing", async () => {
    expect(await deleteImage()).toBeNull();

    expect(cloudinary.uploader.destroy).not.toHaveBeenCalled();
  });

  test("propagates Cloudinary deletion errors", async () => {
    const error = new Error("Delete failed");

    cloudinary.uploader.destroy.mockRejectedValue(error);

    await expect(deleteImage("products/image-1")).rejects.toBe(error);
  });
});

// deleteImages

describe("deleteImages", () => {
  test("deletes multiple images and returns their statuses", async () => {
    cloudinary.uploader.destroy
      .mockResolvedValueOnce({ result: "ok" })
      .mockResolvedValueOnce({ result: "ok" });

    const result = await deleteImages(["products/1", "products/2"]);

    expect(cloudinary.uploader.destroy).toHaveBeenCalledTimes(2);

    expect(result).toEqual([
      {
        publicId: "products/1",
        status: "fulfilled",
      },
      {
        publicId: "products/2",
        status: "fulfilled",
      },
    ]);
  });

  test("returns rejected status when one deletion fails", async () => {
    cloudinary.uploader.destroy
      .mockResolvedValueOnce({ result: "ok" })
      .mockRejectedValueOnce(new Error("Delete failed"));

    const result = await deleteImages(["products/1", "products/2"]);

    expect(result).toEqual([
      {
        publicId: "products/1",
        status: "fulfilled",
      },
      {
        publicId: "products/2",
        status: "rejected",
      },
    ]);
  });

  test("returns empty array when publicIds is empty", async () => {
    expect(await deleteImages([])).toEqual([]);

    expect(cloudinary.uploader.destroy).not.toHaveBeenCalled();
  });

  test("returns empty array when publicIds is not an array", async () => {
    expect(await deleteImages("products/1")).toEqual([]);

    expect(cloudinary.uploader.destroy).not.toHaveBeenCalled();
  });

  test("uses default empty array when no argument is provided", async () => {
    expect(await deleteImages()).toEqual([]);
  });
});

// uploadProductImages

describe("uploadProductImages", () => {
  test("uploads cover image and additional images", async () => {
    mockStreamSuccess(mockUploadResult("products/cover"));
    mockStreamSuccess(mockUploadResult("products/1"));
    mockStreamSuccess(mockUploadResult("products/2"));

    const result = await uploadProductImages({
      imageCover: [createFile()],
      images: [createFile(), createFile()],
    });

    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledTimes(3);

    expect(result.imageCover.public_id).toBe("products/cover");

    expect(result.images).toHaveLength(2);

    expect(result.images[0].public_id).toBe("products/1");
    expect(result.images[1].public_id).toBe("products/2");
  });

  test("uploads only cover image when additional images are missing", async () => {
    mockStreamSuccess(mockUploadResult("products/cover"));

    const result = await uploadProductImages({
      imageCover: [createFile()],
    });

    expect(result.imageCover.public_id).toBe("products/cover");
    expect(result.images).toEqual([]);

    expect(cloudinary.uploader.upload_stream).toHaveBeenCalledTimes(1);
  });

  test("uploads only additional images when cover is missing", async () => {
    mockStreamSuccess(mockUploadResult("products/1"));

    const result = await uploadProductImages({
      images: [createFile()],
    });

    expect(result.imageCover).toBeNull();
    expect(result.images).toHaveLength(1);
  });

  test("returns null cover and empty images when no files are provided", async () => {
    const result = await uploadProductImages();

    expect(result).toEqual({
      imageCover: null,
      images: [],
    });

    expect(cloudinary.uploader.upload_stream).not.toHaveBeenCalled();
  });

  test("cleans up successfully uploaded images when a later upload fails", async () => {
    const uploadError = new Error("Second upload failed");

    mockStreamSuccess(mockUploadResult("products/cover"));
    mockStreamSuccess(mockUploadResult("products/1"));
    mockStreamError(uploadError);

    cloudinary.uploader.destroy.mockResolvedValue({
      result: "ok",
    });

    await expect(
      uploadProductImages({
        imageCover: [createFile()],
        images: [createFile(), createFile()],
      }),
    ).rejects.toBe(uploadError);

    expect(cloudinary.uploader.destroy).toHaveBeenCalledTimes(2);

    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith("products/cover", {
      resource_type: "image",
    });

    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith("products/1", {
      resource_type: "image",
    });
  });

  test("preserves original upload error when cleanup deletion fails", async () => {
    const uploadError = new Error("Upload failed");

    mockStreamSuccess(mockUploadResult("products/cover"));
    mockStreamError(uploadError);

    cloudinary.uploader.destroy.mockRejectedValue(new Error("Cleanup failed"));

    await expect(
      uploadProductImages({
        imageCover: [createFile()],
        images: [createFile()],
      }),
    ).rejects.toBe(uploadError);

    expect(cloudinary.uploader.destroy).toHaveBeenCalledWith("products/cover", {
      resource_type: "image",
    });
  });
});

// deleteProductImages

describe("deleteProductImages", () => {
  test("deletes cover and additional images", async () => {
    cloudinary.uploader.destroy.mockResolvedValue({
      result: "ok",
    });

    const result = await deleteProductImages("products/cover", [
      "products/1",
      "products/2",
    ]);

    expect(cloudinary.uploader.destroy).toHaveBeenCalledTimes(3);

    expect(result).toEqual([
      { publicId: "products/cover", status: "fulfilled" },
      { publicId: "products/1", status: "fulfilled" },
      { publicId: "products/2", status: "fulfilled" },
    ]);
  });

  test("deletes additional images when cover is missing", async () => {
    cloudinary.uploader.destroy.mockResolvedValue({
      result: "ok",
    });

    const result = await deleteProductImages(null, ["products/1"]);

    expect(result).toEqual([{ publicId: "products/1", status: "fulfilled" }]);
  });

  test("returns empty array when product has no images", async () => {
    const result = await deleteProductImages(null, []);

    expect(result).toEqual([]);

    expect(cloudinary.uploader.destroy).not.toHaveBeenCalled();
  });
});
