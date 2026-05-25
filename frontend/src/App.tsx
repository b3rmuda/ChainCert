import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#c084fc";

const ABI = [
  { name: "issue", type: "function", stateMutability: "nonpayable", inputs: [{ name: "to", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "metadata", type: "string" }], outputs: [{ type: "uint256" }] },
  { name: "revoke", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "verify", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "bool" }] },
  { name: "getCert", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "issuer", type: "address" }, { name: "recipient", type: "address" }, { name: "title", type: "string" }, { name: "description", type: "string" }, { name: "metadata", type: "string" }, { name: "issuedAt", type: "uint256" }, { name: "revoked", type: "bool" }] }] },
  { name: "getIssued", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getReceived", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getReceivedFor", type: "function", stateMutability: "view", inputs: [{ name: "addr", type: "address" }], outputs: [{ type: "uint256[]" }] },
  { name: "totalCerts", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

type Cert = { issuer: string; recipient: string; title: string; description: string; metadata: string; issuedAt: bigint; revoked: boolean };

function CertCard({ id, canRevoke }: { id: bigint; canRevoke?: boolean }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getCert", args: [id] });
  const { data: valid } = useReadContract({ address: ADDR, abi: ABI, functionName: "verify", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const c = data as Cert;
  return (
    <div style={{ ...s.card, borderColor: c.revoked ? "#1e2533" : ACCENT + "44", opacity: c.revoked ? 0.6 : 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700, fontSize: 16 }}>🏅 {c.title}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: valid ? ACCENT + "22" : "#1e2533", color: valid ? ACCENT : "#64748b" }}>
          {c.revoked ? "Revoked" : "Valid"}
        </span>
      </div>
      <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 8 }}>{c.description}</div>
      {c.metadata && <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>Metadata: {c.metadata}</div>}
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>Issuer: {c.issuer.slice(0, 14)}...</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: canRevoke && !c.revoked ? 12 : 4 }}>Recipient: {c.recipient.slice(0, 14)}...</div>
      <div style={{ fontSize: 12, color: "#64748b" }}>Issued: {new Date(Number(c.issuedAt) * 1000).toLocaleDateString()}</div>
      {canRevoke && !c.revoked && (
        <button style={{ ...s.btn, background: "#374151", color: "#f87171", marginTop: 12, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "revoke", args: [id] })} disabled={isPending || isLoading}>
          Revoke Certificate
        </button>
      )}
    </div>
  );
}

function VerifyView() {
  const [certId, setCertId] = useState("");
  const { data: valid } = useReadContract({ address: ADDR, abi: ABI, functionName: "verify", args: [certId ? BigInt(certId) : 0n] });
  return (
    <div style={s.card}>
      <div style={{ fontWeight: 700, marginBottom: 12 }}>Verify Certificate</div>
      <label style={{ display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 }}>Certificate ID</label>
      <input style={{ width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 }} type="number" value={certId} onChange={e => setCertId(e.target.value)} placeholder="Certificate ID..." />
      {certId && <div style={{ fontSize: 16, fontWeight: 700, color: valid ? "#4ade80" : "#f87171" }}>{valid ? "✓ Valid Certificate" : "✗ Invalid or Revoked"}</div>}
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"received" | "issued" | "issue" | "verify" | "lookup">("received");
  const [form, setForm] = useState({ to: "", title: "", description: "", metadata: "" });
  const [lookupAddr, setLookupAddr] = useState("");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: received } = useReadContract({ address: ADDR, abi: ABI, functionName: "getReceived" });
  const { data: issued } = useReadContract({ address: ADDR, abi: ABI, functionName: "getIssued" });
  const { data: lookupCerts } = useReadContract({ address: ADDR, abi: ABI, functionName: "getReceivedFor", args: [lookupAddr as `0x${string}`] });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalCerts" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🏅 ChainCert</div><div style={{ fontSize: 13, color: "#64748b" }}>Verifiable on-chain certificates • {total?.toString() ?? 0} certs</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to issue or view certificates</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "received")} onClick={() => setTab("received")}>Received</button>
            <button style={s.tab(tab === "issued")} onClick={() => setTab("issued")}>Issued</button>
            <button style={s.tab(tab === "verify")} onClick={() => setTab("verify")}>Verify</button>
            <button style={s.tab(tab === "lookup")} onClick={() => setTab("lookup")}>Lookup</button>
            <button style={s.tab(tab === "issue")} onClick={() => setTab("issue")}>Issue</button>
          </div>
          {tab === "received" && <div>{(received as bigint[])?.length ? (received as bigint[]).map(id => <CertCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No certificates received</div>}</div>}
          {tab === "issued" && <div>{(issued as bigint[])?.length ? (issued as bigint[]).map(id => <CertCard key={id.toString()} id={id} canRevoke />) : <div style={{ color: "#64748b", padding: 20 }}>No certificates issued</div>}</div>}
          {tab === "verify" && <VerifyView />}
          {tab === "lookup" && (
            <div>
              <div style={{ ...s.card, marginBottom: 16 }}>
                <label style={s.label}>Lookup certificates by address</label>
                <input style={{ ...s.input, marginBottom: 0 }} value={lookupAddr} onChange={e => setLookupAddr(e.target.value)} placeholder="0x..." />
              </div>
              {lookupAddr.startsWith("0x") && lookupAddr.length === 42 && (lookupCerts as bigint[])?.map(id => <CertCard key={id.toString()} id={id} />)}
            </div>
          )}
          {tab === "issue" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Issue Certificate</div>
              <label style={s.label}>Recipient Address</label>
              <input style={s.input} value={form.to} onChange={e => setForm({ ...form, to: e.target.value })} placeholder="0x..." />
              <label style={s.label}>Certificate Title</label>
              <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Completion of Solidity Bootcamp" />
              <label style={s.label}>Description</label>
              <textarea style={{ ...s.input, minHeight: 70, resize: "vertical" as const }} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="What this certifies..." />
              <label style={s.label}>Metadata / Grade (optional)</label>
              <input style={s.input} value={form.metadata} onChange={e => setForm({ ...form, metadata: e.target.value })} placeholder="Grade A, Score 95/100..." />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "issue", args: [form.to as `0x${string}`, form.title, form.description, form.metadata] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Issuing..." : "Issue Certificate 🏅"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
