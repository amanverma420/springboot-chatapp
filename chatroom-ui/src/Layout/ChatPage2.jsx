import React, { useEffect, useState, useRef } from "react";
import { useHistory } from "react-router-dom";
import SockJS from "sockjs-client";
import { over } from "stompjs";

var stompClient = null;

// Safe media helper function to extract type from base64 string
const getMediaType = (media) => {
  if (!media || typeof media !== "string" || !media.includes(";")) return null;
  const parts = media.split(";");
  if (parts.length === 0) return null;
  const mimeParts = parts[0].split(":");
  if (mimeParts.length < 2) return null;
  const typeParts = mimeParts[1].split("/");
  return typeParts[0];
};

export const ChatPage2 = () => {
  const history = useHistory();
  const messagesEndRef = useRef(null);

  const username = localStorage.getItem("chat-username") || "";
  if (username.trim().length === 0) {
    history.push("/login");
  }

  const [receiver, setReceiver] = useState("");
  const [message, setMessage] = useState("");
  const [media, setMedia] = useState("");
  const [tab, setTab] = useState("CHATROOM");
  const [publicChats, setPublicChats] = useState([]);
  const [privateChats, setPrivateChats] = useState(new Map());

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [publicChats, privateChats, tab]);

  const onMessageReceived = (payload) => {
    const payloadData = JSON.parse(payload.body);
    switch (payloadData.status) {
      case "JOIN":
        if (payloadData.senderName !== username) {
          if (!privateChats.get(payloadData.senderName)) {
            privateChats.set(payloadData.senderName, []);
            setPrivateChats(new Map(privateChats));
          }
          // Peer Discovery: Reply with our own JOIN status so they can add us
          if (stompClient) {
            stompClient.send(
              "/app/private-message",
              {},
              JSON.stringify({
                senderName: username,
                receiverName: payloadData.senderName,
                status: "JOIN"
              })
            );
          }
        }
        break;
      case "LEAVE":
        if (payloadData.senderName !== username) {
          if (privateChats.get(payloadData.senderName)) {
            privateChats.delete(payloadData.senderName);
            setPrivateChats(new Map(privateChats));
          }
        }
        break;
      case "MESSAGE":
        setPublicChats((prev) => [...prev, payloadData]);
        break;
      default:
        break;
    }
  };

  const onPrivateMessage = (payload) => {
    const payloadData = JSON.parse(payload.body);
    
    // Ignore private JOIN signals in messaging list but use them to add to direct messages
    if (payloadData.status === "JOIN") {
      if (!privateChats.has(payloadData.senderName)) {
        privateChats.set(payloadData.senderName, []);
        setPrivateChats(new Map(privateChats));
      }
      return;
    }

    if (privateChats.has(payloadData.senderName)) {
      const chatMessages = privateChats.get(payloadData.senderName);
      chatMessages.push(payloadData);
      privateChats.set(payloadData.senderName, chatMessages);
      setPrivateChats(new Map(privateChats));
    } else {
      let list = [payloadData];
      privateChats.set(payloadData.senderName, list);
      setPrivateChats(new Map(privateChats));
    }
  };

  const onConnect = () => {
    console.log("Connected");
    stompClient.subscribe("/chatroom/public", onMessageReceived);
    stompClient.subscribe(`/user/${username}/private`, onPrivateMessage);
    userJoin();
  };

  const onError = (err) => {
    console.log("err=>", err);
  };

  const handleLogout = () => {
    userLeft();
    localStorage.removeItem("chat-username");
    if (stompClient) {
      stompClient.disconnect(() => {
        console.log("Disconnected STOMP");
      });
    }
    history.push("/login");
    window.location.reload();
  };

  const userJoin = () => {
    let chatMessage = {
      senderName: username,
      status: "JOIN",
    };
    stompClient.send("/app/message", {}, JSON.stringify(chatMessage));
  };

  const userLeft = () => {
    let chatMessage = {
      senderName: username,
      status: "LEAVE",
    };
    stompClient.send("/app/message", {}, JSON.stringify(chatMessage));
  };

  const connect = () => {
    let backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:8080";
    if (backendUrl.endsWith("/")) {
      backendUrl = backendUrl.slice(0, -1);
    }
    let sock = new SockJS(`${backendUrl}/ws`);
    stompClient = over(sock);
    stompClient.connect({}, onConnect, onError);
  };

  useEffect(() => {
    connect();
    return () => {
      if (stompClient) {
        stompClient.disconnect();
      }
    };
  }, []);

  async function base64ConversionForImages(e) {
    if (e.target.files[0]) {
      getBase64(e.target.files[0]);
    }
  }

  function getBase64(file) {
    let reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = function () {
      setMedia(reader.result);
    };
    reader.onerror = function (error) {
      console.log("Error", error);
    };
  }

  const sendMessage = () => {
    if (message.trim().length > 0 || media) {
      stompClient.send(
        "/app/message",
        {},
        JSON.stringify({
          senderName: username,
          status: "MESSAGE",
          media: media,
          message: message,
        })
      );
      setMessage("");
      setMedia("");
    }
  };

  const sendPrivate = () => {
    if (message.trim().length > 0 || media) {
      if (stompClient) {
        let chatMessage = {
          senderName: username,
          receiverName: tab,
          message: message,
          media: media,
          status: "MESSAGE",
        };

        if (!privateChats.has(tab)) {
          privateChats.set(tab, []);
        }
        privateChats.get(tab).push(chatMessage);
        setPrivateChats(new Map(privateChats));

        stompClient.send(
          "/app/private-message",
          {},
          JSON.stringify(chatMessage)
        );
        setMessage("");
        setMedia("");
      }
    }
  };

  const tabReceiverSet = (name) => {
    setReceiver(name);
    setTab(name);
  };

  return (
    <div className="d-flex justify-content-center align-items-center w-100 h-100" style={{ minHeight: "100vh" }}>
      <div 
        className="glass-container d-flex p-0 overflow-hidden" 
        style={{
          width: "95vw",
          height: "90vh",
          maxWidth: "1200px",
          border: "1px solid rgba(255, 255, 255, 0.1)"
        }}
      >
        {/* Sidebar */}
        <div 
          className="glass-sidebar d-flex flex-column p-4" 
          style={{
            width: "300px",
            height: "100%",
            flexShrink: 0
          }}
        >
          {/* Header/Brand info */}
          <div className="d-flex align-items-center gap-2 mb-4">
            <div 
              className="d-flex align-items-center justify-content-center"
              style={{
                width: "40px",
                height: "40px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(168, 85, 247, 0.2))",
                border: "1px solid rgba(168, 85, 247, 0.3)"
              }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="#818cf8" className="bi bi-chat-heart" viewBox="0 0 16 16">
                <path d="M8 15c4.418 0 8-3.134 8-7s-3.582-7-8-7-8 3.134-8 7c0 1.76.743 3.37 1.97 4.6-.097 1.016-.417 2.13-.771 2.966-.079.186.074.394.273.362 2.256-.37 3.597-.938 4.18-1.234A9 9 0 0 0 8 15Zm0-9.007c1.664-1.711 5.825 1.283 0 5.132-5.825-3.85-1.664-6.843 0-5.132Z" />
              </svg>
            </div>
            <div>
              <h5 className="fw-bold mb-0 text-white" style={{ letterSpacing: "-0.5px" }}>VibeChat</h5>
              <span className="small text-success d-flex align-items-center gap-1">
                <span className="bg-success rounded-circle" style={{ width: "6px", height: "6px", display: "inline-block" }}></span>
                Connected
              </span>
            </div>
          </div>

          {/* User Profile */}
          <div className="glass-card p-3 mb-4 d-flex align-items-center gap-3">
            <div 
              className="d-flex align-items-center justify-content-center text-white fw-bold"
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "50%",
                background: "linear-gradient(135deg, #6366f1, #a855f7)",
                fontSize: "18px"
              }}
            >
              {username.charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <p className="small mb-0" style={{ color: "rgba(255, 255, 255, 0.55)" }}>Logged in as</p>
              <h6 className="fw-semibold text-white mb-0 text-truncate">{username}</h6>
            </div>
          </div>

          {/* Sidebar Sections */}
          <div className="flex-grow-1 overflow-y-auto mb-4 pe-1">
            <p className="small fw-bold text-uppercase tracking-wider mb-2" style={{ color: "rgba(255, 255, 255, 0.45)", letterSpacing: "0.5px" }}>Public Channels</p>
            <div 
              onClick={() => setTab("CHATROOM")}
              className={`d-flex align-items-center gap-2 p-3 mb-3 rounded-3 cursor-pointer transition ${
                tab === "CHATROOM" 
                  ? "bg-primary text-white" 
                  : "glass-card text-light"
              }`}
              style={{ cursor: "pointer", transition: "all 0.2s" }}
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" className="bi bi-hash" viewBox="0 0 16 16">
                <path d="M8.39 12.648a1.32 1.32 0 0 0-.083.25c-.027.113-.048.232-.062.354h1.92c-.014-.122-.035-.24-.062-.354a1.3 1.3 0 0 0-.083-.25H8.39zM11 5.077a.5.5 0 0 0-.5-.5h-1.906c.014.122.035.24.062.354.027.113.055.196.083.25h1.76a.5.5 0 0 0 .5-.5zM9.5 7.5a.5.5 0 0 0-.5-.5h-1.92a1.32 1.32 0 0 0 .083.25c.027.113.048.232.062.354h1.775a.5.5 0 0 0 .5-.5z" />
                <path fillRule="evenodd" d="M3.5 10.5a.5.5 0 0 1 .5-.5h1.76c-.028-.054-.056-.137-.083-.25a1.39 1.39 0 0 1-.062-.354H4a.5.5 0 0 1 0-1h1.775c.014-.122.035-.24.062-.354.027-.113.055-.196.083-.25H4a.5.5 0 0 1 0-1h1.92a1.39 1.39 0 0 1 .083-.25c.027-.113.048-.232.062-.354H4a.5.5 0 0 1 0-1h1.92c.013-.122.034-.24.061-.354a1.3 1.3 0 0 1 .084-.25H4a.5.5 0 0 1 0-1h1.906a.5.5 0 0 0 .5.5H8.5a.5.5 0 0 0 .5-.5h1.906a.5.5 0 0 1 .5.5h1.76c-.027.054-.055.137-.083.25a1.32 1.32 0 0 1-.062.354H15a.5.5 0 0 1 0 1h-1.775a1.32 1.32 0 0 1-.062.354c-.027.113-.056.196-.083.25H15a.5.5 0 0 1 0 1h-1.92a1.32 1.32 0 0 1-.083.25c-.027.113-.048.232-.062.354H15a.5.5 0 0 1 0 1h-1.92c-.014.122-.035.24-.062.354a1.32 1.32 0 0 1-.083.25H15a.5.5 0 0 1 0 1h-1.906a.5.5 0 0 0-.5-.5H8.5a.5.5 0 0 0-.5.5H6.094a.5.5 0 0 1-.5-.5h-1.76c.028-.054.056-.137.083-.25a1.32 1.32 0 0 1 .062-.354H3.5a.5.5 0 0 1 0-1z" />
              </svg>
              <span className="fw-semibold">Global Chatroom</span>
            </div>

            <p className="small fw-bold text-uppercase tracking-wider mb-2" style={{ color: "rgba(255, 255, 255, 0.45)", letterSpacing: "0.5px" }}>Direct Messages</p>
            {[...privateChats.keys()].length === 0 ? (
              <p className="small text-center py-2 fst-italic" style={{ color: "rgba(255, 255, 255, 0.45)" }}>No users online</p>
            ) : (
              <div className="d-flex flex-column gap-2">
                {[...privateChats.keys()].map((name, index) => (
                  <div
                    key={index}
                    onClick={() => tabReceiverSet(name)}
                    className={`d-flex align-items-center gap-2 p-3 rounded-3 cursor-pointer transition ${
                      tab === name 
                        ? "bg-primary text-white" 
                        : "glass-card text-light"
                    }`}
                    style={{ cursor: "pointer", transition: "all 0.2s" }}
                  >
                    <div 
                      className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                      style={{
                        width: "32px",
                        height: "32px",
                        background: tab === name ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.08)",
                        fontSize: "12px"
                      }}
                    >
                      {name.charAt(0).toUpperCase()}
                    </div>
                    <span className="fw-semibold text-truncate flex-grow-1">{name}</span>
                    <span className="bg-success rounded-circle" style={{ width: "8px", height: "8px" }}></span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="d-flex flex-column flex-grow-1" style={{ backgroundColor: "rgba(15, 23, 42, 0.2)" }}>
          {/* Header */}
          <div 
            className="d-flex align-items-center justify-content-between px-4 py-3" 
            style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}
          >
            <div>
              <h5 className="fw-bold mb-0 text-white">
                {tab === "CHATROOM" ? "Global Chatroom" : `@ ${tab}`}
              </h5>
              <p className="small mb-0" style={{ color: "rgba(255, 255, 255, 0.55)" }}>
                {tab === "CHATROOM" ? "Public broadcast channel" : "End-to-end direct chat"}
              </p>
            </div>
            <button 
              type="button" 
              className="glass-button-secondary py-2 px-3 small d-flex align-items-center gap-2"
              onClick={handleLogout}
            >
              <span>Logout</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" className="bi bi-box-arrow-right" viewBox="0 0 16 16">
                <path fillRule="evenodd" d="M10 12.5a.5.5 0 0 1-.5.5h-8a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5h8a.5.5 0 0 1 .5.5v2a.5.5 0 0 0 1 0v-2A1.5 1.5 0 0 0 9.5 2h-8A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h8a1.5 1.5 0 0 0 1.5-1.5v-2a.5.5 0 0 0-1 0v2z"/>
                <path fillRule="evenodd" d="M15.854 8.354a.5.5 0 0 0 0-.708l-3-3a.5.5 0 0 0-.708.708L14.293 7.5H5.5a.5.5 0 0 0 0 1h8.793l-2.147 2.146a.5.5 0 0 0 .708.708l3-3z"/>
              </svg>
            </button>
          </div>

          {/* Messages Feed */}
          <div 
            className="flex-grow-1 p-4 d-flex flex-column gap-3 overflow-y-auto"
            style={{ minHeight: "200px" }}
          >
            {tab === "CHATROOM" ? (
              publicChats.length === 0 ? (
                <div className="m-auto text-center p-5" style={{ color: "rgba(255, 255, 255, 0.55)" }}>
                  <p className="fs-5 fw-medium">No messages yet</p>
                  <p className="small">Be the first one to say hello!</p>
                </div>
              ) : (
                publicChats.map((msg, idx) => {
                  const isMe = msg.senderName === username;
                  const isImage = getMediaType(msg.media) === "image";
                  const isVideo = getMediaType(msg.media) === "video";
                  return (
                    <div className={`d-flex ${isMe ? "justify-content-end" : "justify-content-start"}`} key={idx}>
                      <div className="d-flex flex-column" style={{ maxWidth: "70%" }}>
                        {!isMe && (
                          <span className="small mb-1 ms-2 fw-semibold" style={{ color: "#a5b4fc" }}>{msg.senderName}</span>
                        )}
                        <div 
                          className="p-3"
                          style={{
                            borderRadius: "16px",
                            borderBottomLeftRadius: isMe ? "16px" : "4px",
                            borderBottomRightRadius: isMe ? "4px" : "16px",
                            background: isMe 
                              ? "linear-gradient(135deg, #6366f1, #4f46e5)" 
                              : "rgba(255, 255, 255, 0.05)",
                            border: isMe ? "none" : "1px solid rgba(255, 255, 255, 0.06)",
                            color: isMe ? "#ffffff" : "#f1f5f9"
                          }}
                        >
                          {msg.message && <p className="mb-0 fs-6" style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{msg.message}</p>}
                          {msg.media && (
                            <div className={`${msg.message ? "mt-2" : ""}`}>
                              {isImage && (
                                <img src={msg.media} alt="" style={{ maxWidth: "100%", maxHeight: "250px", borderRadius: "10px" }} />
                              )}
                              {isVideo && (
                                <video width="100%" height="auto" controls style={{ maxHeight: "250px", borderRadius: "10px" }}>
                                  <source src={msg.media} />
                                </video>
                              )}
                              {!isImage && !isVideo && (
                                <a href={msg.media} download="Attachment" target="_blank" rel="noreferrer" className="btn btn-sm btn-light mt-1">
                                  Download File
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )
            ) : (
              !privateChats.get(tab) || privateChats.get(tab).length === 0 ? (
                <div className="m-auto text-center p-5" style={{ color: "rgba(255, 255, 255, 0.55)" }}>
                  <p className="fs-5 fw-medium">Direct Chat started with {tab}</p>
                  <p className="small">Send a private message to start the conversation.</p>
                </div>
              ) : (
                privateChats.get(tab).map((msg, idx) => {
                  const isMe = msg.senderName === username;
                  const isImage = getMediaType(msg.media) === "image";
                  const isVideo = getMediaType(msg.media) === "video";
                  return (
                    <div className={`d-flex ${isMe ? "justify-content-end" : "justify-content-start"}`} key={idx}>
                      <div className="d-flex flex-column" style={{ maxWidth: "70%" }}>
                        <div 
                          className="p-3"
                          style={{
                            borderRadius: "16px",
                            borderBottomLeftRadius: isMe ? "16px" : "4px",
                            borderBottomRightRadius: isMe ? "4px" : "16px",
                            background: isMe 
                              ? "linear-gradient(135deg, #a855f7, #9333ea)" 
                              : "rgba(255, 255, 255, 0.05)",
                            border: isMe ? "none" : "1px solid rgba(255, 255, 255, 0.06)",
                            color: isMe ? "#ffffff" : "#f1f5f9"
                          }}
                        >
                          {msg.message && <p className="mb-0 fs-6" style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{msg.message}</p>}
                          {msg.media && (
                            <div className={`${msg.message ? "mt-2" : ""}`}>
                              {isImage && (
                                <img src={msg.media} alt="" style={{ maxWidth: "100%", maxHeight: "250px", borderRadius: "10px" }} />
                              )}
                              {isVideo && (
                                <video width="100%" height="auto" controls style={{ maxHeight: "250px", borderRadius: "10px" }}>
                                  <source src={msg.media} />
                                </video>
                              )}
                              {!isImage && !isVideo && (
                                <a href={msg.media} download="Attachment" target="_blank" rel="noreferrer" className="btn btn-sm btn-light mt-1">
                                  Download File
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Media Select Preview */}
          {media && (
            <div className="px-4 py-2 border-top border-secondary bg-dark bg-opacity-25">
              <div className="position-relative d-inline-block rounded overflow-hidden" style={{ width: "120px", height: "90px", border: "1px solid rgba(255,255,255,0.15)" }}>
                {getMediaType(media) === "image" ? (
                  <img src={media} alt="Preview" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : getMediaType(media) === "video" ? (
                  <video src={media} style={{ width: "100%", height: "100%", objectFit: "cover" }} muted />
                ) : (
                  <div className="d-flex align-items-center justify-content-center h-100 bg-secondary text-white small">File attached</div>
                )}
                <button 
                  type="button" 
                  onClick={() => setMedia("")} 
                  className="btn btn-sm btn-danger d-flex align-items-center justify-content-center position-absolute top-0 end-0 m-1 rounded-circle"
                  style={{ width: "20px", height: "20px", padding: 0 }}
                >
                  &times;
                </button>
              </div>
            </div>
          )}

          {/* Message Input Box */}
          <div 
            className="p-4" 
            style={{ borderTop: "1px solid rgba(255, 255, 255, 0.08)", background: "rgba(11, 15, 25, 0.4)" }}
          >
            <div className="d-flex gap-2">
              <div className="position-relative flex-grow-1">
                <input
                  type="text"
                  className="form-control glass-input w-100 py-3"
                  placeholder="Type a message..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyUp={(e) => {
                    if (e.key === "Enter") {
                      tab === "CHATROOM" ? sendMessage() : sendPrivate();
                    }
                  }}
                />
              </div>

              {/* Attach File Button */}
              <label 
                htmlFor="file-attachment" 
                className="glass-button-secondary d-flex align-items-center justify-content-center"
                style={{ cursor: "pointer", width: "50px", height: "50px", padding: 0 }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" className="bi bi-paperclip" viewBox="0 0 16 16">
                  <path d="M4.5 3a2.5 2.5 0 0 1 5 0v9a1.5 1.5 0 0 1-3 0V5a.5.5 0 0 1 1 0v7a.5.5 0 0 0 1 0V3a1.5 1.5 0 1 0-3 0v9a2.5 2.5 0 0 0 5 0V5a.5.5 0 0 1 1 0v7a3.5 3.5 0 1 1-7 0V3z" />
                </svg>
              </label>
              <input
                id="file-attachment"
                type="file"
                className="d-none"
                onChange={(e) => base64ConversionForImages(e)}
              />

              {/* Send Button */}
              <button 
                type="button" 
                className="glass-button-primary d-flex align-items-center justify-content-center"
                style={{ width: "50px", height: "50px", padding: 0 }}
                onClick={tab === "CHATROOM" ? sendMessage : sendPrivate}
              >
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor" className="bi bi-send-fill" viewBox="0 0 16 16">
                  <path d="M15.964.686a.5.5 0 0 0-.65-.65L.767 5.855H.766l-.452.18a.5.5 0 0 0-.082.887l.41.26.001.002 4.995 3.178 3.178 4.995.002.001.26.41a.5.5 0 0 0 .886-.083l6-15Zm-1.833 1.89L6.637 10.07l-.215-.338a.5.5 0 0 0-.154-.154l-.338-.215 7.494-7.494 1.178-.471-.47 1.178Z"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
