export type ErrorCode = "ASSET_SOURCE_REQUIRED" | "ASSET_LINK_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class AssetSourceRequiredError extends Error implements ReducerError {
  errorCode = "ASSET_SOURCE_REQUIRED" as ErrorCode;
  constructor(message = "AssetSourceRequiredError") {
    super(message);
  }
}

export class AssetLinkNotFoundError extends Error implements ReducerError {
  errorCode = "ASSET_LINK_NOT_FOUND" as ErrorCode;
  constructor(message = "AssetLinkNotFoundError") {
    super(message);
  }
}

export const errors = {
  AddAssetLink: { AssetSourceRequiredError },

  UpdateAssetLink: { AssetLinkNotFoundError },

  RemoveAssetLink: { AssetLinkNotFoundError },
};
