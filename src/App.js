// src/App.js
import React, { useState } from "react";
import { motion } from "framer-motion";
import { QRCodeCanvas } from "qrcode.react";
import "./App.css";

/* ---------- Small helpers ---------- */
const randId = () => Math.floor(1000 + Math.random() * 9000);
const randTxHash = () =>
  "0x" +
  Array.from({ length: 64 })
    .map(() => Math.floor(Math.random() * 16).toString(16))
    .join("");
const nowISO = () => new Date().toISOString();
const explorerFake = (tx) => `https://mumbai.polygonscan.com/tx/${tx}`;

/* ---------- Fake MetaMask modal (UI only) ---------- */
function MetaMaskModal({ open, onConfirm, onCancel, txAmount = "0.00" }) {
  if (!open) return null;
  return (
    <div className="mm-modal-backdrop">
      <motion.div className="mm-modal" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <div className="mm-header">
          <div className="mm-logo" />
          <div className="mm-title">MetaMask</div>
        </div>

        <div className="mm-body">
          <div className="mm-row">
            <div className="label">To</div>
            <div className="val">NFTradePass Smart Contract</div>
          </div>
          <div className="mm-row">
            <div className="label">Action</div>
            <div className="val">Mint NFTradePass - Credential</div>
          </div>
          <div className="mm-row">
            <div className="label">Value</div>
            <div className="val">{txAmount} MATIC (simulated)</div>
          </div>
        </div>

        <div className="mm-footer">
          <button className="btn mm-cancel" onClick={onCancel}>Reject</button>
          <button className="btn mm-confirm" onClick={onConfirm}>Confirm</button>
        </div>
      </motion.div>
    </div>
  );
}

/* ---------- Fake Etherscan modal (shows tx details inline) ---------- */
function TxModal({ open, tx, onClose, details }) {
  if (!open || !tx) return null;
  return (
    <div className="mm-modal-backdrop">
      <motion.div className="mm-modal" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
        <div style={{ marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <strong style={{ color: "#eaf6ff" }}>Explorer — Transaction</strong>
          <button className="btn small" onClick={onClose}>Close</button>
        </div>
        <div style={{ fontSize: 13, color: "#cfe9ff" }}>
          <div style={{ marginBottom: 8 }}><strong>Tx Hash:</strong> <span className="muted">{tx}</span></div>
          <div style={{ marginBottom: 8 }}><strong>Block:</strong> <span className="muted">{details?.block || 1944000}</span></div>
          <div style={{ marginBottom: 8 }}><strong>Gas Used:</strong> <span className="muted">{details?.gas || "0.0021 MATIC"}</span></div>
          <div style={{ marginBottom: 8 }}><strong>Timestamp:</strong> <span className="muted">{details?.timestamp || nowISO()}</span></div>
        </div>
        <div style={{ marginTop: 12 }}>
          <a className="btn small" href={explorerFake(tx)} target="_blank" rel="noreferrer">Open in real explorer</a>
        </div>
      </motion.div>
    </div>
  );
}

/* ---------- Main App ---------- */
export default function App() {
  // connection + UI states
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState("");
  const [showMM, setShowMM] = useState(false);
  const [minting, setMinting] = useState(false);

  // tokens: { id, uri, tier, revoked:bool, txHash, revokeReason }
  const [tokens, setTokens] = useState([
    { id: 1122, uri: "https://nftradepass.app/metadata/1122", tier: "Gold", revoked: false, txHash: randTxHash() },
    { id: 2233, uri: "https://nftradepass.app/metadata/2233", tier: "Silver", revoked: false, txHash: randTxHash() },
    { id: 3344, uri: "https://nftradepass.app/metadata/3344", tier: "Bronze", revoked: true, txHash: randTxHash(), revokeReason: "Expired / replaced" }
  ]);

  const [selectedTokenId, setSelectedTokenId] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [simulateOwner, setSimulateOwner] = useState(false);
  const [tier, setTier] = useState("Silver");
  const [activeTx, setActiveTx] = useState(null);
  const [showTxModal, setShowTxModal] = useState(false);
  const [txDetails, setTxDetails] = useState(null);

  /* connect wallet (UI only) */
  const connectWallet = () => {
    setConnected(true);
    setStatus("Wallet connected ✅");
  };

  /* mint flow - show metamask modal first */
  const onMintClick = () => {
    if (!connected) return setStatus("⚠️ Connect wallet first!");
    setShowMM(true);
  };
  const mmCancel = () => {
    setShowMM(false);
    setStatus("Transaction rejected ❌");
  };

  /* confirm mint: create token object & fake tx */
  const mmConfirm = () => {
    setShowMM(false);
    setMinting(true);
    setStatus("Waiting for network confirmation...");
    setTimeout(() => {
      const id = randId();
      const tx = randTxHash();
      const uri = `https://nftradepass.app/metadata/${id}`;
      const newToken = { id, uri, tier, revoked: false, txHash: tx };
      setTokens((s) => [newToken, ...s]);
      setSelectedTokenId(id);
      setMinting(false);
      setStatus(`✅ Minted tokenId ${id} (${tier}) — tx ${tx.slice(0, 10)}...`);
      setActiveTx(tx);
      // fake tx details for explorer modal
      setTxDetails({ block: Math.floor(1900000 + Math.random() * 50000), gas: `${(0.001 + Math.random() * 0.01).toFixed(4)} MATIC`, timestamp: new Date().toISOString() });
      setShowTxModal(true);
    }, 1400);
  };

  /* verify selected token */
  const onVerifyClick = () => {
    if (!connected) return setStatus("⚠️ Connect wallet first!");
    if (!selectedTokenId) return setStatus("⚠️ Select a token first!");
    setVerifying(true);
    setStatus("Verifying on-chain...");
    setTimeout(() => {
      const t = tokens.find((x) => x.id === selectedTokenId);
      if (!t) setStatus("❌ Token not found");
      else if (t.revoked) setStatus(`❌ Token ${t.id} is revoked (${t.revokeReason || "no reason"})`);
      else setStatus(`✅ Token ${t.id} is valid`);
      setVerifying(false);
    }, 900);
  };

  /* simulate QR scanning */
  const simulateScan = (token) => {
    if (!token) return setStatus("⚠️ No token selected");
    setScanning(true);
    setScanResult(null);
    setStatus("Scanning QR...");
    setTimeout(() => {
      setScanning(false);
      setScanResult({ valid: !token.revoked, tokenId: token.id, uri: token.uri });
      setStatus(token.revoked ? `🔍 Scan: Token ${token.id} — REVOKED ❌` : `🔍 Scan: Token ${token.id} — Verified ✅`);
    }, 1400);
  };

  /* revoke with reason (owner only) */
  const revokeToken = (id) => {
    if (!simulateOwner) {
      setStatus("⚠️ Toggle 'Simulate as Owner' to revoke");
      return;
    }
    const reason = prompt("Enter revocation reason (short):", "Credential replaced/invalid");
    // cancel if user presses cancel
    if (reason === null) return setStatus("Revocation cancelled");
    setTokens((s) => s.map((t) => (t.id === id ? { ...t, revoked: true, revokeReason: reason } : t)));
    setStatus(`⚠️ Token ${id} revoked — ${reason}`);
    // reflect in selection if needed
    if (selectedTokenId === id) {
      setScanResult({ valid: false, tokenId: id, uri: tokens.find(x => x.id === id)?.uri });
    }
  };

  const unRevokeToken = (id) => {
    if (!simulateOwner) return setStatus("⚠️ Toggle 'Simulate as Owner' to un-revoke");
    setTokens((s) => s.map((t) => (t.id === id ? { ...t, revoked: false, revokeReason: null } : t)));
    setStatus(`✅ Token ${id} un-revoked`);
  };

  /* open tx modal inline */
  const openTx = (tx) => {
    const tok = tokens.find((x) => x.txHash === tx);
    setActiveTx(tx);
    setTxDetails(tok ? { block: Math.floor(1900000 + Math.random() * 50000), gas: `${(0.001 + Math.random() * 0.01).toFixed(4)} MATIC`, timestamp: new Date().toISOString() } : null);
    setShowTxModal(true);
  };

  /* download metadata JSON (client-side) */
  const downloadMetadata = (tok) => {
    const data = {
      name: `NFTradePass - ${tok.tier}`,
      description: `${tok.tier} Loyalty Pass — Demo`,
      image: `https://nftradepass.app/img/${tok.id}.png`,
      attributes: [{ trait_type: "Tier", value: tok.tier }, { trait_type: "TokenId", value: tok.id }]
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nftradepass_${tok.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app">
      <motion.h1 className="title" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        NFTradePass
      </motion.h1>
      <div className="tagline">Transforming Loyalty into Digital Value through NFTs</div>

      <div className="top-row">
        {!connected ? (
          <button className="btn connect" onClick={connectWallet}>Connect Wallet</button>
        ) : (
          <div className="wallet-info">Wallet Connected 🟢</div>
        )}

        <label className="owner-toggle">
          <input type="checkbox" checked={simulateOwner} onChange={(e) => setSimulateOwner(e.target.checked)} />
          <span> Simulate as Owner</span>
        </label>

        <div className="status-inline">{status}</div>
      </div>

      <div className="main-grid">
        <div className="left-panel">
          <div className="card small">
            <h4>Mint Options</h4>
            <div className="row">
              <label>Tier:</label>
              <select value={tier} onChange={(e) => setTier(e.target.value)}>
                <option>Gold</option>
                <option>Silver</option>
                <option>Bronze</option>
              </select>
            </div>
            <div style={{ marginTop: 10 }}>
              <button className="btn mint" onClick={onMintClick}>{minting ? "⏳ Minting..." : "🪙 Mint Credential"}</button>
            </div>
            <div className="hint">Mint creates tokenId + QR + fake tx.</div>
          </div>

          <div className="card small">
            <h4>Pre-Minted Tokens</h4>
            <div className="token-list">
              {tokens.map((t) => (
                <div key={t.id} className={`token-row ${t.revoked ? "revoked-row" : ""}`}>
                  <div>
                    <strong>{t.id}</strong> <span className="muted">({t.tier})</span>
                    {t.revoked && <span className="rev-badge">REVOKED</span>}
                  </div>
                  <div className="token-actions">
                    <button className="btn small" onClick={() => { setSelectedTokenId(t.id); setScanResult(null); setStatus(`Token ${t.id} selected`); }}>
                      Select
                    </button>
                    <button className="btn small" onClick={() => openTx(t.txHash)}>Tx</button>
                    <button className="btn small" onClick={() => downloadMetadata(t)}>Meta</button>
                    {simulateOwner && !t.revoked && <button className="btn small warn" onClick={() => revokeToken(t.id)}>Revoke</button>}
                    {simulateOwner && t.revoked && <button className="btn small" onClick={() => unRevokeToken(t.id)}>Unrevoke</button>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="right-panel">
          <div className="card qr-area">
            <h4>Credential QR</h4>

            {!selectedTokenId ? (
              <div className="qr-placeholder">Select or mint a credential to show QR</div>
            ) : (
              (() => {
                const tok = tokens.find((x) => x.id === selectedTokenId);
                if (!tok) return <div className="qr-placeholder">Token not found</div>;
                return (
                  <div className="qr-block">
                    <div className={`qr-wrap tier-${tok.tier.toLowerCase()}`}>
                      <QRCodeCanvas
                        value={`nftradepass://token/${tok.id}`}
                        size={156}
                        bgColor="#0b0f18"
                        fgColor={tok.revoked ? "#ff6b6b" : "#7ae1ff"}
                        level="H"
                      />
                      {scanning && <div className="scan-overlay"><div className="scan-bar" /></div>}
                    </div>

                    <div className="qr-meta">
                      <div><strong>Token:</strong> {tok.id} {tok.revoked && <span className="rev-badge-inline">REVOKED</span>}</div>
                      <div className="muted small">{tok.uri}</div>
                      {tok.revoked && tok.revokeReason && <div style={{ marginTop: 6, color: "var(--danger)" }}>Reason: {tok.revokeReason}</div>}
                      <div style={{ marginTop: 10 }}>
                        <button className="btn" onClick={() => simulateScan(tok)}>Simulate Scan</button>
                        <button className="btn" style={{ marginLeft: 8 }} onClick={() => { setSelectedTokenId(null); setScanResult(null); setStatus("Selection cleared"); }}>Clear</button>
                      </div>

                      <div style={{ marginTop: 8 }}>
                        <button className="btn small" onClick={() => openTx(tok.txHash)}>View Transaction</button>
                        <button className="btn small" onClick={() => downloadMetadata(tok)} style={{ marginLeft: 6 }}>Download Metadata</button>
                      </div>

                      {scanResult && (
                        <div className={`scan-result ${scanResult.valid ? "valid" : "invalid"}`}>
                          {scanResult.valid ? "Verified ✔️" : "REVOKED ❌"}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()
            )}
          </div>

          <div className="card">
            <h4>Verifier</h4>
            <p className="muted">Check token validity or use the QR scan above.</p>
            <div style={{ marginTop: 8 }}>
              <button className="btn verify" onClick={onVerifyClick}>{verifying ? "🔍 Checking..." : "✅ Verify Credential"}</button>
            </div>
          </div>
        </div>
      </div>

      <motion.div className="status-box" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <p>{status || "Ready — connect wallet and demo flows."}</p>
      </motion.div>

      <footer className="foot">⚡ Built for DevFusion Hackathon — NFTradePass</footer>

      <MetaMaskModal open={showMM} onConfirm={mmConfirm} onCancel={mmCancel} txAmount={"0.001"} />
      <TxModal open={showTxModal} tx={activeTx} onClose={() => setShowTxModal(false)} details={txDetails} />
    </div>
  );
}
