export type ErrorCode =
  | "DUPLICATE_MEMBER"
  | "MEMBER_NOT_FOUND"
  | "DUPLICATE_CLIENT"
  | "CLIENT_NOT_FOUND"
  | "DUPLICATE_PROJECT"
  | "PROJECT_NOT_FOUND";

export interface ReducerError {
  errorCode: ErrorCode;
}

export class DuplicateMemberError extends Error implements ReducerError {
  errorCode = "DUPLICATE_MEMBER" as ErrorCode;
  constructor(message = "DuplicateMemberError") {
    super(message);
  }
}

export class MemberNotFoundError extends Error implements ReducerError {
  errorCode = "MEMBER_NOT_FOUND" as ErrorCode;
  constructor(message = "MemberNotFoundError") {
    super(message);
  }
}

export class DuplicateClientError extends Error implements ReducerError {
  errorCode = "DUPLICATE_CLIENT" as ErrorCode;
  constructor(message = "DuplicateClientError") {
    super(message);
  }
}

export class ClientNotFoundError extends Error implements ReducerError {
  errorCode = "CLIENT_NOT_FOUND" as ErrorCode;
  constructor(message = "ClientNotFoundError") {
    super(message);
  }
}

export class DuplicateProjectError extends Error implements ReducerError {
  errorCode = "DUPLICATE_PROJECT" as ErrorCode;
  constructor(message = "DuplicateProjectError") {
    super(message);
  }
}

export class ProjectNotFoundError extends Error implements ReducerError {
  errorCode = "PROJECT_NOT_FOUND" as ErrorCode;
  constructor(message = "ProjectNotFoundError") {
    super(message);
  }
}

export const errors = {
  AddMember: { DuplicateMemberError },

  UpdateMember: { MemberNotFoundError },

  SetMemberRole: { MemberNotFoundError },

  ArchiveMember: { MemberNotFoundError },

  AddClient: { DuplicateClientError },

  UpdateClient: { ClientNotFoundError },

  ArchiveClient: { ClientNotFoundError },

  AddProject: { DuplicateProjectError, ClientNotFoundError },

  UpdateProject: { ProjectNotFoundError },

  ArchiveProject: { ProjectNotFoundError },
};
