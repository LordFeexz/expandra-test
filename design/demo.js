const $ = (s) => document.querySelector(s),
  app = $("#app"),
  d = $("dialog"),
  mobile = () => innerWidth < 760;
const e = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (n) => (n ? '<i data-lucide="' + n + '"></i>' : ""),
  btn = (a, n, t = "", c = "", title = "") =>
    `<button type="button" data-a="${a}" class="${c}" ${title ? 'aria-label="' + title + '" title="' + title + '"' : ""}>${icon(n)}${t}</button>`;
const logo = '<div class="logo"><i></i>Expandra</div>',
  close = btn("close", "x", "", "push mut", "Close");
const people = [
  "Alex Morgan",
  "Maya Chen",
  "Leo Park",
  "Nina Patel",
  "Sam Rivera",
];
const templates = ["Assistant", "Project Manager", "Developer", "Writer"].map(
  (name, i) => ({
    name,
    handle: ["AI", "PM", "Dev", "Writer"][i],
    prompt: [
      "Help the group coordinate work.",
      "Plan projects and deadlines.",
      "Help with technical decisions.",
      "Draft and edit documents.",
    ][i],
    tools: [true, true, true],
  }),
);
function face(i, size = 26) {
  if (i < 0) {
    let j = (-i - 1) % 4;
    return `<span class="agent" style="--size:${size}px;--c:${["var(--a)", "#eab55e", "#689ff9", "#44bea7"][j]}">${icon(["sparkles", "layers", "terminal", "feather"][j])}</span>`;
  }
  let [bg, hair, skin, shirt] = [
    ["#b8ccff", "#432e2d", "#f4b78e", "#4165bf"],
    ["#ffc2b7", "#29202c", "#ffd2ad", "#e55e45"],
    ["#b3e3ce", "#202533", "#efad77", "#207c79"],
    ["#e2c5fa", "#351e27", "#bb7653", "#7836aa"],
    ["#ffda92", "#8a4528", "#f5c29c", "#a14e3a"],
  ][i];
  return `<span class="avatar" style="--size:${size}px"><svg viewBox="0 0 40 40"><path fill="${bg}" d="M0 0H40V40H0Z"/><rect x="8" y="5" width="24" height="${i % 2 ? 30 : 19}" rx="11" fill="${hair}"/><path fill="${shirt}" d="M4 42Q5 29 20 29T36 42"/><path fill="${skin}" d="M17 26h6v7h-6zM11 14Q20 12 23 9L29 15V21Q28 30 20 30T11 21Z"/><path fill="${hair}" d="${i % 2 ? "M10 17Q14 0 26 9L31 17H20L17 13V17Z" : "M9 16Q5 6 14 6Q19 1 24 5Q34 3 30 16L24 11Q18 16 9 16"}"/><path stroke="#352333" stroke-linecap="round" d="M16 19v1m8-1v1M18 24q2 2 4 0" fill="none"/>${i === 2 ? '<path stroke="#222" fill="none" d="M12 17h7v5h-7zM21 17h7v5h-7z"/>' : ""}</svg></span>`;
}
let rooms = [],
  r,
  tab = 0,
  doc = null,
  filter = {},
  fold = { 2: true },
  drawer = false,
  left = true,
  right = true,
  reply = null,
  timer;
const states = ["To do", "In progress", "Completed"],
  priorities = ["Low", "Medium", "High"];
function room(name, members = [0]) {
  return {
    name,
    members,
    agents: structuredClone(templates),
    tasks: [],
    docs: [],
    msgs: [],
    draft: "",
    link: Math.random().toString(36).slice(2),
  };
}
function task(title, who = 0, status = 0, priority = 1, due = "") {
  return { title, who, status, priority, due, description: "", link: -1 };
}
rooms = ["Website launch", "Design studio", "General", "Growth ideas"].map(
  (n) => room(n, [0, 1, 2, 3, 4]),
);
r = rooms[0];
r.docs = [
  {
    title: "Landing page brief",
    versions: [
      "# Website launch\n\n**Goal**\nHelp small teams plan a launch together.\n\n## Sections\nHero, product walkthrough, pricing and signup.",
    ],
  },
  {
    title: "Launch checklist",
    versions: [
      "# Before Friday\n\n- Check mobile layout\n- Test the signup flow\n- Review copy",
    ],
  },
];
r.tasks = [
  task("Design hero section", 1, 1, 2, "Today"),
  task("Write launch copy", 3, 1, 1, "Tomorrow"),
  task("Review mobile layouts", 0, 0, 2, "Friday"),
  task("Set up analytics", 2, 0, 1, "Friday"),
  task("Prepare social posts", 4, 0, 0, "Monday"),
  task("Approve the wireframes", 0, 2),
  task("Define page structure", 1, 2),
];
const proposal = () => [
  task(
    "Build landing page frontend",
    r.members.includes(2) ? 2 : 0,
    0,
    2,
    "Friday",
  ),
  task("Connect signup API", 0, 0, 2, "Friday"),
];
r.msgs = [
  [1, "The landing page designs are ready! Can we ship by Friday?"],
  [2, "I can take the frontend. Alex, can you handle the signup API?"],
  [
    0,
    "Yes, I’ll take the API. @AI create tasks for us based on this discussion.",
  ],
  [-1, "I’ve drafted two tasks for Friday. Ready to add them to the group?"],
].map(([who, text], i) => ({
  who,
  text,
  time: "10:" + [12, 14, 15, 15][i] + " AM",
}));
r.msgs[3].plan = proposal();
function motion(el, vars) {
  if (el && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    gsap.from(el, { duration: 0.21, ease: "power2.out", ...vars });
}
function toast(s) {
  clearTimeout(timer);
  $("#toast").textContent = s;
  motion($("#toast"), { y: 8, opacity: 0 });
  timer = setTimeout(() => ($("#toast").textContent = ""), 2300);
}
const names = (i) => (i < 0 ? r.agents[-i - 1].name : people[i]),
  person = (i) => face(i, 18) + e(people[i].split(" ")[0]);
function side() {
  const group = (label, add, rows) =>
    `<div class="row label">${label}${add ? btn(add, "plus", "", "push", "Add " + label) : ""}</div>` +
    rows.join("");
  return `<aside><header>${logo}${btn("left", "panel-left", "", "push", "Toggle navigation")}</header><div class="scroll">
${btn("search", "search", "Search", "item outline")}
${group(
  "Groups",
  "new",
  rooms.map((g, i) =>
    btn("room:" + i, "hash", e(g.name), "item " + (g === r ? "active" : "")),
  ),
)}
${group(
  "Members · " + r.members.length,
  "invite",
  r.members.map((i) =>
    btn(
      "person:" + i,
      "",
      face(i) + e(people[i]) + (i ? "" : " <small>you</small>"),
      "item",
    ),
  ),
)}
${group(
  "AI agents",
  "agent",
  r.agents.map((a, i) =>
    btn("agent:" + i, "", face(-1 - i) + e(a.name), "item"),
  ),
)}
</div><footer>${btn("profile", "", face(0, 30) + e(people[0]), "item")}${btn("theme", document.body.className ? "moon" : "sun", "", "push", "Switch theme")}</footer></aside>`;
}
function md(t) {
  return e(t)
    .replace(/^#{1,3} (.+)$/gm, "<h3>$1</h3>")
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/@[\w]+/g, "<mark>$&</mark>")
    .replaceAll("\n", "<br>");
}
function message(m, i) {
  let a = m.who < 0,
    plan = m.plan;
  return `<article class="row msg" id="m${i}">${face(m.who, 36)}<div class="body"><div class="row by"><b>${e(names(m.who))}</b>${a ? '<b class="badge">AI</b>' : ""}<small>${m.time}</small>${btn("more:" + i, "ellipsis", "", "push more", "Message actions")}</div>
${m.reply != null ? "<blockquote>" + e(r.msgs[m.reply].text.slice(0, 90)) + "</blockquote>" : ""}<span class="copy">${md(m.text)}</span>
${m.running ? '<span class="purple"> ▍</span>' + btn("stop:" + i, "square", "Stop", "outline") : ""}
${
  plan
    ? `<div class="proposal"><div class="row purple">${icon("list-checks")}<b>${m.file ? "Proposed artifact" : "Proposed tasks · " + plan.length}</b></div>
${plan.map((t) => `<div><b>${e(t.title)}</b>${m.file ? "<p>" + md(t.body) + "</p>" : `<small class="row">${person(t.who)} · ${icon("calendar-days")} ${e(t.due)} · High</small>`}</div>`).join("")}
<div class="row">${m.result ? '<b class="good">' + m.result + "</b>" : btn("approve:" + i, "check", "Approve", "primary") + btn("reject:" + i, "", "Reject", "outline")}</div></div>`
    : ""
}</div></article>`;
}
function tasks() {
  return (
    `<div class="row">${btn("filter", "list-filter", Object.keys(filter).length ? "Filtered" : "All tasks", "mut")}${btn("task", "plus", "New task", "outline push")}</div>` +
    [1, 0, 2]
      .map((j) => {
        let list = r.tasks
          .map((t, i) => ({ ...t, i }))
          .filter(
            (t) =>
              t.status === j &&
              Object.entries(filter).every(([k, v]) => t[k] == v),
          );
        if (!list.length) return "";
        return (
          btn(
            "fold:" + j,
            fold[j] ? "chevron-right" : "chevron-down",
            states[j] + " <small>" + list.length + "</small>",
            "group",
          ) +
          (fold[j]
            ? ""
            : list
                .map(
                  (t) =>
                    `<div class="row task">${btn("check:" + t.i, ["circle", "circle-dashed", "circle-check"][j], "", "check " + ["", "progress", "done"][j], "Toggle " + e(t.title))}${btn("task:" + t.i, "", e(t.title) + `<small class="row">${t.who < 0 ? "Unassigned" : person(t.who)} ${t.due ? " · " + e(t.due) : ""}<span class="push" style="color:${["var(--mut)", "#d5a342", "var(--red)"][t.priority]}">${icon(["signal-low", "signal-medium", "signal-high"][t.priority])}</span></small>`, "detail")}</div>`,
                )
                .join(""))
        );
      })
      .join("") +
    (!r.tasks.length
      ? ' <p class="mut">No tasks yet. Add one or ask @AI in chat.</p>'
      : Object.keys(filter).length
        ? btn("clear", "", "Clear filters", "purple")
        : "")
  );
}
function files() {
  if (doc == null)
    return (
      btn("file", "plus", "New artifact", "outline") +
      "<br>" +
      (r.docs
        .map((x, i) =>
          btn(
            "file:" + i,
            "file-text",
            e(x.title) +
              '<small class="push">v' +
              x.versions.length +
              "</small>",
            "item",
          ),
        )
        .join("") || "No shared documents yet.")
    );
  let f = r.docs[doc];
  return (
    btn("back", "arrow-left", "Artifacts", "mut") +
    `<form id="file"><input required name="title" aria-label="Title" placeholder="Document title" value="${e(f?.title)}"><textarea class="editor" name="body" required aria-label="Markdown" placeholder="Write Markdown…">${e(f?.versions.at(-1))}</textarea><div class="row">${btn("preview", "eye", "Preview")}${f ? btn("history", "history", "", "", "Versions") : ""}<button class="primary push">Save</button></div></form>`
  );
}
function render(bottom = false) {
  let y = $(".feed")?.scrollTop || 0,
    sy = $("aside .scroll")?.scrollTop || 0;
  app.className = [
    drawer ? "drawer" : "",
    !left ? "hideLeft" : "",
    !right ? "hideRight" : "",
    tab ? "tools" : "",
    doc != null ? "wide" : "",
  ].join(" ");
  app.innerHTML =
    (drawer ? btn("left", "", "", "shade", "Close navigation") : "") +
    side() +
    `<main><header>${btn("left", "menu", "", left ? "hideNav" : "", "Open groups")}<span class="mut row">${icon("hash")}</span><b>${e(r.name)}</b>${btn("invite", "user-plus", "", "push", "Invite people")}${btn("options", "ellipsis", "", "", "Group settings")}${btn("right", "panel-right", "", "desktop", "Toggle side panel")}</header>
<div class="scroll feed">${r.msgs.length ? '<div class="row day">Today</div>' + r.msgs.map(message).join("") : "<br>Start the conversation with your group."}</div>
<div class="composer">${reply != null ? '<div class="row">Reply to ' + e(names(r.msgs[reply].who)) + btn("cancel", "x", "", "push", "Cancel reply") + "</div>" : ""}<textarea aria-label="Message" placeholder="Message #${e(r.name)}">${e(r.draft)}</textarea><footer>${btn("mention", "at-sign", "", "", "Mention")}${btn("assistant", "sparkles", "Ask AI", "purple")}${btn("send", "arrow-up", "", "primary send push", "Send")}</footer></div></main>
<section><header>${btn("tab:1", "list-checks", "Tasks", "tab " + (tab !== 2 ? "selected" : ""))}${btn("tab:2", "files", "Artifacts", "tab " + (tab === 2 ? "selected" : ""))}${btn("right", "panel-right-close", "", "push desktop", "Close panel")}</header><div class="scroll pad">${tab === 2 ? files() : tasks()}</div></section>
<nav>${["Chat", "Tasks", "Artifacts"].map((x, i) => btn("tab:" + i, ["message-square", "list-checks", "files"][i], x, i === tab ? "selected" : "mut")).join("")}</nav>`;
  lucide.createIcons();
  let feed = $(".feed");
  feed.scrollTop = bottom ? feed.scrollHeight : y;
  $("aside .scroll").scrollTop = sy;
}
function modal(title, body) {
  d.innerHTML =
    '<div class="row"><h2>' +
    e(title) +
    "</h2>" +
    close +
    '</div><div class="stack">' +
    body +
    "</div>";
  lucide.createIcons();
  if (!d.open) d.showModal();
  motion(d, { y: 18, opacity: 0 });
}
const field = (key, label, value = "", type = "text", optional = false) =>
  `<label>${label}<input name="${key}" type="${type}" value="${e(value)}" ${optional ? "" : "required"}></label>`;
const select = (key, label, items, val) =>
  `<label>${label}<select name="${key}">${items.map(([k, v]) => `<option value="${k}" ${k == val ? "selected" : ""}>${e(v)}</option>`).join("")}</select></label>`;
function form(title, body, fn, save = "Save", extra = "") {
  modal(
    title,
    "<form>" +
      body +
      '<button class="primary">' +
      save +
      "</button></form>" +
      extra,
  );
  $("dialog form").onsubmit = (ev) => {
    ev.preventDefault();
    let data = Object.fromEntries(new FormData(ev.target));
    d.close();
    fn(data);
  };
}
function switchTo(g) {
  r = g;
  drawer = false;
  doc = reply = null;
  filter = {};
  tab = 0;
  render(true);
}
function insert(s) {
  tab = 0;
  drawer = false;
  r.draft += s + " ";
  render(true);
  $(".composer textarea").focus();
}
function send() {
  let text = r.draft.trim();
  if (!text) return;
  let time = new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    }),
    who = r.msgs[reply]?.who;
  let idx = r.agents.findIndex((a) =>
    text
      .toLowerCase()
      .split(/[^@\w]+/)
      .includes("@" + a.handle.toLowerCase()),
  );
  r.msgs.push({ text, time, who: 0, reply });
  r.draft = "";
  reply = null;
  if (idx < 0 && who < 0) idx = -who - 1;
  if (idx < 0) {
    render(true);
    motion($(".msg:last-child"), { y: 7, opacity: 0 });
    return;
  }
  let g = r,
    m = { text: "", who: -idx - 1, time, running: true },
    file = /artifact|brief|document/i.test(text),
    create = /create|draft|add|assign|plan/i.test(text),
    plan = create
      ? file
        ? [
            {
              title: g.name + " brief",
              body: "**Goal**\nShip the first version by Friday.\n\nReview the layout and test signup before launch.",
            },
          ]
        : proposal()
      : null;
  if (plan && !g.agents[idx].tools[file ? 2 : 1]) plan = null;
  let response = plan
    ? "Here’s my draft for your review."
    : /list/i.test(text) && g.agents[idx].tools[1]
      ? g.tasks.map((t) => "• " + t.title).join("\n") ||
        "There are no tasks yet."
      : g === rooms[0] && g.tasks.length
        ? "The team is aiming for Friday. Leo volunteered for the frontend and Alex will handle the signup API."
        : "I can draft a sample plan. Try “create tasks” or “draft a brief”.";
  g.msgs.push(m);
  render(true);
  let k = 0,
    interval = setInterval(() => {
      if (!m.running) {
        clearInterval(interval);
        return;
      }
      m.text = response.slice(0, (k += 2));
      if (k >= response.length) {
        clearInterval(interval);
        m.running = false;
        m.plan = plan;
        m.file = file;
      }
      if (g === r) {
        let el = $("#m" + g.msgs.indexOf(m)),
          feed = $(".feed"),
          stick = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 64;
        if (m.running) el.querySelector(".copy").textContent = m.text;
        else {
          el.outerHTML = message(m, g.msgs.indexOf(m));
          lucide.createIcons();
        }
        if (stick) feed.scrollTop = feed.scrollHeight;
      }
    }, 65);
}
const pairs = (x) => Object.entries(x),
  members = () => [[-1, "Unassigned"], ...r.members.map((i) => [i, people[i]])];
function action(a) {
  let [key, id] = a.split(":"),
    i = Number(id),
    m = r.msgs[i],
    t = r.tasks[i],
    agent = r.agents[i];
  if (key === "copy") {
    navigator.clipboard
      ?.writeText($("#url").value)
      .then(() => {
        $("[data-a=copy]").textContent = "Copied";
      })
      .catch(() => $("#url").select());
    return;
  }
  d.close();
  switch (key) {
    case "close":
      return;
    case "left":
      if (innerWidth < 1050) drawer = !drawer;
      else left = !left;
      render();
      return motion($("aside"), { x: -24, opacity: 0 });
    case "right":
      right = !right;
      render();
      return motion($("section"), { x: 18, opacity: 0 });
    case "theme":
      document.body.classList.toggle("light");
      break;
    case "room":
      return switchTo(rooms[i]);
    case "tab":
      tab = i;
      right = true;
      doc = null;
      render(i === 0);
      return motion($(i ? "section .pad" : ".feed"), { y: 6, opacity: 0 });
    case "new":
      return form(
        "Create group",
        field("name", "Group name"),
        (x) => {
          rooms.push(room(x.name));
          switchTo(rooms.at(-1));
        },
        "Create group",
        btn("join", "link", "Join via link"),
      );
    case "join":
      return form(
        "Join a group",
        field("link", "Demo invitation link"),
        (x) => {
          let g = rooms.find((g) => x.link === link(g));
          if (!g)
            return modal(
              "Invitation unavailable",
              "This link is invalid or expired." +
                btn("join", "", "Try again", "outline"),
            );
          modal(
            "Join " + g.name + "?",
            "You’ll see all previous messages, tasks and artifacts." +
              btn("joinroom:" + rooms.indexOf(g), "", "Join group", "primary"),
          );
        },
        "Continue",
      );
    case "joinroom":
      if (!rooms[i].members.includes(0)) rooms[i].members.push(0);
      return switchTo(rooms[i]);
    case "invite":
      return modal(
        "Invite to " + r.name,
        'Demo link · valid for 7 days<input id="url" readonly value="' +
          link(r) +
          '">' +
          btn("copy", "copy", "Copy link", "primary") +
          btn("renew", "refresh-cw", "Revoke and replace"),
      );
    case "renew":
      r.link = room("").link;
      return action("invite");
    case "options":
      return form(
        "Group settings",
        field("name", "Group name", r.name),
        (x) => {
          r.name = x.name;
          render();
        },
        "Save",
        btn("invite", "link", "Invite members") +
          btn("leave", "log-out", "Leave group"),
      );
    case "leave":
      return modal(
        "Leave this group?",
        "You’ll need an invite to return." +
          btn("confirm", "", "Leave group", "outline"),
      );
    case "confirm":
      rooms.splice(rooms.indexOf(r), 1);
      if (rooms.length) return switchTo(rooms[0]);
      app.innerHTML = "";
      return action("welcome");
    case "profile":
      return modal(
        people[0],
        btn("theme", "sun", "Switch theme") +
          btn("welcome", "house", "Onboarding preview") +
          btn("login", "log-out", "Sign out"),
      );
    case "login":
    case "register":
      return form(
        key === "login" ? "Sign in" : "Create account",
        logo +
          "<small>Prototype only. Use fictional details.</small>" +
          (key === "register" ? field("name", "Display name") : "") +
          field("email", "Email", "", "email") +
          field("password", "Password", "", "password"),
        () => action("welcome"),
        "Continue",
        btn(
          key === "login" ? "register" : "login",
          "",
          key === "login" ? "Create account" : "Sign in",
        ),
      );
    case "welcome":
      return modal(
        "Welcome to Expandra",
        btn("new", "plus", "Create a group", "primary") +
          btn("join", "link", "Join via link", "outline") +
          (rooms.length ? btn("room:0", "", "Return to demo") : ""),
      );
    case "person":
      return modal(
        people[i],
        btn("ping:" + i, "at-sign", "Mention in chat", "outline"),
      );
    case "mention":
      return modal(
        "Mention",
        r.members
          .map((j) => btn("ping:" + j, "", face(j) + e(people[j]), "item"))
          .join("") + btn("assistant", "sparkles", "AI agents"),
      );
    case "ping":
      return insert("@" + people[i].split(" ")[0]);
    case "assistant":
      return modal(
        "Ask an agent",
        r.agents
          .map((x, j) =>
            btn(
              "call:" + j,
              "",
              face(-1 - j) + e(x.name) + " <small>@" + e(x.handle) + "</small>",
              "item",
            ),
          )
          .join(""),
      );
    case "call":
      return insert("@" + agent.handle);
    case "agent":
      return form(
        agent ? "Edit agent" : "Create agent",
        field("name", "Name", agent?.name) +
          field("handle", "Mention without @", agent?.handle) +
          '<label>Instructions<textarea name="prompt" required>' +
          e(agent?.prompt) +
          "</textarea></label>" +
          ["Read conversation history", "Manage tasks", "Manage artifacts"]
            .map(
              (v, j) =>
                '<label class="row"><input name="t' +
                j +
                '" type="checkbox" ' +
                (agent?.tools[j] === false ? "" : "checked") +
                ">" +
                v +
                "</label>",
            )
            .join(""),
        (x) => {
          if (
            !/^\w+$/.test(x.handle) ||
            r.agents.some(
              (y) =>
                y !== agent &&
                y.handle.toLowerCase() === x.handle.toLowerCase(),
            )
          )
            return toast("Choose a unique handle with letters or digits");
          let b = { ...x, tools: [0, 1, 2].map((j) => !!x["t" + j]) };
          if (agent) Object.assign(agent, b);
          else r.agents.push(b);
          render();
        },
        "Save agent",
        agent ? btn("call:" + i, "at-sign", "Mention in chat") : "",
      );
    case "search":
      return form(
        "Search",
        field("q", "Groups and current conversation"),
        ({ q }) => {
          let has = (s) => s.toLowerCase().includes(q.toLowerCase());
          modal(
            "Results",
            rooms
              .map((g, j) =>
                has(g.name) ? btn("room:" + j, "hash", e(g.name)) : "",
              )
              .join("") +
              r.msgs
                .map((v, j) =>
                  has(v.text)
                    ? btn("jump:" + j, "message-square", e(v.text))
                    : "",
                )
                .join("") || "No matches",
          );
        },
        "Search",
      );
    case "jump":
      drawer = false;
      tab = 0;
      render();
      $("#m" + i).scrollIntoView();
      return;
    case "more":
      return modal(
        "Message",
        btn("reply:" + i, "reply", "Reply") +
          (m.who === 0
            ? btn("edit:" + i, "pencil", "Edit") +
              btn("delete:" + i, "trash", "Delete")
            : ""),
      );
    case "reply":
      reply = i;
      return insert("");
    case "edit":
      return form("Edit message", field("text", "Message", m.text), (x) => {
        m.text = x.text;
        render();
      });
    case "delete":
      m.text = "Message deleted";
      break;
    case "cancel":
      reply = null;
      break;
    case "send":
      return send();
    case "stop":
      m.running = false;
      m.text += " (Stopped)";
      break;
    case "approve":
    case "reject":
      if (m.result) return;
      if (key === "approve") {
        if (m.file)
          r.docs.push({ title: m.plan[0].title, versions: [m.plan[0].body] });
        else r.tasks.push(...structuredClone(m.plan));
        m.result = m.file
          ? "✓ Artifact saved"
          : "✓ " + m.plan.length + " tasks created";
        filter = {};
        fold[0] = false;
        if (!mobile()) {
          tab = m.file ? 2 : 1;
          right = true;
          doc = null;
        }
      } else m.result = "Rejected";
      render(true);
      motion($("#m" + i + " .good"), { opacity: 0, y: 5 });
      return toast(m.result);
    case "fold":
      fold[i] = !fold[i];
      break;
    case "check":
      t.status = t.status === 2 ? 0 : 2;
      render();
      motion($(".group"), { x: 4 });
      return toast(t.status === 2 ? "Task completed" : "Task reopened");
    case "clear":
      filter = {};
      break;
    case "filter":
    case "task": {
      let f = key === "filter",
        v = f ? filter : t || task(""),
        pick = (k, l, items) =>
          select(k, l, f ? [["", "Any"], ...items] : items, v[k] ?? "");
      return form(
        f ? "Filter tasks" : t ? "Task details" : "New task",
        (f
          ? ""
          : field("title", "Title", v.title) +
            field("description", "Description", v.description, "text", true) +
            field("due", "Due date", v.due, "text", true) +
            pick("link", "Artifact", [
              [-1, "None"],
              ...r.docs.map((x, j) => [j, x.title]),
            ])) +
          pick("who", "Assignee", members()) +
          pick("priority", "Priority", pairs(priorities)) +
          pick("status", "Status", pairs(states)),
        (x) => {
          if (f)
            filter = Object.fromEntries(pairs(x).filter(([, s]) => s !== ""));
          else {
            for (let k of ["who", "status", "priority", "link"]) x[k] = +x[k];
            if (t) Object.assign(t, x);
            else r.tasks.push(x);
            fold[x.status] = false;
            filter = {};
          }
          render();
        },
        f ? "Apply filters" : "Save task",
        t ? btn("remove:" + i, "trash", "Delete task") : "",
      );
    }
    case "remove":
      r.tasks.splice(i, 1);
      break;
    case "file":
      doc = id == null ? r.docs.length : i;
      break;
    case "back":
      doc = null;
      break;
    case "preview":
      return modal("Preview", "<div>" + md($(".editor").value) + "</div>");
    case "history":
      return modal(
        "Version history",
        r.docs[doc].versions
          .map((v, j) => btn("version:" + j, "history", "Version " + (j + 1)))
          .reverse()
          .join(""),
      );
    case "version":
      $(".editor").value = r.docs[doc].versions[i];
      return toast("Loaded into editor. Save to restore.");
  }
  render();
}
const link = (g) => "https://expandra.example/join/" + g.link;
document.onclick = (ev) => {
  let b = ev.target.closest("[data-a]");
  if (b) action(b.dataset.a);
};
document.oninput = (ev) => {
  if (ev.target.matches(".composer textarea")) r.draft = ev.target.value;
};
document.onkeydown = (ev) => {
  if (
    ev.key === "Enter" &&
    !ev.shiftKey &&
    !ev.isComposing &&
    ev.target.matches(".composer textarea") &&
    !mobile()
  ) {
    ev.preventDefault();
    send();
  }
  if (ev.key === "Escape" && !d.open && drawer) action("left");
};
app.onsubmit = (ev) => {
  ev.preventDefault();
  let x = Object.fromEntries(new FormData(ev.target));
  let f = (r.docs[doc] ??= { versions: [] });
  f.title = x.title;
  f.versions.push(x.body);
  doc = null;
  render();
  toast("Artifact saved");
};
render(true);
