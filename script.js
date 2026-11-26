const MODS = {
  dashboard: { n: "Dashboard", p: ["paciente", "profissional", "admin"] },
  historico: { n: "Meu histórico", p: ["paciente"] },
  cadastro: { n: "Meus dados", p: ["paciente"] },
  pacientes: { n: "Pacientes", p: ["profissional", "admin"] },
  agenda: { n: "Agenda", p: ["paciente", "profissional", "admin"] },
  telemedicina: { n: "Telemedicina", p: ["paciente", "profissional"] },
  internacoes: { n: "Internações", p: ["profissional", "admin"] },
  admin: { n: "Administração", p: ["admin"] }
};
const NOMES = { paciente: "Perfil: Paciente", profissional: "Perfil: Profissional de saúde", admin: "Perfil: Administrador" };
const EU = "Maria Souza";
const MED = ["Dra. Ana Torres", "Dr. Carlos Meira"];
const STATUS = ["Livre", "Ocupado", "Limpeza"];

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = d => d.split("-").reverse().join("/");
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* armazenamento indisponível */ } };
const hoje = new Date().toISOString().slice(0, 10);

const db = {
  pac: load("sg_pac", [
    { nome: "Maria Souza", nasc: "1980-03-12", tel: "(43) 90000-0001" },
    { nome: "João Lima", nasc: "1992-07-25", tel: "(43) 90000-0002" }
  ]),
  age: load("sg_age", [
    { data: hoje, hora: "09:00", med: MED[0], pac: "Maria Souza", st: "Agendada" },
    { data: hoje, hora: "10:30", med: MED[1], pac: "João Lima", st: "Agendada" }
  ]),
  lei: load("sg_lei", Array.from({ length: 12 }, (_, i) => (i % 3 === 0 || i % 5 === 0 ? "Ocupado" : "Livre"))),
  hist: load("sg_hist", ["Consulta de rotina: exames de sangue solicitados", "Vacinação atualizada"]),
  pro: load("sg_pro", [
    { nome: "Dra. Ana Torres", func: "Médico(a)" },
    { nome: "Dr. Carlos Meira", func: "Médico(a)" },
    { nome: "Bianca Rocha", func: "Enfermeiro(a)" }
  ]),
  log: load("sg_log", [])
};
let perfil = null;

function log(acao) {
  db.log.unshift(new Date().toLocaleString("pt-BR") + " | " + perfil + " | " + acao);
  db.log = db.log.slice(0, 50);
  save("sg_log", db.log);
}
let tAviso;
function aviso(msg) {
  $("#aviso").textContent = msg;
  clearTimeout(tAviso);
  tAviso = setTimeout(() => { $("#aviso").textContent = ""; }, 4000);
}
function linhasPac(q) {
  return db.pac.filter(p => p.nome.toLowerCase().includes(q.toLowerCase()))
    .map(p => `<tr><td>${esc(p.nome)}</td><td>${fmt(p.nasc)}</td><td>${esc(p.tel || "-")}</td></tr>`).join("")
    || "<tr><td colspan='3'>Nenhum paciente encontrado.</td></tr>";
}
const ocupados = () => db.lei.filter(l => l === "Ocupado").length;

const T = {
  dashboard() {
    const ag = db.age.filter(a => a.st === "Agendada").length;
    const lim = db.lei.filter(l => l === "Limpeza").length;
    let h = `<div class="cards"><div><span>Consultas agendadas</span><strong>${ag}</strong></div>
      <div><span>Leitos ocupados</span><strong>${Math.round(ocupados() / db.lei.length * 100)}%</strong></div>
      <div><span>Alertas</span><strong>${lim}</strong><small>leitos aguardando limpeza</small></div></div>`;
    if (perfil === "paciente") h += `<h3>Notificações</h3><ul class="lista"><li>Confirme sua próxima consulta na Agenda.</li><li>Seu histórico clínico está em "Meu histórico".</li></ul>`;
    return h;
  },
  historico() {
    return `<h3>Histórico clínico</h3><ul class="lista">${db.hist.map(h => `<li>${esc(h)}</li>`).join("")}</ul>`;
  },
  cadastro() {
    const p = db.pac.find(x => x.nome === EU) || { nome: EU, nasc: "1980-03-12", tel: "" };
    return `<form data-f="meu" class="form"><label>Nome<input name="nome" value="${esc(p.nome)}" readonly></label>
      <label>Nascimento<input name="nasc" type="date" value="${p.nasc}" required></label>
      <label>Telefone<input name="tel" type="tel" value="${esc(p.tel || "")}"></label><button class="btn">Salvar meus dados</button></form>`;
  },
  pacientes() {
    return `<form data-f="pac" class="form"><label>Nome<input name="nome" required></label>
      <label>Nascimento<input name="nasc" type="date" required></label>
      <label>Telefone<input name="tel" type="tel"></label><button class="btn">Cadastrar paciente</button></form>
      <label class="busca">Buscar paciente<input id="busca" type="search"></label>
      <div class="tab"><table><caption>Pacientes cadastrados</caption><thead><tr><th scope="col">Nome</th><th scope="col">Nascimento</th><th scope="col">Telefone</th></tr></thead>
      <tbody id="tbPac">${linhasPac("")}</tbody></table></div>`;
  },
  agenda() {
    const ver = perfil === "paciente" ? db.age.filter(a => a.pac === EU) : db.age;
    const f = perfil === "paciente" ? `<form data-f="age" class="form"><label>Data<input name="data" type="date" min="${hoje}" required></label>
      <label>Hora<input name="hora" type="time" required></label>
      <label>Médico<select name="med">${MED.map(m => `<option>${m}</option>`).join("")}</select></label>
      <button class="btn">Agendar consulta</button></form>` : "";
    const linhas = ver.map(a => `<tr><td>${fmt(a.data)}</td><td>${esc(a.hora)}</td><td>${esc(a.med)}</td><td>${esc(a.pac)}</td><td>${a.st}</td>
      <td>${a.st === "Agendada" && perfil !== "admin" ? `<button class="btn sec" data-cancel="${db.age.indexOf(a)}">Cancelar</button>` : "-"}</td></tr>`).join("");
    return f + `<div class="tab"><table><caption>Consultas</caption><thead><tr><th scope="col">Data</th><th scope="col">Hora</th><th scope="col">Médico</th><th scope="col">Paciente</th><th scope="col">Situação</th><th scope="col">Ação</th></tr></thead>
      <tbody>${linhas || "<tr><td colspan='6'>Nenhuma consulta. Use o formulário para agendar.</td></tr>"}</tbody></table></div>`;
  },
  telemedicina() {
    return `<div class="video"><p id="vst" role="status">Sala desconectada</p></div>
      <p><button class="btn" data-tele="1">Entrar na sala</button> <button class="btn sec" data-tele="0">Encerrar</button></p>
      <p class="nota">Videochamada segura e criptografada (simulação visual).</p>` +
      (perfil === "profissional" ? `<form data-f="pront" class="form col"><label>Registro no prontuário<textarea name="pront" rows="3" required></textarea></label>
      <label>Receita digital<textarea name="rec" rows="3"></textarea></label><button class="btn">Salvar atendimento</button></form>` : "");
  },
  internacoes() {
    return `<p>Selecione um leito para alterar o status (Livre, Ocupado ou Limpeza).</p><div class="leitos">${db.lei.map((s, i) =>
      `<button class="leito ${s}" data-lei="${i}" aria-label="Leito ${i + 1}: ${s}. Alterar status">Leito ${i + 1}<br><strong>${s}</strong></button>`).join("")}</div>`;
  },
  admin() {
    return `<div class="cards"><div><span>Pacientes</span><strong>${db.pac.length}</strong></div>
      <div><span>Consultas</span><strong>${db.age.length}</strong></div>
      <div><span>Leitos ocupados</span><strong>${ocupados()}/${db.lei.length}</strong></div></div>
      <h3>Profissionais de saúde</h3>
      <form data-f="pro" class="form"><label>Nome<input name="nome" required></label>
      <label>Função<select name="func"><option>Médico(a)</option><option>Enfermeiro(a)</option><option>Técnico(a)</option></select></label>
      <button class="btn">Cadastrar profissional</button></form>
      <div class="tab"><table><caption>Profissionais cadastrados</caption><thead><tr><th scope="col">Nome</th><th scope="col">Função</th></tr></thead>
      <tbody>${db.pro.map(p => `<tr><td>${esc(p.nome)}</td><td>${esc(p.func)}</td></tr>`).join("")}</tbody></table></div>
      <h3>Registro de auditoria (LGPD)</h3><ul class="lista">${db.log.map(l => `<li>${esc(l)}</li>`).join("") || "<li>Sem registros.</li>"}</ul>
      <button class="btn sec" data-limpar="1">Restaurar dados de exemplo</button>`;
  }
};

function fechar() {
  $("#sidebar").classList.remove("active");
  $("#menuBtn").setAttribute("aria-expanded", "false");
}
function desenhar(k) {
  $("#titulo").textContent = MODS[k].n;
  $("#tela").innerHTML = T[k]();
  document.querySelectorAll("#menu button").forEach(b => {
    if (b.dataset.go === k) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  document.body.dataset.tela = k;
}
function ir(k) { desenhar(k); fechar(); $("#conteudo").focus(); }
function entrar(p) {
  perfil = p;
  try { sessionStorage.setItem("sg_perfil", p); } catch (e) { /* ignorar */ }
  $("#login").hidden = true;
  $("#app").hidden = false;
  $("#quem").textContent = NOMES[p];
  $("#menu").innerHTML = Object.keys(MODS).filter(k => MODS[k].p.includes(p))
    .map(k => `<li><button data-go="${k}">${MODS[k].n}</button></li>`).join("");
  log("Acesso ao sistema");
  ir("dashboard");
}

document.addEventListener("click", e => {
  if (e.target.closest("#menuBtn")) {
    const aberto = $("#sidebar").classList.toggle("active");
    $("#menuBtn").setAttribute("aria-expanded", String(aberto));
    return;
  }
  if (e.target.closest("#sair")) {
    try { sessionStorage.removeItem("sg_perfil"); } catch (x) { /* ignorar */ }
    location.reload();
    return;
  }
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.go) ir(d.go);
  else if (d.cancel !== undefined) {
    db.age[d.cancel].st = "Cancelada"; save("sg_age", db.age);
    log("Consulta cancelada"); aviso("Consulta cancelada."); desenhar("agenda");
  } else if (d.lei !== undefined) {
    const i = +d.lei;
    db.lei[i] = STATUS[(STATUS.indexOf(db.lei[i]) + 1) % STATUS.length];
    save("sg_lei", db.lei); log("Leito " + (i + 1) + " alterado para " + db.lei[i]);
    aviso("Leito " + (i + 1) + ": " + db.lei[i]); desenhar("internacoes");
    $(`[data-lei="${i}"]`).focus();
  } else if (d.tele !== undefined) {
    const on = d.tele === "1";
    $("#vst").textContent = on ? "Teleconsulta em andamento (simulada)" : "Sala desconectada";
    log(on ? "Teleconsulta iniciada" : "Teleconsulta encerrada");
  } else if (d.limpar) {
    Object.keys(localStorage).filter(k => k.startsWith("sg_")).forEach(k => localStorage.removeItem(k));
    location.reload();
  }
});

document.addEventListener("submit", e => {
  e.preventDefault();
  const f = e.target;
  if (f.id === "formLogin") return entrar($("#perfil").value);
  const d = Object.fromEntries(new FormData(f));
  if (f.dataset.f === "pac") {
    db.pac.push({ nome: d.nome.trim(), nasc: d.nasc, tel: d.tel });
    save("sg_pac", db.pac); log("Paciente cadastrado"); aviso("Paciente cadastrado."); desenhar("pacientes");
  } else if (f.dataset.f === "meu") {
    const i = db.pac.findIndex(x => x.nome === EU);
    const novo = { nome: EU, nasc: d.nasc, tel: d.tel };
    if (i >= 0) db.pac[i] = novo; else db.pac.push(novo);
    save("sg_pac", db.pac); log("Dados cadastrais atualizados"); aviso("Seus dados foram salvos.");
  } else if (f.dataset.f === "pro") {
    db.pro.push({ nome: d.nome.trim(), func: d.func });
    save("sg_pro", db.pro); log("Profissional cadastrado"); aviso("Profissional cadastrado."); desenhar("admin");
  } else if (f.dataset.f === "age") {
    db.age.push({ data: d.data, hora: d.hora, med: d.med, pac: EU, st: "Agendada" });
    save("sg_age", db.age); log("Consulta agendada"); aviso("Consulta agendada."); desenhar("agenda");
  } else if (f.dataset.f === "pront") {
    db.hist.unshift(new Date().toLocaleDateString("pt-BR") + ": " + d.pront.trim() + (d.rec.trim() ? " | Receita: " + d.rec.trim() : ""));
    save("sg_hist", db.hist); log("Prontuário e receita atualizados"); aviso("Atendimento salvo."); f.reset();
  }
});

document.addEventListener("input", e => {
  if (e.target.id === "busca") $("#tbPac").innerHTML = linhasPac(e.target.value);
});
document.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });

try { const p = sessionStorage.getItem("sg_perfil"); if (p && NOMES[p]) entrar(p); } catch (e) { /* ignorar */ }
