/**
 * Demo data seed — gives a fresh clone (or a fresh deploy) something to
 * click around immediately: a workspace, a couple of teammates, boards
 * built from real templates, chat, comments, and a notification.
 * Idempotent: skips entirely if the demo user already exists.
 */
import bcrypt from "bcryptjs";
import { prisma } from "../src/utils/prisma";
import { generateJoinCode, generateOpaqueToken, generateSlug } from "../src/utils/tokens";
import { templateObjects } from "../src/services/boards/templates";

const DEMO_PASSWORD = "FlowBoard!Demo1";
const BCRYPT_ROUNDS = 12;

async function main(): Promise<void> {
  const existing = await prisma.user.findUnique({ where: { email: "demo@flowboard.app" } });
  if (existing) {
    console.log("Demo user already exists (demo@flowboard.app) — seed skipped.");
    return;
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);

  const [demo, ava, sam] = await Promise.all([
    prisma.user.create({
      data: {
        email: "demo@flowboard.app",
        passwordHash,
        name: "Demo User",
        bio: "Just poking around FlowBoard.",
        emailVerifiedAt: new Date(),
      },
    }),
    prisma.user.create({
      data: {
        email: "ava@flowboard.app",
        passwordHash,
        name: "Ava Chen",
        emailVerifiedAt: new Date(),
      },
    }),
    prisma.user.create({
      data: {
        email: "sam@flowboard.app",
        passwordHash,
        name: "Sam Rivera",
        emailVerifiedAt: new Date(),
      },
    }),
  ]);

  const workspace = await prisma.workspace.create({
    data: {
      name: "Demo Studio",
      slug: generateSlug("Demo Studio"),
      description: "A sample workspace with a few boards to explore.",
      icon: "🚀",
      themeColor: "#6E62FF",
      visibility: "PRIVATE",
      joinCode: generateJoinCode(),
      inviteToken: generateOpaqueToken().slice(0, 32),
      ownerId: demo.id,
      members: {
        create: [
          { userId: demo.id, role: "OWNER" },
          { userId: ava.id, role: "EDITOR" },
          { userId: sam.id, role: "VIEWER" },
        ],
      },
    },
  });

  const retro = await prisma.board.create({
    data: { workspaceId: workspace.id, title: "Sprint Retro", icon: "🌤", createdById: demo.id },
  });
  await prisma.boardObject.createMany({ data: templateObjects("retro", retro.id, demo.id) });

  const flow = await prisma.board.create({
    data: { workspaceId: workspace.id, title: "Release Flowchart", icon: "🔀", createdById: ava.id },
  });
  await prisma.boardObject.createMany({ data: templateObjects("flowchart", flow.id, ava.id) });

  await prisma.board.create({
    data: { workspaceId: workspace.id, title: "Untitled board", createdById: demo.id },
  });

  const rootMessage = await prisma.chatMessage.create({
    data: { workspaceId: workspace.id, authorId: ava.id, body: "Welcome to Demo Studio! 👋" },
  });
  await prisma.chatMessage.create({
    data: {
      workspaceId: workspace.id,
      authorId: demo.id,
      body: "Thanks for having me — excited to try the board.",
      parentId: rootMessage.id,
    },
  });
  await prisma.reaction.create({ data: { messageId: rootMessage.id, userId: sam.id, emoji: "🎉" } });

  const comment = await prisma.comment.create({
    data: { boardId: retro.id, authorId: sam.id, body: "Great retro format!", x: -400, y: -100 },
  });
  await prisma.commentReply.create({
    data: { commentId: comment.id, authorId: demo.id, body: "Glad it's useful!" },
  });

  await prisma.notification.create({
    data: {
      userId: demo.id,
      type: "MENTION",
      title: "Ava mentioned you",
      body: "in Demo Studio",
      actorId: ava.id,
    },
  });

  await prisma.activityLog.createMany({
    data: [
      { workspaceId: workspace.id, actorId: demo.id, action: "WORKSPACE_CREATED" },
      { workspaceId: workspace.id, actorId: demo.id, action: "BOARD_CREATED", targetType: "board", targetId: retro.id },
      { workspaceId: workspace.id, actorId: ava.id, action: "BOARD_CREATED", targetType: "board", targetId: flow.id },
    ],
  });

  console.log("Seed complete:");
  console.log("  Log in at demo@flowboard.app / FlowBoard!Demo1");
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
