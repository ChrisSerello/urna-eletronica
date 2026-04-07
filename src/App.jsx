import { useState, useEffect, useCallback } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from "recharts";

const SUPA_URL = "https://fugpyjjrvzbikpqruvdk.supabase.co/rest/v1";
const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZ1Z3B5ampydnpiaWtwcXJ1dmRrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUwMzE4MDcsImV4cCI6MjA5MDYwNzgwN30.Dyxv8NnEdzVBdMPuGdI_GmgnwB-jCAzybtDpg43Jy9A";
const HEADERS = { "Content-Type": "application/json", apikey: SUPA_KEY, Authorization: `Bearer ${SUPA_KEY}` };

async function castVote(slate) {
  const res = await fetch(`${SUPA_URL}/election_votes`, {
    method: "POST", headers: { ...HEADERS, Prefer: "return=minimal" },
    body: JSON.stringify({ candidate_slate: slate }),
  });
  return res.ok;
}

async function fetchResults() {
  const res = await fetch(`${SUPA_URL}/election_votes?select=candidate_slate`, { headers: HEADERS });
  if (!res.ok) return null;
  const rows = await res.json();
  const c = { "Impacto Jovem": 0, "Jovens em Ação": 0, "Branco": 0 };
  rows.forEach((r) => { c[r.candidate_slate] = (c[r.candidate_slate] || 0) + 1; });
  const total = rows.length;
  const ij = c["Impacto Jovem"], ja = c["Jovens em Ação"];
  const leader = total === 0 ? null : ij === ja ? "Empate" : ij > ja ? "Impacto Jovem" : "Jovens em Ação";
  return { total, counts: c, leader, diff: Math.abs(ij - ja) };
}

const SLATES = [
  { name: "Impacto Jovem", color: "#2563EB", light: "#EFF6FF", icon: "⚡" },
  { name: "Jovens em Ação", color: "#059669", light: "#ECFDF5", icon: "🌱" },
];

export default function App() {
  const [page, setPage] = useState("vote");
  const [selected, setSelected] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);
  const [data, setData] = useState({ total: 0, counts: { "Impacto Jovem": 0, "Jovens em Ação": 0, Branco: 0 }, leader: null, diff: 0 });

  const refresh = useCallback(async () => {
    const r = await fetchResults();
    if (r) setData(r);
  }, []);

  useEffect(() => {
    if (page === "dashboard") { refresh(); const t = setInterval(refresh, 3000); return () => clearInterval(t); }
  }, [page, refresh]);

  async function confirmVote() {
    setSending(true);
    const ok = await castVote(selected);
    setSending(false);
    if (ok) setDone(true);
    setConfirming(false);
  }

  function resetVote() { setSelected(null); setConfirming(false); setDone(false); }

  const pct = (n) => data.total > 0 ? Math.round((n / data.total) * 100) : 0;
  const font = "'Segoe UI', system-ui, -apple-system, sans-serif";
  const col = { bg: "#F8FAFC", card: "#FFFFFF", border: "#E2E8F0", text: "#1E293B", sub: "#64748B", hint: "#94A3B8", accent: "#2563EB", green: "#059669" };

  // ── VOTE PAGE ──
  if (page === "vote") return (
    <div style={{ minHeight: "100vh", background: col.bg, fontFamily: font, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 440 }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ fontSize: 12, fontWeight: 600, color: col.accent, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 6 }}>EMEF Candido Portinari</div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: col.text, margin: "0 0 4px" }}>Eleição do Grêmio Estudantil</h1>
          <p style={{ fontSize: 14, color: col.sub, margin: 0 }}>07 e 08 de abril de 2026</p>
        </div>

        <div style={{ background: col.card, borderRadius: 16, border: `1px solid ${col.border}`, padding: 28, boxShadow: "0 1px 3px rgba(0,0,0,.05)" }}>
          {done ? (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: "#ECFDF5", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28 }}>✓</div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: col.text, margin: "0 0 6px" }}>Voto registrado!</h2>
              <p style={{ fontSize: 14, color: col.sub, margin: "0 0 24px" }}>Obrigado por participar da eleição.</p>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={resetVote} style={{ flex: 1, padding: "12px 0", background: col.card, border: `1px solid ${col.border}`, borderRadius: 10, fontSize: 14, fontWeight: 600, color: col.text, cursor: "pointer", fontFamily: font }}>Novo voto</button>
                <button onClick={() => { resetVote(); setPage("dashboard"); }} style={{ flex: 1, padding: "12px 0", background: col.accent, border: "none", borderRadius: 10, fontSize: 14, fontWeight: 600, color: "#fff", cursor: "pointer", fontFamily: font }}>Ver resultados</button>
              </div>
            </div>
          ) : confirming ? (
            <div style={{ textAlign: "center", padding: "12px 0" }}>
              <p style={{ fontSize: 13, color: col.sub, margin: "0 0 12px", fontWeight: 500 }}>Confirme seu voto para:</p>
              <div style={{
                background: SLATES.find(s => s.name === selected)?.light || "#F8FAFC",
                border: `2px solid ${SLATES.find(s => s.name === selected)?.color || col.hint}`,
                borderRadius: 12, padding: "18px 20px", marginBottom: 20,
              }}>
                <span style={{ fontSize: 20, fontWeight: 700, color: SLATES.find(s => s.name === selected)?.color || col.text }}>
                  {selected === "Branco" ? "Voto em Branco" : selected}
                </span>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setConfirming(false)} style={{ flex: 1, padding: "12px 0", background: col.card, border: `1px solid ${col.border}`, borderRadius: 10, fontSize: 14, fontWeight: 600, color: col.text, cursor: "pointer", fontFamily: font }}>Voltar</button>
                <button disabled={sending} onClick={confirmVote} style={{ flex: 1, padding: "12px 0", background: sending ? "#93C5FD" : col.green, border: "none", borderRadius: 10, fontSize: 14, fontWeight: 600, color: "#fff", cursor: sending ? "wait" : "pointer", fontFamily: font }}>
                  {sending ? "Enviando..." : "Confirmar"}
                </button>
              </div>
            </div>
          ) : (
            <div>
              <p style={{ fontSize: 15, fontWeight: 600, color: col.text, margin: "0 0 4px" }}>Escolha uma chapa</p>
              <p style={{ fontSize: 13, color: col.sub, margin: "0 0 20px" }}>Selecione a chapa desejada e confirme.</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 }}>
                {SLATES.map((s) => (
                  <div key={s.name} onClick={() => setSelected(s.name)} style={{
                    display: "flex", alignItems: "center", gap: 14, padding: "16px 18px",
                    background: selected === s.name ? s.light : col.card,
                    border: `1.5px solid ${selected === s.name ? s.color : col.border}`,
                    borderRadius: 12, cursor: "pointer", transition: "all .15s",
                  }}>
                    <div style={{ width: 42, height: 42, borderRadius: 10, background: s.light, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, flexShrink: 0 }}>{s.icon}</div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 15, fontWeight: 600, color: col.text }}>{s.name}</div>
                      <div style={{ fontSize: 12, color: col.sub }}>Chapa candidata</div>
                    </div>
                    <div style={{
                      width: 22, height: 22, borderRadius: "50%",
                      border: `2px solid ${selected === s.name ? s.color : col.border}`,
                      background: selected === s.name ? s.color : "transparent",
                      display: "flex", alignItems: "center", justifyContent: "center", transition: "all .15s", flexShrink: 0,
                    }}>
                      {selected === s.name && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#fff" }} />}
                    </div>
                  </div>
                ))}
                <div onClick={() => setSelected("Branco")} style={{
                  display: "flex", alignItems: "center", gap: 14, padding: "14px 18px",
                  background: selected === "Branco" ? "#F8FAFC" : col.card,
                  border: `1.5px solid ${selected === "Branco" ? col.hint : col.border}`,
                  borderRadius: 12, cursor: "pointer", transition: "all .15s",
                }}>
                  <div style={{ width: 42, height: 42, borderRadius: 10, background: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0, color: col.hint }}>○</div>
                  <div style={{ flex: 1 }}><div style={{ fontSize: 14, fontWeight: 600, color: col.sub }}>Voto em branco</div></div>
                  <div style={{
                    width: 22, height: 22, borderRadius: "50%",
                    border: `2px solid ${selected === "Branco" ? col.hint : col.border}`,
                    background: selected === "Branco" ? col.hint : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                  }}>
                    {selected === "Branco" && <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#fff" }} />}
                  </div>
                </div>
              </div>
              <button disabled={!selected} onClick={() => setConfirming(true)} style={{
                width: "100%", padding: "13px 0", background: selected ? col.accent : "#CBD5E1",
                border: "none", borderRadius: 10, fontSize: 15, fontWeight: 600, color: "#fff",
                cursor: selected ? "pointer" : "not-allowed", fontFamily: font, marginTop: 8, transition: "background .15s",
              }}>Votar</button>
            </div>
          )}
        </div>
        {!done && (
          <div style={{ textAlign: "center", marginTop: 20 }}>
            <span onClick={() => setPage("dashboard")} style={{ fontSize: 13, color: col.accent, cursor: "pointer", fontWeight: 500 }}>Acompanhar resultados →</span>
          </div>
        )}
      </div>
    </div>
  );

  // ── DASHBOARD ──
  const barData = [
    { name: "Impacto Jovem", votos: data.counts["Impacto Jovem"], fill: "#2563EB" },
    { name: "Jovens em Ação", votos: data.counts["Jovens em Ação"], fill: "#059669" },
    { name: "Branco", votos: data.counts["Branco"], fill: "#94A3B8" },
  ];
  const pieData = barData.filter(d => d.votos > 0);
  const leaderSlate = SLATES.find(s => s.name === data.leader);

  return (
    <div style={{ minHeight: "100vh", background: col.bg, fontFamily: font, padding: "24px 20px" }}>
      <div style={{ maxWidth: 880, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12, marginBottom: 28 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: col.accent, letterSpacing: 1.5, textTransform: "uppercase" }}>EMEF Candido Portinari</div>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: col.text, margin: "2px 0 0" }}>Resultado da eleição</h1>
            <p style={{ fontSize: 13, color: col.hint, margin: "2px 0 0" }}>Grêmio Estudantil 2026 · Atualização automática</p>
          </div>
          <button onClick={() => setPage("vote")} style={{
            padding: "10px 20px", background: col.accent, border: "none", borderRadius: 10,
            fontSize: 13, fontWeight: 600, color: "#fff", cursor: "pointer", fontFamily: font,
          }}>Votar</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 20 }}>
          {[
            { label: "Total de votos", value: data.total, color: col.text },
            { label: "Impacto Jovem", value: data.counts["Impacto Jovem"], sub: `${pct(data.counts["Impacto Jovem"])}%`, color: "#2563EB" },
            { label: "Jovens em Ação", value: data.counts["Jovens em Ação"], sub: `${pct(data.counts["Jovens em Ação"])}%`, color: "#059669" },
            { label: "Votos em branco", value: data.counts["Branco"], sub: `${pct(data.counts["Branco"])}%`, color: col.hint },
          ].map((k, i) => (
            <div key={i} style={{ background: col.card, borderRadius: 14, border: `1px solid ${col.border}`, padding: "18px 20px", boxShadow: "0 1px 2px rgba(0,0,0,.03)" }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: col.sub, marginBottom: 6 }}>{k.label}</div>
              <div style={{ fontSize: 28, fontWeight: 700, color: k.color }}>{k.value}</div>
              {k.sub && <div style={{ fontSize: 12, color: col.hint, marginTop: 2 }}>{k.sub}</div>}
            </div>
          ))}
        </div>

        {data.total > 0 && (
          <div style={{
            background: col.card, borderRadius: 14, border: `1px solid ${col.border}`,
            padding: "18px 24px", marginBottom: 20, display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12,
            boxShadow: "0 1px 2px rgba(0,0,0,.03)", borderLeft: `4px solid ${leaderSlate?.color || "#F59E0B"}`,
          }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 500, color: col.sub }}>{data.leader === "Empate" ? "Situação atual" : "Chapa líder"}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: leaderSlate?.color || "#F59E0B", marginTop: 2 }}>{data.leader || "—"}</div>
            </div>
            {data.leader !== "Empate" && (
              <div style={{ fontSize: 13, color: col.sub, fontWeight: 500 }}>{data.diff} voto{data.diff !== 1 ? "s" : ""} de diferença</div>
            )}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: data.total > 0 ? "1fr 1fr" : "1fr", gap: 14, marginBottom: 20 }}>
          <div style={{ background: col.card, borderRadius: 14, border: `1px solid ${col.border}`, padding: 22, boxShadow: "0 1px 2px rgba(0,0,0,.03)" }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: col.text, marginBottom: 16 }}>Votos por chapa</div>
            {data.total > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={barData} barSize={44} barGap={8}>
                  <XAxis dataKey="name" tick={{ fill: col.sub, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: col.hint, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: col.card, border: `1px solid ${col.border}`, borderRadius: 10, fontSize: 13, boxShadow: "0 4px 12px rgba(0,0,0,.08)" }} />
                  <Bar dataKey="votos" radius={[6, 6, 0, 0]}>{barData.map((d, i) => <Cell key={i} fill={d.fill} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: col.hint, fontSize: 14 }}>Nenhum voto registrado ainda</div>
            )}
          </div>
          {data.total > 0 && (
            <div style={{ background: col.card, borderRadius: 14, border: `1px solid ${col.border}`, padding: 22, boxShadow: "0 1px 2px rgba(0,0,0,.03)" }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: col.text, marginBottom: 16 }}>Distribuição percentual</div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} dataKey="votos" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={3} strokeWidth={0}>
                    {pieData.map((d, i) => <Cell key={i} fill={d.fill} />)}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: 12, color: col.sub }} />
                  <Tooltip contentStyle={{ background: col.card, border: `1px solid ${col.border}`, borderRadius: 10, fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div style={{ textAlign: "center", fontSize: 12, color: col.hint, padding: "8px 0" }}>
          Eleição do Grêmio Estudantil 2026 · EMEF Candido Portinari · Dados centralizados · Atualiza a cada 3s
        </div>
      </div>
    </div>
  );
}
