/**
 * Workspace file manager: folder tree, Cloudinary-backed assets, soft delete.
 */
import type { FileAssetInfo, FileFolderInfo, SignedUploadParams } from "@flowboard/shared";
import { prisma } from "../../lib/prisma";
import { ApiError } from "../../lib/errors";
import { signUpload as cloudinarySign, deleteAsset } from "../../lib/cloudinary";
import { toPublicUser } from "../../lib/serializers";
import { logActivity } from "../activity/activity.service";

// ---------------------------------------------------------------------------
// Listing
// ---------------------------------------------------------------------------

export async function listContents(
  workspaceId: string,
  folderId: string | null,
): Promise<{ folders: FileFolderInfo[]; files: FileAssetInfo[]; breadcrumb: FileFolderInfo[] }> {
  const [folders, files] = await Promise.all([
    prisma.fileFolder.findMany({
      where: { workspaceId, parentId: folderId, deletedAt: null },
      include: { _count: { select: { files: { where: { deletedAt: null } }, children: { where: { deletedAt: null } } } } },
      orderBy: { name: "asc" },
    }),
    prisma.fileAsset.findMany({
      where: { workspaceId, folderId, deletedAt: null },
      include: { uploader: { select: { id: true, name: true, avatarUrl: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Walk up the tree for the breadcrumb trail.
  const breadcrumb: FileFolderInfo[] = [];
  let cursor = folderId;
  while (cursor) {
    const folder = await prisma.fileFolder.findFirst({
      where: { id: cursor, workspaceId, deletedAt: null },
    });
    if (!folder) break;
    breadcrumb.unshift({
      id: folder.id,
      workspaceId,
      name: folder.name,
      parentId: folder.parentId,
      itemCount: 0,
      createdAt: folder.createdAt.toISOString(),
    });
    cursor = folder.parentId;
  }

  return {
    folders: folders.map((folder) => ({
      id: folder.id,
      workspaceId,
      name: folder.name,
      parentId: folder.parentId,
      itemCount: folder._count.files + folder._count.children,
      createdAt: folder.createdAt.toISOString(),
    })),
    files: files.map((file) => ({
      id: file.id,
      workspaceId,
      folderId: file.folderId,
      uploader: file.uploader ? toPublicUser(file.uploader) : null,
      name: file.name,
      mimeType: file.mimeType,
      sizeBytes: file.sizeBytes,
      url: file.url,
      width: file.width,
      height: file.height,
      createdAt: file.createdAt.toISOString(),
    })),
    breadcrumb,
  };
}

// ---------------------------------------------------------------------------
// Uploads
// ---------------------------------------------------------------------------

export function signUpload(workspaceId: string): SignedUploadParams {
  return cloudinarySign(workspaceId);
}

export async function confirmUpload(
  userId: string,
  workspaceId: string,
  input: {
    name: string;
    mimeType: string;
    sizeBytes: number;
    cloudinaryPublicId: string;
    url: string;
    width?: number;
    height?: number;
    folderId?: string | null;
  },
): Promise<FileAssetInfo> {
  if (input.folderId) {
    const folder = await prisma.fileFolder.findFirst({
      where: { id: input.folderId, workspaceId, deletedAt: null },
    });
    if (!folder) throw ApiError.notFound("Folder not found");
  }
  const file = await prisma.fileAsset.create({
    data: {
      workspaceId,
      folderId: input.folderId ?? null,
      uploaderId: userId,
      name: input.name,
      mimeType: input.mimeType,
      sizeBytes: input.sizeBytes,
      cloudinaryPublicId: input.cloudinaryPublicId,
      url: input.url,
      width: input.width ?? null,
      height: input.height ?? null,
    },
    include: { uploader: { select: { id: true, name: true, avatarUrl: true } } },
  });
  logActivity({
    workspaceId,
    actorId: userId,
    action: "FILE_UPLOADED",
    targetType: "file",
    targetId: file.id,
    meta: { name: file.name },
  });
  return {
    id: file.id,
    workspaceId,
    folderId: file.folderId,
    uploader: file.uploader ? toPublicUser(file.uploader) : null,
    name: file.name,
    mimeType: file.mimeType,
    sizeBytes: file.sizeBytes,
    url: file.url,
    width: file.width,
    height: file.height,
    createdAt: file.createdAt.toISOString(),
  };
}

export async function updateFile(
  workspaceId: string,
  fileId: string,
  input: { name?: string; folderId?: string | null },
): Promise<void> {
  const file = await prisma.fileAsset.findFirst({ where: { id: fileId, workspaceId, deletedAt: null } });
  if (!file) throw ApiError.notFound("File not found");
  if (input.folderId) {
    const folder = await prisma.fileFolder.findFirst({
      where: { id: input.folderId, workspaceId, deletedAt: null },
    });
    if (!folder) throw ApiError.notFound("Destination folder not found");
  }
  await prisma.fileAsset.update({ where: { id: fileId }, data: input });
}

export async function deleteFile(userId: string, workspaceId: string, fileId: string): Promise<void> {
  const file = await prisma.fileAsset.findFirst({ where: { id: fileId, workspaceId, deletedAt: null } });
  if (!file) throw ApiError.notFound("File not found");
  await prisma.fileAsset.update({ where: { id: fileId }, data: { deletedAt: new Date() } });
  logActivity({
    workspaceId,
    actorId: userId,
    action: "FILE_DELETED",
    targetType: "file",
    targetId: fileId,
    meta: { name: file.name },
  });
  void deleteAsset(file.cloudinaryPublicId);
}

// ---------------------------------------------------------------------------
// Folders
// ---------------------------------------------------------------------------

export async function createFolder(
  userId: string,
  workspaceId: string,
  input: { name: string; parentId?: string | null },
): Promise<FileFolderInfo> {
  if (input.parentId) {
    const parent = await prisma.fileFolder.findFirst({
      where: { id: input.parentId, workspaceId, deletedAt: null },
    });
    if (!parent) throw ApiError.notFound("Parent folder not found");
  }
  const folder = await prisma.fileFolder.create({
    data: { workspaceId, name: input.name, parentId: input.parentId ?? null },
  });
  logActivity({
    workspaceId,
    actorId: userId,
    action: "FOLDER_CREATED",
    targetType: "folder",
    targetId: folder.id,
    meta: { name: folder.name },
  });
  return {
    id: folder.id,
    workspaceId,
    name: folder.name,
    parentId: folder.parentId,
    itemCount: 0,
    createdAt: folder.createdAt.toISOString(),
  };
}

export async function updateFolder(
  workspaceId: string,
  folderId: string,
  input: { name?: string; parentId?: string | null },
): Promise<void> {
  const folder = await prisma.fileFolder.findFirst({
    where: { id: folderId, workspaceId, deletedAt: null },
  });
  if (!folder) throw ApiError.notFound("Folder not found");
  if (input.parentId) {
    if (input.parentId === folderId) throw ApiError.badRequest("A folder can't contain itself");
    // Reject moves into the folder's own subtree.
    let cursor: string | null = input.parentId;
    while (cursor) {
      if (cursor === folderId) throw ApiError.badRequest("A folder can't move into its own subtree");
      const next: { parentId: string | null } | null = await prisma.fileFolder.findFirst({
        where: { id: cursor, workspaceId, deletedAt: null },
        select: { parentId: true },
      });
      if (!next) throw ApiError.notFound("Destination folder not found");
      cursor = next.parentId;
    }
  }
  await prisma.fileFolder.update({ where: { id: folderId }, data: input });
}

export async function deleteFolder(workspaceId: string, folderId: string): Promise<void> {
  const folder = await prisma.fileFolder.findFirst({
    where: { id: folderId, workspaceId, deletedAt: null },
  });
  if (!folder) throw ApiError.notFound("Folder not found");
  const now = new Date();
  await prisma.$transaction([
    prisma.fileFolder.update({ where: { id: folderId }, data: { deletedAt: now } }),
    prisma.fileAsset.updateMany({ where: { folderId, workspaceId }, data: { deletedAt: now } }),
  ]);
}
