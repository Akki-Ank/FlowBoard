/* Domain API smoke test: workspaces, members, boards, chat, comments, files, search, notifications. */
const BASE = "http://localhost:4000/api/v1";
let failures = 0;

function check(name, condition, extra = "") {
  if (!condition) failures += 1;
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${extra}` : ""}`);
}

async function api(token, method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* no body */
  }
  const json = payload && typeof payload === "object" && "data" in payload && payload.success ? payload.data : payload;
  return { status: res.status, json };
}

async function makeUser(name) {
  const email = `${name}+${Date.now()}@flowboard.test`;
  const { status, json } = await api(null, "POST", "/auth/register", {
    name,
    email,
    password: "DomainSmoke!1",
  });
  if (status !== 201) throw new Error(`register failed: ${status}`);
  return { token: json.accessToken, id: json.user.id, email };
}

const alice = await makeUser("Alice");
const bob = await makeUser("Bob");

// --- users -----------------------------------------------------------------
let r = await api(alice.token, "GET", "/users/me");
check("GET /users/me returns profile + stats", r.status === 200 && r.json.user && r.json.stats);

r = await api(alice.token, "PATCH", "/users/me", { bio: "Building FlowBoard", preferences: { theme: "dark" } });
check("PATCH /users/me updates bio + prefs", r.status === 200 && r.json.user.bio === "Building FlowBoard" && r.json.user.preferences.theme === "dark");

// --- workspaces --------------------------------------------------------------
r = await api(alice.token, "POST", "/workspaces", { name: "Design Studio", icon: "🎨", description: "Where we design" });
check("create workspace", r.status === 201 && r.json.workspace.myRole === "OWNER", r.json.workspace?.slug);
const ws = r.json.workspace;
check("owner sees joinCode", typeof ws.joinCode === "string" && ws.joinCode.length === 8);

r = await api(alice.token, "GET", "/workspaces");
check("list workspaces", r.status === 200 && r.json.workspaces.length === 1);

r = await api(bob.token, "GET", `/workspaces/${ws.id}`);
check("non-member cannot see private workspace", r.status === 404);

// join by code
r = await api(bob.token, "POST", "/workspaces/join", { code: ws.joinCode });
check("bob joins by code as EDITOR", r.status === 200 && r.json.workspace.myRole === "EDITOR");

// invite link preview
r = await api(null, "GET", `/workspaces/invite/${ws.inviteToken}`);
check("public invite preview", r.status === 200 && r.json.name === "Design Studio");

// members
r = await api(alice.token, "GET", `/workspaces/${ws.id}/members`);
check("list members shows 2", r.status === 200 && r.json.members.length === 2);

r = await api(alice.token, "PATCH", `/workspaces/${ws.id}/members/${bob.id}`, { role: "VIEWER" });
check("owner demotes bob to VIEWER", r.status === 200);

r = await api(bob.token, "POST", `/workspaces/${ws.id}/boards`, { title: "Nope" });
check("viewer cannot create boards", r.status === 403);

r = await api(alice.token, "PATCH", `/workspaces/${ws.id}/members/${bob.id}`, { role: "EDITOR" });
check("owner re-promotes bob to EDITOR", r.status === 200);

// --- boards ------------------------------------------------------------------
r = await api(alice.token, "POST", `/workspaces/${ws.id}/boards`, { title: "Sprint retro", template: "retro" });
check("create board from retro template", r.status === 201, r.json.board?.id);
const board = r.json.board;

r = await api(alice.token, "GET", `/boards/${board.id}`);
check("board detail includes template objects", r.status === 200 && r.json.board.objects.length >= 6, `objects=${r.json.board?.objects?.length}`);

r = await api(bob.token, "PATCH", `/boards/${board.id}`, { title: "Sprint 12 retro" });
check("editor renames board", r.status === 200 && r.json.board.title === "Sprint 12 retro");

r = await api(alice.token, "POST", `/boards/${board.id}/duplicate`);
check("duplicate board", r.status === 201 && r.json.board.title.includes("copy"));
const dupId = r.json.board.id;

// bulk objects (import)
r = await api(alice.token, "PUT", `/boards/${dupId}/objects`, {
  objects: [
    { id: `obj_smoke_${Date.now()}`, type: "STICKY", x: 0, y: 0, zIndex: 1, data: { text: "imported", color: "#FDE68A" } },
  ],
});
check("bulk replace objects", r.status === 200 && r.json.objects.length === 1);

// versions
r = await api(alice.token, "POST", `/boards/${board.id}/versions`, { label: "Checkpoint" });
check("create manual version", r.status === 201);
r = await api(alice.token, "GET", `/boards/${board.id}/versions`);
check("list versions", r.status === 200 && r.json.versions.length >= 1);
const versionId = r.json.versions[0].id;
r = await api(alice.token, "POST", `/boards/${board.id}/versions/${versionId}/restore`);
check("restore version returns objects", r.status === 200 && Array.isArray(r.json.objects));

// board trash
r = await api(alice.token, "DELETE", `/boards/${dupId}`);
check("trash board", r.status === 200);
r = await api(alice.token, "GET", `/workspaces/${ws.id}/boards?filter=trash`);
check("trash filter shows board", r.status === 200 && r.json.boards.some((b) => b.id === dupId));
r = await api(alice.token, "POST", `/boards/${dupId}/restore`);
check("restore board", r.status === 200);

// --- comments ------------------------------------------------------------------
r = await api(bob.token, "POST", `/boards/${board.id}/comments`, { body: "Love this column", x: 100, y: 200 });
check("bob comments on canvas point", r.status === 201);
const comment = r.json.comment;
r = await api(alice.token, "POST", `/boards/${board.id}/comments/${comment.id}/replies`, { body: "Agreed!" });
check("alice replies", r.status === 201 && r.json.comment.replies.length === 1);
r = await api(alice.token, "POST", `/boards/${board.id}/comments/${comment.id}/resolve`);
check("resolve comment", r.status === 200 && r.json.comment.resolved === true);

// bob should have a COMMENT_REPLY notification
r = await api(bob.token, "GET", "/notifications");
check("bob got a reply notification", r.status === 200 && r.json.items.some((n) => n.type === "COMMENT_REPLY"));

// --- chat ----------------------------------------------------------------------
r = await api(alice.token, "POST", `/workspaces/${ws.id}/messages`, { body: "Welcome to the studio!", mentions: [bob.id] });
check("send message with mention", r.status === 201);
const msg = r.json.message;
r = await api(bob.token, "POST", `/workspaces/${ws.id}/messages`, { body: "Thanks!", parentId: msg.id });
check("thread reply", r.status === 201 && r.json.message.parentId === msg.id);
r = await api(bob.token, "POST", `/workspaces/${ws.id}/messages/${msg.id}/reactions`, { emoji: "🎉" });
check("toggle reaction on", r.status === 200 && r.json.message.reactions.some((x) => x.emoji === "🎉" && x.reactedByMe));
r = await api(alice.token, "POST", `/workspaces/${ws.id}/messages/${msg.id}/pin`);
check("pin message", r.status === 200 && r.json.message.pinned === true);
r = await api(alice.token, "GET", `/workspaces/${ws.id}/messages?pinned=true`);
check("pinned filter", r.status === 200 && r.json.items.length === 1);
r = await api(alice.token, "GET", `/workspaces/${ws.id}/messages`);
check("list root messages includes replyCount", r.status === 200 && r.json.items.find((m) => m.id === msg.id)?.replyCount === 1);
r = await api(bob.token, "GET", "/notifications/unread-count");
check("bob unread notifications > 0", r.status === 200 && r.json.count > 0);

// --- files (folders only — Cloudinary unset locally) -----------------------------
r = await api(alice.token, "POST", `/workspaces/${ws.id}/folders`, { name: "Design assets" });
check("create folder", r.status === 201);
const folder = r.json.folder;
r = await api(alice.token, "POST", `/workspaces/${ws.id}/folders`, { name: "Icons", parentId: folder.id });
check("create nested folder", r.status === 201);
const nested = r.json.folder;
r = await api(alice.token, "PATCH", `/workspaces/${ws.id}/folders/${folder.id}`, { parentId: nested.id });
check("cycle move rejected", r.status === 400);
r = await api(alice.token, "GET", `/workspaces/${ws.id}/files?folderId=${folder.id}`);
check("folder listing with breadcrumb", r.status === 200 && r.json.breadcrumb.length === 1 && r.json.folders.length === 1);
r = await api(alice.token, "POST", `/workspaces/${ws.id}/files/sign`, { filename: "x.png", mimeType: "image/png", sizeBytes: 1000 });
// Cloudinary is optional: 503 UPLOADS_DISABLED when unset, a real signed payload when configured.
check(
  "sign upload responds per Cloudinary config",
  r.status === 503 ? r.json.error?.code === "UPLOADS_DISABLED" : r.status === 200 && Boolean(r.json.upload?.signature),
  `status=${r.status}`,
);

// --- search ----------------------------------------------------------------------
r = await api(alice.token, "GET", `/search?q=retro`);
check("search finds board", r.status === 200 && r.json.boards.length >= 1);
r = await api(alice.token, "GET", `/search?q=bob`);
check("search finds member", r.status === 200 && r.json.members.length >= 1);

// --- activity ----------------------------------------------------------------------
r = await api(alice.token, "GET", `/workspaces/${ws.id}/activity`);
check("activity feed has entries", r.status === 200 && r.json.items.length >= 3, `entries=${r.json.items?.length}`);

// --- pin/favorite/archive -----------------------------------------------------------
r = await api(alice.token, "POST", `/workspaces/${ws.id}/pin`);
check("pin workspace", r.status === 200 && r.json.pinned === true);
r = await api(alice.token, "POST", `/workspaces/${ws.id}/archive`);
check("archive workspace", r.status === 200 && r.json.archived === true);
r = await api(alice.token, "GET", "/workspaces?filter=archived");
check("archived filter", r.status === 200 && r.json.workspaces.length === 1);
r = await api(alice.token, "POST", `/workspaces/${ws.id}/archive`);
check("unarchive workspace", r.status === 200 && r.json.archived === false);

// --- workspace trash -----------------------------------------------------------------
r = await api(bob.token, "DELETE", `/workspaces/${ws.id}`);
check("non-owner cannot delete workspace", r.status === 403);
r = await api(alice.token, "DELETE", `/workspaces/${ws.id}`);
check("owner trashes workspace", r.status === 200);
r = await api(alice.token, "GET", "/workspaces?filter=trash");
check("workspace in trash", r.status === 200 && r.json.workspaces.length === 1);
r = await api(alice.token, "POST", `/workspaces/${ws.id}/restore`);
check("restore workspace", r.status === 200);

// --- ownership transfer ---------------------------------------------------------------
r = await api(alice.token, "POST", `/workspaces/${ws.id}/members/transfer-ownership`, { userId: bob.id });
check("transfer ownership to bob", r.status === 200);
r = await api(bob.token, "GET", `/workspaces/${ws.id}`);
check("bob is now OWNER", r.status === 200 && r.json.workspace.myRole === "OWNER");
r = await api(alice.token, "GET", `/workspaces/${ws.id}`);
check("alice is now ADMIN", r.status === 200 && r.json.workspace.myRole === "ADMIN");

console.log(failures === 0 ? "\nALL DOMAIN CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
