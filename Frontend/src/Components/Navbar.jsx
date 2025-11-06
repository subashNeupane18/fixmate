import React, { useEffect, useState } from "react";
import { MessageCircle, UserCircle, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Navbar = () => {
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    const fetchParticipants = async () => {
      try {
        const res = await fetch(
          `http://localhost:5000/api/chat/participants/${userId}`
        );
        const data = await res.json();
        // Re-read seen/hidden maps each time to avoid stale state
        const seenKey = `chat_last_seen_${userId}`;
        const hiddenKey = `chat_hidden_${userId}`;
        let seenMap = {};
        let hiddenMap = {};
        try {
          seenMap = JSON.parse(localStorage.getItem(seenKey)) || {};
        } catch {}
        try {
          hiddenMap = JSON.parse(localStorage.getItem(hiddenKey)) || {};
        } catch {}
        let count = 0;
        const participants = Array.isArray(data) ? data : [];
        for (const p of participants) {
          const pid = p._id;
          const lastMsgTs = p.lastMessage?.timestamp
            ? new Date(p.lastMessage.timestamp).getTime()
            : 0;
          const seenTs = Number(seenMap[pid] || 0);
          const hiddenTs = Number(hiddenMap[pid] || 0);
          const hasUnread = lastMsgTs > seenTs;
          const isHiddenWithoutNew = hiddenTs > 0 && lastMsgTs <= hiddenTs;
          if (hasUnread && !isHiddenWithoutNew) count += 1;
        }
        setUnreadCount(count);
      } catch {}
    };

    fetchParticipants();
    const interval = setInterval(fetchParticipants, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    const confirmLogout = window.confirm("Are you sure you want to logout?");
    if (confirmLogout) {
      localStorage.removeItem("token");
      localStorage.removeItem("userId");
      navigate("/login");
    }
  };

  return (
    <nav className="bg-white shadow-md p-4 flex justify-between items-center">
      <h1 className="text-2xl font-bold text-blue-600">FixMate</h1>
      <div className="flex items-center gap-6">
        <button
          className="flex items-center gap-2 text-gray-600 hover:text-blue-500 transition-colors"
          title="Chats"
          onClick={() => navigate("/chats")}
        >
          <MessageCircle size={20} />
          <span className="relative">
            Chats
            {unreadCount > 0 && (
              <span className="absolute -top-2 -right-3 bg-red-600 text-white text-xs rounded-full px-2 py-0.5">
                {unreadCount}
              </span>
            )}
          </span>
        </button>

        <button
          className="flex items-center gap-2 text-gray-600 hover:text-blue-500 transition-colors"
          title="Profile"
          onClick={() => navigate("/profile")}
        >
          <UserCircle size={20} />
          <span>Profile</span>
        </button>

        <button
          className="flex items-center gap-2 text-gray-600 hover:text-red-500 transition-colors"
          title="Logout"
          onClick={handleLogout}
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
