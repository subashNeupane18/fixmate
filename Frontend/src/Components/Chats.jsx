import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "./Navbar";

const API_BASE_URL = "http://localhost:5000";

const Chats = () => {
  const navigate = useNavigate();
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [role, setRole] = useState("");
  const [userId, setUserId] = useState("");

  useEffect(() => {
    const init = async () => {
      const uid = localStorage.getItem("userId");
      if (!uid) {
        setError("Please log in again.");
        setLoading(false);
        return;
      }
      setUserId(uid);
      try {
        const token = localStorage.getItem("token");
        const res = await fetch(`${API_BASE_URL}/api/users/${uid}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const user = await res.json();
          setRole(user.role || "");
        }
      } catch {}

      await fetchParticipants(uid);
      const interval = setInterval(() => fetchParticipants(uid), 5000);
      return () => clearInterval(interval);
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchParticipants = async (uid) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/api/chat/participants/${uid}`);
      const data = await res.json();
      const seenKey = `chat_last_seen_${uid}`;
      const hiddenKey = `chat_hidden_${uid}`;
      const seenMap = (() => {
        try {
          return JSON.parse(localStorage.getItem(seenKey)) || {};
        } catch {
          return {};
        }
      })();
      const hiddenMap = (() => {
        try {
          return JSON.parse(localStorage.getItem(hiddenKey)) || {};
        } catch {
          return {};
        }
      })();
      const processed = (Array.isArray(data) ? data : [])
        .map((p) => {
          const lastTs = p.lastMessage?.timestamp
            ? new Date(p.lastMessage.timestamp).getTime()
            : 0;
          const seenTs = Number(seenMap[p._id] || 0);
          const hiddenTs = Number(hiddenMap[p._id] || 0);
          const unread = lastTs > seenTs;
          const hidden = hiddenTs > 0 && lastTs <= hiddenTs;
          return { ...p, unread, hidden, lastTs };
        })
        .filter((p) => !p.hidden);
      setParticipants(processed);
    } catch (e) {
      setError("Failed to load chats");
    } finally {
      setLoading(false);
    }
  };

  const handleEndChat = (participantId) => {
    if (!userId) return;
    const hiddenKey = `chat_hidden_${userId}`;
    const stored = localStorage.getItem(hiddenKey);
    const map = stored ? JSON.parse(stored) : {};
    map[participantId] = Date.now();
    localStorage.setItem(hiddenKey, JSON.stringify(map));
    setParticipants((prev) => prev.filter((p) => p._id !== participantId));
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-3xl mx-auto p-4">
        <button
          onClick={() => navigate(-1)}
          className="mb-4 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
        >
          ← Back
        </button>
        <h1 className="text-2xl font-semibold text-gray-800 mb-4">My Chats</h1>
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {error}
          </div>
        )}
        {loading ? (
          <div className="py-10 text-center text-gray-500">Loading...</div>
        ) : participants.length === 0 ? (
          <div className="py-10 text-center text-gray-500">No chats yet.</div>
        ) : (
          <ul className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
            {participants.map((user) => (
              <li
                key={user._id}
                className="p-4 flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  {user.photo ? (
                    <img
                      src={`${API_BASE_URL}/uploads/${user.photo}`}
                      alt={user.name}
                      className="w-10 h-10 rounded-full object-cover border"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold">
                      {user.name ? user.name[0].toUpperCase() : "👤"}
                    </div>
                  )}
                  <div>
                    <div className="font-medium text-gray-800">{user.name}</div>
                    {user.email && (
                      <div className="text-xs text-gray-500">{user.email}</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => navigate(`/chat/${user._id}`)}
                    className="relative px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    View Chat
                    {user.unread && (
                      <span className="absolute -top-2 -right-2 bg-red-600 text-white text-xs rounded-full px-1.5 py-0.5">
                        1
                      </span>
                    )}
                  </button>
                  {role === "worker" && (
                    <button
                      onClick={() => handleEndChat(user._id)}
                      className="px-3 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                      title="Hide this chat until a new message arrives"
                    >
                      End Chat
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
};

export default Chats;
