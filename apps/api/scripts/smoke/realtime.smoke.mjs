/* Realtime smoke test: two socket clients co-editing a board. */
import { io } from "socket.io-client";

const BASE = "http://localhost:4000/api/v1";
const SOCKET = "http://localhost:4000";
let failures = 0;

function check(name, condition, extra = "") {
  if (!condition) failures += 1;
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${extra ? ` — ${extra}` : ""}`);
}

function waitFor(socket, event, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout waiting for ${event}`)), timeoutMs);
    socket.once(event, (payload) => {
      clearTimeout(timer);
      resolve(payload);
    });
  });
}

function emitAck(socket, event, payload, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`ack timeout for ${event}`)), timeoutMs);
    socket.emit(event, payload, (res) => {
      clearTimeout(timer);
      resolve(res);
    });
  });
}

async function api(token, method, path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const payload = await res.json().catch(() => null);
  const json = payload && typeof payload === "object" && "data" in payload && payload.success ? payload.data : payload;
  return { status: res.status, json };
}

async function makeUser(name) {
  const { status, json } = await api(null, "POST", "/auth/register", {
    name,
    email: `${name}+${Date.now()}@rt.test`,
    password: "Realtime!Pass1",
  });
  if (status !== 201) throw new Error(`register(${name}) failed with ${status}: ${JSON.stringify(json)}`);
  return { token: json.accessToken, id: json.user.id };
}

// Setup: two users sharing a workspace + board.
const ana = await makeUser("Ana");
const ben = await makeUser("Ben");
let r = await api(ana.token, "POST", "/workspaces", { name: "Realtime Lab" });
const ws = r.json.workspace;
await api(ben.token, "POST", "/workspaces/join", { code: ws.joinCode });
r = await api(ana.token, "POST", `/workspaces/${ws.id}/boards`, { title: "Live board" });
const board = r.json.board;
const objectId = "rt_" + Math.random().toString(36).slice(2, 16);

// Connect sockets.
const anaSocket = io(SOCKET, { auth: { token: ana.token }, transports: ["websocket"] });
const benSocket = io(SOCKET, { auth: { token: ben.token }, transports: ["websocket"] });
await Promise.all([waitFor(anaSocket, "connect"), waitFor(benSocket, "connect")]);
check("both sockets connect with JWT auth", true);

// Bad token rejected.
const badSocket = io(SOCKET, { auth: { token: "garbage" }, transports: ["websocket"] });
const badErr = await waitFor(badSocket, "connect_error").catch(() => null);
check("invalid token rejected", badErr !== null && String(badErr.message).includes("unauthorized"));
badSocket.close();

// Workspace + board rooms.
let ack = await emitAck(anaSocket, "workspace:join", { workspaceId: ws.id });
check("ana joins workspace room", ack.ok === true);
ack = await emitAck(benSocket, "workspace:join", { workspaceId: ws.id });
check("ben joins workspace room", ack.ok === true);

ack = await emitAck(anaSocket, "board:join", { boardId: board.id });
check("ana joins board room", ack.ok === true);

const benSeesAna = waitFor(anaSocket, "presence:join");
ack = await emitAck(benSocket, "board:join", { boardId: board.id });
check("ben joins board; presence includes ana", ack.ok === true && ack.presence.some((p) => p.user.id === ana.id));
const joinEvent = await benSeesAna;
check("ana receives presence:join for ben", joinEvent.user.id === ben.id && typeof joinEvent.user.color === "string");

// RBAC: outsider cannot join.
const carl = await makeUser("Carl");
const carlSocket = io(SOCKET, { auth: { token: carl.token }, transports: ["websocket"] });
await waitFor(carlSocket, "connect");
ack = await emitAck(carlSocket, "board:join", { boardId: board.id });
check("non-member board:join refused", ack.ok === false);
carlSocket.close();

// Cursor relay.
const cursorSeen = waitFor(benSocket, "cursor:update");
anaSocket.emit("cursor:move", { boardId: board.id, x: 120, y: 240 });
const cursor = await cursorSeen;
check("cursor relayed to peer", cursor.userId === ana.id && cursor.x === 120 && cursor.y === 240);

// Object create sync.
const objectSeen = waitFor(benSocket, "objects:applied");
ack = await emitAck(anaSocket, "objects:op", {
  boardId: board.id,
  ops: [
    {
      kind: "create",
      object: {
        id: objectId,
        boardId: board.id,
        type: "STICKY",
        x: 50,
        y: 60,
        rotation: 0,
        width: 180,
        height: 180,
        zIndex: 1,
        groupId: null,
        frameId: null,
        locked: false,
        data: { text: "hello from ana", color: "#FDE68A" },
      },
    },
  ],
});
check("objects:op acked", ack.ok === true);
const applied = await objectSeen;
check(
  "create op broadcast to ben",
  applied.userId === ana.id && applied.ops[0].kind === "create" && applied.ops[0].object.data.text === "hello from ana",
);

// Update op (property-level patch) — broadcast goes to the *other* client.
const updateSeen = waitFor(anaSocket, "objects:applied");
ack = await emitAck(benSocket, "objects:op", {
  boardId: board.id,
  ops: [{ kind: "update", id: objectId, patch: { x: 300, data: { color: "#BBF7D0" } } }],
});
check("ben's update acked (editor rights)", ack.ok === true);
const updateApplied = await updateSeen;
check("update op broadcast to ana", updateApplied.userId === ben.id && updateApplied.ops[0].kind === "update");

// Persistence: REST read reflects both ops with merged data.
r = await api(ana.token, "GET", `/boards/${board.id}`);
const persisted = r.json.board.objects.find((o) => o.id === objectId);
check(
  "ops persisted with LWW merge (moved + recolored, text kept)",
  persisted && persisted.x === 300 && persisted.data.color === "#BBF7D0" && persisted.data.text === "hello from ana",
);

// Delete tombstone drops late updates.
await emitAck(anaSocket, "objects:op", { boardId: board.id, ops: [{ kind: "delete", id: objectId }] });
ack = await emitAck(benSocket, "objects:op", {
  boardId: board.id,
  ops: [{ kind: "update", id: objectId, patch: { x: 999 } }],
});
r = await api(ana.token, "GET", `/boards/${board.id}`);
check("tombstoned object stays deleted", !r.json.board.objects.some((o) => o.id === objectId));

// Selection tracking.
const selectionSeen = waitFor(benSocket, "selection:update");
anaSocket.emit("selection:change", { boardId: board.id, objectIds: ["a", "b"] });
const selection = await selectionSeen;
check("selection relayed", selection.userId === ana.id && selection.objectIds.length === 2);

// Chat over sockets + REST event fanout.
const chatSeen = waitFor(benSocket, "chat:new");
ack = await emitAck(anaSocket, "chat:send", { workspaceId: ws.id, body: "shipping the realtime layer 🚀" });
check("chat:send acked with message", ack.ok === true && ack.message.body.includes("realtime"));
const chatMsg = await chatSeen;
check("chat broadcast to workspace room", chatMsg.author.id === ana.id);

// Typing indicator.
const typingSeen = waitFor(benSocket, "chat:typing");
anaSocket.emit("chat:typing", { workspaceId: ws.id, isTyping: true });
const typing = await typingSeen;
check("typing indicator relayed", typing.user.id === ana.id && typing.isTyping === true);

// REST-created message also lands via domain events.
const restChatSeen = waitFor(anaSocket, "chat:new");
await api(ben.token, "POST", `/workspaces/${ws.id}/messages`, { body: "posted over REST" });
const restMsg = await restChatSeen;
check("REST message fans out through gateway", restMsg.body === "posted over REST");

// Notification event: ben mentions ana over REST.
const notifSeen = waitFor(anaSocket, "notification:new");
await api(ben.token, "POST", `/workspaces/${ws.id}/messages`, { body: "hey @ana", mentions: [ana.id] });
const notif = await notifSeen;
check("mention notification pushed to user room", notif.type === "MENTION");

// Presence leave.
const leaveSeen = waitFor(anaSocket, "presence:leave");
benSocket.close();
const leave = await leaveSeen;
check("disconnect broadcasts presence:leave", leave.userId === ben.id);

anaSocket.close();
console.log(failures === 0 ? "\nALL REALTIME CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
