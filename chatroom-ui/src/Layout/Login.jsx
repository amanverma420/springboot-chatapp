import React, { useState } from "react";
import { useHistory } from "react-router-dom";

export const Login = () => {
  const history = useHistory();
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");

  const handleLogin = () => {
    if (!username || username.trim().length === 0) {
      setError("Please enter a username to connect.");
      return;
    }
    localStorage.setItem("chat-username", username.trim());
    history.push("/chat");
    window.location.reload();
  };

  return (
    <div className="d-flex align-items-center justify-content-center w-100 h-100" style={{ minHeight: "100vh" }}>
      <div 
        className="glass-container p-5 text-center d-flex flex-column align-items-center"
        style={{
          width: "90%",
          maxWidth: "420px",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          animation: "fadeIn 0.6s ease-out"
        }}
      >
        {/* Logo Icon */}
        <div 
          className="d-flex align-items-center justify-content-center mb-4"
          style={{
            width: "64px",
            height: "64px",
            borderRadius: "16px",
            background: "linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(168, 85, 247, 0.2))",
            border: "1px solid rgba(168, 85, 247, 0.3)",
            boxShadow: "0 8px 24px rgba(99, 102, 241, 0.2)"
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="32"
            height="32"
            fill="currentColor"
            className="bi bi-chat-heart-fill text-indigo-400"
            viewBox="0 0 16 16"
            style={{ color: "#818cf8" }}
          >
            <path d="M8 15c4.418 0 8-3.134 8-7s-3.582-7-8-7-8 3.134-8 7c0 1.76.743 3.37 1.97 4.6-.097 1.016-.417 2.13-.771 2.966-.079.186.074.394.273.362 2.256-.37 3.597-.938 4.18-1.234A9 9 0 0 0 8 15Zm0-9.007c1.664-1.711 5.825 1.283 0 5.132-5.825-3.85-1.664-6.843 0-5.132Z" />
          </svg>
        </div>

        <h2 className="fw-bold mb-1" style={{ letterSpacing: "-0.5px", color: "#ffffff" }}>VibeChat</h2>
        <p className="text-secondary mb-4 fs-6">Connect instantly. Chat beautifully.</p>

        <div className="w-100 mb-3">
          <input
            type="text"
            className="form-control glass-input text-center fs-5"
            placeholder="Enter your username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (error) setError("");
            }}
            onKeyUp={(e) => {
              if (e.key === "Enter") handleLogin();
            }}
            autoFocus
          />
        </div>

        {error && (
          <div className="text-danger small mb-3 animate-fade-in">
            {error}
          </div>
        )}

        <button 
          type="button" 
          className="glass-button-primary w-100 py-3 fs-6 mt-2 d-flex align-items-center justify-content-center gap-2"
          onClick={handleLogin}
        >
          <span>Connect to Server</span>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-arrow-right" viewBox="0 0 16 16">
            <path fillRule="evenodd" d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8z"/>
          </svg>
        </button>
      </div>
    </div>
  );
};
