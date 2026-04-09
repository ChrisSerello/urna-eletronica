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
  { name: "Impacto Jovem", color: "#3A7D44", light: "#E8F0E8", icon: "⚡" },
  { name: "Jovens em Ação", color: "#5B8A3C", light: "#EDF3E5", icon: "🌱" },
];
const CHART_COLORS = { "Impacto Jovem": "#3A7D44", "Jovens em Ação": "#5B8A3C", "Branco": "#8A9A8C" };

function playVoteSound() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    // "Pilili" da urna do TSE: bips rápidos alternando tom
    const totalDur = 1.8;
    const bipDur = 0.06;
    const gap = 0.06;
    const freqs = [1000, 800];
    let time = 0;
    let i = 0;
    while (time < totalDur) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = "square";
      osc.frequency.value = freqs[i % 2];
      gain.gain.setValueAtTime(0.08, t + time);
      gain.gain.setValueAtTime(0.08, t + time + bipDur - 0.01);
      gain.gain.linearRampToValueAtTime(0, t + time + bipDur);
      osc.start(t + time);
      osc.stop(t + time + bipDur);
      time += bipDur + gap;
      i++;
    }
  } catch {}
}

const col = {
  bg: "#EFF3EF", card: "#F9FBF9", border: "#D3DED3",
  text: "#2D3830", sub: "#5E6E60", hint: "#8A9A8C",
  accent: "#4A7C59", accentLight: "#E8F0E8",
  green: "#3A7D44", greenLight: "#E5F0E7",
  confirm: "#3D8B5E", disabled: "#B5C5B7", empate: "#8B7E2A",
};
const font = "'Segoe UI', system-ui, -apple-system, sans-serif";

// ── Welcome screen with step-by-step animation ──
function WelcomeScreen({ onStart, goToDashboard }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const timers = [
      setTimeout(() => setStep(1), 300),
      setTimeout(() => setStep(2), 700),
      setTimeout(() => setStep(3), 1100),
      setTimeout(() => setStep(4), 1600),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const items = [
    { emoji: "📚", text: "Sua escola" },
    { emoji: "🤝", text: "Sua escolha" },
    { emoji: "💪", text: "Sua voz" },
  ];

  return (
    <div style={{ textAlign: "center" }}>
      <div style={{
        fontSize: 11, fontWeight: 600, color: col.accent, letterSpacing: 1.5,
        textTransform: "uppercase", marginBottom: 10,
        opacity: step >= 1 ? 1 : 0, transition: "opacity .4s",
      }}>EMEF Candido Portinari</div>

      <div style={{ display: "flex", justifyContent: "center", gap: 24, marginBottom: 22 }}>
        {items.map((item, i) => (
          <div key={i} style={{
            textAlign: "center",
            opacity: step >= (i + 1) ? 1 : 0,
            transform: step >= (i + 1) ? "translateY(0) scale(1)" : "translateY(20px) scale(0.8)",
            transition: "all .45s cubic-bezier(.34,1.56,.64,1)",
            transitionDelay: `${i * 0.3}s`,
          }}>
            <div style={{
              width: 64, height: 64, borderRadius: 16, background: col.accentLight,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 30, margin: "0 auto 6px",
            }}>{item.emoji}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: col.sub }}>{item.text}</div>
          </div>
        ))}
      </div>

      <div style={{
        fontSize: 20, fontWeight: 700, color: col.text, marginBottom: 4,
        opacity: step >= 4 ? 1 : 0, transform: step >= 4 ? "translateY(0)" : "translateY(10px)",
        transition: "all .5s",
      }}>
        Eleição do Grêmio Estudantil 2026
      </div>
      <div style={{
        fontSize: 13, color: col.sub, marginBottom: 4,
        opacity: step >= 4 ? 1 : 0, transition: "opacity .4s", transitionDelay: ".15s",
      }}>07 e 08 de abril de 2026</div>
      <div style={{
        fontSize: 13, color: col.hint, marginBottom: 24,
        opacity: step >= 4 ? 1 : 0, transition: "opacity .4s", transitionDelay: ".3s",
      }}>Vote com carinho! 💚</div>

      <button onClick={onStart} style={{
        width: "100%", padding: "14px 0", background: col.accent, border: "none",
        borderRadius: 12, fontSize: 16, fontWeight: 600, color: "#fff",
        cursor: "pointer", fontFamily: font,
        opacity: step >= 4 ? 1 : 0, transform: step >= 4 ? "translateY(0)" : "translateY(8px)",
        transition: "all .4s", transitionDelay: ".4s",
      }}>Começar ✌️</button>

      <div style={{
        marginTop: 16,
        opacity: step >= 4 ? 1 : 0, transition: "opacity .4s", transitionDelay: ".6s",
      }}>
        <span onClick={goToDashboard} style={{ fontSize: 13, color: col.accent, cursor: "pointer", fontWeight: 500 }}>
          Acompanhar resultados →
        </span>
      </div>
    </div>
  );
}

// ── Main App ──
export default function App() {
  const [page, setPage] = useState("vote");
  const [screen, setScreen] = useState("welcome"); // welcome | select | confirm | done
  const [selected, setSelected] = useState(null);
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
    if (ok) { playVoteSound(); setScreen("done"); }
  }

  function resetAll() { setSelected(null); setScreen("welcome"); }

  const pct = (n) => data.total > 0 ? Math.round((n / data.total) * 100) : 0;

  // ── VOTE PAGE ──
  if (page === "vote") return (
    <div style={{ minHeight: "100vh", background: col.bg, fontFamily: font, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 440 }}>
        <div style={{ background: col.card, borderRadius: 16, border: `1px solid ${col.border}`, padding: 28, boxShadow: "0 1px 3px rgba(45,56,48,.06)" }}>

          {/* WELCOME */}
          {screen === "welcome" && (
            <WelcomeScreen
              onStart={() => setScreen("select")}
              goToDashboard={() => setPage("dashboard")}
            />
          )}

          {/* SELECT */}
          {screen === "select" && (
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
                  background: selected === "Branco" ? col.bg : col.card,
                  border: `1.5px solid ${selected === "Branco" ? col.hint : col.border}`,
                  borderRadius: 12, cursor: "pointer", transition: "all .15s",
                }}>
                  <div style={{ width: 42, height: 42, borderRadius: 10, background: col.bg, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0, color: col.hint }}>○</div>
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
              <button disabled={!selected} onClick={() => setScreen("confirm")} style={{
                width: "100%", padding: "13px 0", background: selected ? col.accent : col.disabled,
                border: "none", borderRadius: 10, fontSize: 15, fontWeight: 600, color: "#fff",
                cursor: selected ? "pointer" : "not-allowed", fontFamily: font, marginTop: 8, transition: "background .15s",
              }}>Votar</button>
              <div style={{ textAlign: "center", marginTop: 14 }}>
                <span onClick={() => { setSelected(null); setScreen("welcome"); }} style={{ fontSize: 13, color: col.hint, cursor: "pointer" }}>← Voltar</span>
              </div>
            </div>
          )}

          {/* CONFIRM */}
          {screen === "confirm" && (
            <div style={{ textAlign: "center", padding: "12px 0" }}>
              <p style={{ fontSize: 13, color: col.sub, margin: "0 0 12px", fontWeight: 500 }}>Confirme seu voto para:</p>
              <div style={{
                background: SLATES.find(s => s.name === selected)?.light || col.bg,
                border: `2px solid ${SLATES.find(s => s.name === selected)?.color || col.hint}`,
                borderRadius: 12, padding: "18px 20px", marginBottom: 20,
              }}>
                <span style={{ fontSize: 20, fontWeight: 700, color: SLATES.find(s => s.name === selected)?.color || col.text }}>
                  {selected === "Branco" ? "Voto em Branco" : selected}
                </span>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setScreen("select")} style={{ flex: 1, padding: "12px 0", background: col.card, border: `1px solid ${col.border}`, borderRadius: 10, fontSize: 14, fontWeight: 600, color: col.text, cursor: "pointer", fontFamily: font }}>Voltar</button>
                <button disabled={sending} onClick={confirmVote} style={{ flex: 1, padding: "12px 0", background: sending ? col.disabled : col.confirm, border: "none", borderRadius: 10, fontSize: 14, fontWeight: 600, color: "#fff", cursor: sending ? "wait" : "pointer", fontFamily: font }}>
                  {sending ? "Enviando..." : "Confirmar"}
                </button>
              </div>
            </div>
          )}

          {/* DONE */}
          {screen === "done" && (
            <div style={{ textAlign: "center", padding: "20px 0" }}>
              <div style={{ width: 56, height: 56, borderRadius: "50%", background: col.greenLight, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", fontSize: 28 }}>✓</div>
              <h2 style={{ fontSize: 20, fontWeight: 700, color: col.text, margin: "0 0 6px" }}>Voto registrado!</h2>
              <p style={{ fontSize: 14, color: col.sub, margin: "0 0 24px" }}>Obrigado por participar da eleição 💚</p>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={resetAll} style={{ flex: 1, padding: "12px 0", background: col.card, border: `1px solid ${col.border}`, borderRadius: 10, fontSize: 14, fontWeight: 600, color: col.text, cursor: "pointer", fontFamily: font }}>Novo voto</button>
                <button onClick={() => { resetAll(); setPage("dashboard"); }} style={{ flex: 1, padding: "12px 0", background: col.accent, border: "none", borderRadius: 10, fontSize: 14, fontWeight: 600, color: "#fff", cursor: "pointer", fontFamily: font }}>Ver resultados</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  // ── DASHBOARD ──
  const barData = [
    { name: "Impacto Jovem", votos: data.counts["Impacto Jovem"], fill: CHART_COLORS["Impacto Jovem"] },
    { name: "Jovens em Ação", votos: data.counts["Jovens em Ação"], fill: CHART_COLORS["Jovens em Ação"] },
    { name: "Branco", votos: data.counts["Branco"], fill: CHART_COLORS["Branco"] },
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
          <button onClick={() => { setPage("vote"); setScreen("welcome"); setSelected(null); }} style={{
            padding: "10px 20px", background: col.accent, border: "none", borderRadius: 10,
            fontSize: 13, fontWeight: 600, color: "#fff", cursor: "pointer", fontFamily: font,
          }}>Votar</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 20 }}>
          {[
            { label: "Total de votos", value: data.total, color: col.text },
            { label: "Impacto Jovem", value: data.counts["Impacto Jovem"], sub: `${pct(data.counts["Impacto Jovem"])}%`, color: CHART_COLORS["Impacto Jovem"] },
            { label: "Jovens em Ação", value: data.counts["Jovens em Ação"], sub: `${pct(data.counts["Jovens em Ação"])}%`, color: CHART_COLORS["Jovens em Ação"] },
            { label: "Votos em branco", value: data.counts["Branco"], sub: `${pct(data.counts["Branco"])}%`, color: col.hint },
          ].map((k, i) => (
            <div key={i} style={{ background: col.card, borderRadius: 14, border: `1px solid ${col.border}`, padding: "18px 20px", boxShadow: "0 1px 2px rgba(45,56,48,.04)" }}>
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
            boxShadow: "0 1px 2px rgba(45,56,48,.04)", borderLeft: `4px solid ${leaderSlate?.color || col.empate}`,
          }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 500, color: col.sub }}>{data.leader === "Empate" ? "Situação atual" : "Chapa líder"}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: leaderSlate?.color || col.empate, marginTop: 2 }}>{data.leader || "—"}</div>
            </div>
            {data.leader !== "Empate" && (
              <div style={{ fontSize: 13, color: col.sub, fontWeight: 500 }}>{data.diff} voto{data.diff !== 1 ? "s" : ""} de diferença</div>
            )}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: data.total > 0 ? "1fr 1fr" : "1fr", gap: 14, marginBottom: 20 }}>
          <div style={{ background: col.card, borderRadius: 14, border: `1px solid ${col.border}`, padding: 22, boxShadow: "0 1px 2px rgba(45,56,48,.04)" }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: col.text, marginBottom: 16 }}>Votos por chapa</div>
            {data.total > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={barData} barSize={44} barGap={8}>
                  <XAxis dataKey="name" tick={{ fill: col.sub, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: col.hint, fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ background: col.card, border: `1px solid ${col.border}`, borderRadius: 10, fontSize: 13, boxShadow: "0 4px 12px rgba(45,56,48,.1)" }} />
                  <Bar dataKey="votos" radius={[6, 6, 0, 0]}>{barData.map((d, i) => <Cell key={i} fill={d.fill} />)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center", color: col.hint, fontSize: 14 }}>Nenhum voto registrado ainda</div>
            )}
          </div>
          {data.total > 0 && (
            <div style={{ background: col.card, borderRadius: 14, border: `1px solid ${col.border}`, padding: 22, boxShadow: "0 1px 2px rgba(45,56,48,.04)" }}>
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