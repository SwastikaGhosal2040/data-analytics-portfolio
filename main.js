const $ = (id) => document.getElementById(id);
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + "%" : "n/a");
const state = { month: -1, dept: -1 };

// Add up the rows that match a filter
function total(match) {
  const t = { n: 0, late: 0, leave: 0, hours: 0 };
  for (const [month, dept, day, mode, n, late, leave, hours] of DATA.rows) {
    if (state.month >= 0 && month !== state.month) continue;
    if (!match({ dept, day, mode })) continue;
    t.n += n; t.late += late; t.leave += leave; t.hours += hours;
  }
  return t;
}
const inDept = (r) => state.dept < 0 || r.dept === state.dept;
const hoursPerDay = (t) => (t.hours / (t.n - t.leave)).toFixed(1);

DATA.departments.forEach((name, i) => $("dept").add(new Option(name, i)));

// Departments are listed from most to least late over the whole quarter
const lateShare = (i) => { const t = total((r) => r.dept === i); return t.late / t.n; };
$("depts").innerHTML = DATA.departments.map((name, i) => [name, i])
  .sort((a, b) => lateShare(b[1]) - lateShare(a[1]))
  .map(([name, i]) => `<button type="button" data-dept="${i}"><span>${name}</span><b></b><i></i></button>`).join("");
$("week").innerHTML = DATA.weekdays.map((d) => `<div><b></b><i></i><span>${d.slice(0, 3)}</span></div>`).join("");
$("mode").innerHTML = "<dl>" + ["Office", "Home", "Client site"]
  .map((m) => `<div class="row hi"><dt>${m}</dt><dd><i></i><b></b></dd></div>`).join("") + "</dl>";

function draw() {
  const all = total(inDept);
  $("k-n").textContent = all.n.toLocaleString("en-IN");
  $("k-att").textContent = pct(all.n - all.leave, all.n);
  $("k-late").textContent = pct(all.late, all.n);
  $("k-hrs").textContent = hoursPerDay(all);
  $("scope").textContent = (state.dept < 0 ? "All departments" : DATA.departments[state.dept]) + ", "
    + (state.month < 0 ? "all months" : DATA.months[state.month]);

  // Bars share a fixed 0 to 80% scale, so they stay comparable when a filter changes
  [...$("week").children].forEach((el, day) => {
    const t = total((r) => inDept(r) && r.day === day);
    el.querySelector("b").textContent = pct(t.late, t.n);
    el.querySelector("i").style.height = (100 * t.late / t.n / 80 * 165) + "px";
  });
  $("mode").querySelectorAll(".row").forEach((el, mode) => {
    const t = total((r) => inDept(r) && r.mode === mode);
    el.querySelector("b").textContent = pct(t.late, t.n);
    el.querySelector("i").style.width = (t.n ? 100 * t.late / t.n / 0.8 : 0) + "%";
  });

  $("depts").classList.toggle("some", state.dept >= 0);
  $("tbl").innerHTML = "";
  DATA.departments.forEach((name, i) => {
    const t = total((r) => r.dept === i);
    const b = $("depts").querySelector(`[data-dept="${i}"]`);
    b.querySelector("b").textContent = pct(t.late, t.n);
    b.querySelector("i").style.width = (100 * t.late / t.n / 0.8) + "%";
    b.setAttribute("aria-pressed", state.dept === i);
    $("tbl").insertAdjacentHTML("beforeend", `<tr><td>${name}</td><td>${t.n.toLocaleString("en-IN")}</td><td>${pct(t.n - t.leave, t.n)}</td><td>${pct(t.late, t.n)}</td><td>${hoursPerDay(t)}</td></tr>`);
  });
  $("dept").value = state.dept;
  document.querySelectorAll("[data-month]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.month === state.month));
}

document.querySelectorAll("[data-month]").forEach((b) => b.addEventListener("click", () => { state.month = +b.dataset.month; draw(); }));
$("dept").addEventListener("change", (e) => { state.dept = +e.target.value; draw(); });
$("depts").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  state.dept = state.dept === +b.dataset.dept ? -1 : +b.dataset.dept;
  draw();
});

// Project filters
const filters = document.querySelectorAll("[data-filter]");
filters.forEach((b) => b.addEventListener("click", () => {
  filters.forEach((x) => x.setAttribute("aria-pressed", x === b));
  document.querySelectorAll(".card").forEach((c) => {
    c.hidden = b.dataset.filter !== "all" && !c.dataset.tags.split(" ").includes(b.dataset.filter);
  });
}));

draw();
