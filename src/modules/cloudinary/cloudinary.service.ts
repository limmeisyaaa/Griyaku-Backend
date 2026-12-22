import { v2 as cloudinary } from "cloudinary";
import AppError from "../../errors/app-error";
import { DIRECTORY_CLOUDINARY } from "../../config/env.config";

export const uploadProfilePicture = async (
  file: Express.Multer.File,
  email: string,
  role: string,
): Promise<string> => {
  return getCloudinaryUrl(file, `${DIRECTORY_CLOUDINARY}/profile_pictures/${role.toLowerCase()}/${email}`);
};

export const uploadPropertiesPicture = async (
  file: Express.Multer.File,
  propertyId: string,
): Promise<string> => {
  return getCloudinaryUrl(file, `${DIRECTORY_CLOUDINARY}/properties/${propertyId}/property_pictures`);
};

export const uploadRoomsPicture = async (
  file: Express.Multer.File,
  propertyId: string,
  roomId: string,
): Promise<string> => {
  return getCloudinaryUrl(file, `${DIRECTORY_CLOUDINARY}/properties/${propertyId}/rooms_pictures/${roomId}`);
};

export const deleteRoomFolder = async (
  propertyId: string,
  roomId: string,
): Promise<void> => {
  await deleteAssetFolder(
    `${DIRECTORY_CLOUDINARY}/properties/${propertyId}/rooms_pictures/${roomId}`,
  );
};

const isCloudinaryNotFound = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "http_code" in error &&
  error.http_code === 404;

const deleteAssetFolder = async (folderPath: string): Promise<void> => {
  const subfolderPaths: string[] = [];
  let subfolderCursor: string | undefined;

  do {
    const options = subfolderCursor
      ? { max_results: 500, next_cursor: subfolderCursor }
      : { max_results: 500 };
    const response = await cloudinary.api
      .sub_folders(folderPath, options)
      .catch((error: unknown) => {
        if (isCloudinaryNotFound(error)) return undefined;
        throw error;
      });
    if (!response) break;
    subfolderPaths.push(...response.folders.map((folder: { path: string }) => folder.path));
    subfolderCursor = response.next_cursor;
  } while (subfolderCursor);

  for (const subfolderPath of subfolderPaths) {
    await deleteAssetFolder(subfolderPath);
  }

  const publicIds: string[] = [];
  let nextCursor: string | undefined;

  do {
    const options = nextCursor
      ? { max_results: 500, resource_type: "image" as const, next_cursor: nextCursor }
      : { max_results: 500, resource_type: "image" as const };
    const response = await cloudinary.api
      .resources_by_asset_folder(
        folderPath,
        options,
      )
      .catch((error: unknown) => {
        if (isCloudinaryNotFound(error)) return undefined;
        throw error;
      });
    if (!response) break;
    publicIds.push(...response.resources.map((resource) => resource.public_id));
    nextCursor = response.next_cursor;
  } while (nextCursor);

  for (let index = 0; index < publicIds.length; index += 100) {
    await cloudinary.api.delete_resources(
      publicIds.slice(index, index + 100),
      { resource_type: "image" },
    );
  }

  try {
    await cloudinary.api.delete_folder(folderPath);
  } catch (error) {
    if (!isCloudinaryNotFound(error)) throw error;
  }
};

export const deletePropertyFolder = async (
  propertyId: string,
): Promise<void> => {
  await deleteAssetFolder(
    `${DIRECTORY_CLOUDINARY}/properties/${propertyId}`,
  );
};

export const deleteCloudinaryImagesByUrl = async (
  pictureUrls: string[],
): Promise<void> => {
  if (pictureUrls.length === 0) return;

  const publicIds = pictureUrls.map((pictureUrl) => {
    const url = new URL(pictureUrl);
    if (url.hostname !== "res.cloudinary.com") {
      throw new AppError("Picture URL is not a Cloudinary URL!", 500);
    }

    const uploadPath = "/image/upload/";
    const uploadIndex = url.pathname.indexOf(uploadPath);
    if (uploadIndex === -1) {
      throw new AppError("Picture URL has an invalid format!", 500);
    }

    const assetPath = url.pathname
      .slice(uploadIndex + uploadPath.length)
      .replace(/^v\d+\//, "");
    const publicId = assetPath.replace(/\.[^/.]+$/, "");
    if (publicId === assetPath) {
      throw new AppError("Picture URL is missing its file extension!", 500);
    }
    return publicId;
  });

  await cloudinary.api.delete_resources(publicIds, {
    resource_type: "image",
  });
};

export const getCloudinaryUrl = async (
  file: Express.Multer.File,
  folderPath: string,
) => {
  if (!file) {
    throw new AppError("No file provided!", 400);
  }

  let fileSource: string;

  if (file.buffer) {
    const base64Data = file.buffer.toString("base64");
    fileSource = `data:${file.mimetype};base64,${base64Data}`;
  } else if (file.path) {
    fileSource = file.path;
  } else {
    throw new Error("Format file tidak valid.");
  }

  const result = await cloudinary.uploader.upload(fileSource, {
    folder: folderPath,
    resource_type: "image",
  });

  return result.secure_url;
};
