import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Navbar from "./Navbar";
import {
  MessageCircle,
  Users,
  BadgeCheck,
  Briefcase,
  Phone,
  Mail,
  MapPin,
} from "lucide-react";

const WorkerDashboard = () => {
  const [user, setUser] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [messages, setMessages] = useState([]);
  const [selectedReceiver, setSelectedReceiver] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [newRequests, setNewRequests] = useState({});
  const [showRequests, setShowRequests] = useState(false);
  const messageEndRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUserProfile = async () => {
      const userId = localStorage.getItem("userId");
      const token = localStorage.getItem("token");

      if (!userId || !token) {
        setErrorMessage("Unauthorized. Please log in again.");
        return;
      }

      try {
        const response = await axios.get(
          `http://localhost:5000/api/users/${userId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const userData = response.data;
        if (userData.role === "worker" && userData.status !== "approved") {
          navigate("/pending");
        } else {
          setUser(userData);
        }
      } catch (error) {
        console.error("Error fetching user:", error);
        setErrorMessage("Error fetching user data.");
      }
    };

    fetchUserProfile();
  }, [navigate]);

  // Fetch chat participants (customers)
  useEffect(() => {
    const fetchParticipants = async () => {
      if (!user) return;
      try {
        const res = await axios.get(
          `http://localhost:5000/api/chat/participants/${user._id}`
        );
        setParticipants(res.data);
      } catch (err) {
        setParticipants([]);
      }
    };
    fetchParticipants();
  }, [user]);

  const fetchMessages = async (userId, receiverId) => {
    if (!receiverId) {
      console.log("Receiver ID is missing");
      return;
    }

    try {
      const response = await axios.get(
        `http://localhost:5000/api/messages/${userId}/${receiverId}`
      );
      setMessages(response.data);
    } catch (error) {
      console.error("Error fetching messages:", error);
    }
  };

  // Polling to fetch new messages every 3 seconds
  useEffect(() => {
    const intervalId = setInterval(() => {
      if (user && selectedReceiver) {
        fetchMessages(user._id, selectedReceiver);
      }
    }, 3000); // Adjust polling interval as needed

    // Clear interval when the component is unmounted
    return () => clearInterval(intervalId);
  }, [user, selectedReceiver]);

  useEffect(() => {
    // Scroll to the bottom whenever new messages are added
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Track new message requests
  useEffect(() => {
    if (!user) return;
    const fetchNewRequests = async () => {
      try {
        const res = await axios.get(
          `http://localhost:5000/api/chat/participants/${user._id}`
        );
        // Mark as new if participant has no messages yet
        const requests = {};
        for (const p of res.data) {
          const msgRes = await axios.get(
            `http://localhost:5000/api/messages/${user._id}/${p._id}`
          );
          if (!msgRes.data || msgRes.data.length === 0) {
            requests[p._id] = true;
          }
        }
        setNewRequests(requests);
      } catch (err) {
        setNewRequests({});
      }
    };
    fetchNewRequests();
  }, [user, participants]);

  // Delete chat handler
  const handleDeleteChat = async (participantId) => {
    try {
      await axios.delete(
        `http://localhost:5000/api/chat/${user._id}/${participantId}`
      );
      setParticipants(participants.filter((p) => p._id !== participantId));
    } catch (err) {
      alert("Failed to delete chat.");
    }
  };

  const newRequestCount = Object.keys(newRequests).length;

  if (errorMessage) {
    return (
      <div className="text-center text-red-600">
        <p>{errorMessage}</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
        <div className="text-center text-gray-600 bg-white/70 backdrop-blur rounded-2xl px-6 py-4 shadow">
          Loading your dashboard...
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-6 md:p-10">
        <div className="max-w-6xl mx-auto space-y-8">
          {/* Header card */}
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10" />
            <div className="relative p-6 md:p-8 flex flex-col md:flex-row md:items-center gap-6">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl overflow-hidden ring-2 ring-indigo-200">
                  {user.photo ? (
                    <img
                      src={`http://localhost:5000/uploads/${user.photo}`}
                      className="w-full h-full object-cover"
                      alt={user.name}
                    />
                  ) : (
                    <div className="w-full h-full grid place-items-center bg-indigo-100 text-indigo-700 text-3xl font-bold">
                      {user.name ? user.name[0].toUpperCase() : "👤"}
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
                      {user.name}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        user.status === "approved"
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      <BadgeCheck size={14} /> {user.status}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-gray-600">
                    <span className="inline-flex items-center gap-1">
                      <Mail size={16} /> {user.email}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Phone size={16} /> {user.contact}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={16} /> {user.address}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick stats */}
              <div className="grid grid-cols-3 gap-3 ml-auto">
                <div className="rounded-xl bg-white border border-gray-100 p-3 text-center shadow-sm">
                  <div className="text-xs text-gray-500">Total Chats</div>
                  <div className="mt-1 text-xl font-bold text-gray-800 flex items-center justify-center gap-1">
                    <Users size={18} className="text-indigo-500" />{" "}
                    {participants.length}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-gray-100 p-3 text-center shadow-sm">
                  <div className="text-xs text-gray-500">New Requests</div>
                  <div className="mt-1 text-xl font-bold text-gray-800 flex items-center justify-center gap-1">
                    <MessageCircle size={18} className="text-rose-500" />{" "}
                    {newRequestCount}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-gray-100 p-3 text-center shadow-sm">
                  <div className="text-xs text-gray-500">Services</div>
                  <div className="mt-1 text-xl font-bold text-gray-800 flex items-center justify-center gap-1">
                    <Briefcase size={18} className="text-emerald-500" />
                    {Array.isArray(user.servicesOffered)
                      ? user.servicesOffered.length
                      : user.servicesOffered
                      ? 1
                      : 0}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Services offered */}
          <div className="grid md:grid-cols-3 gap-6">
            <div className="md:col-span-2 rounded-2xl bg-white shadow-xl p-6">
              <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <Briefcase size={18} className="text-indigo-500" /> Services
                Offered
              </h3>
              <div className="mt-4">
                {(() => {
                  const services = Array.isArray(user.servicesOffered)
                    ? user.servicesOffered
                    : user.servicesOffered
                    ? [user.servicesOffered]
                    : [];
                  return services.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {services.map((service, index) => (
                        <span
                          key={index}
                          className="px-3 py-1 rounded-full text-sm bg-indigo-50 text-indigo-700 border border-indigo-100"
                        >
                          {service}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-gray-500 text-sm">
                      No services offered yet.
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Chats panel */}
            <div className="rounded-2xl bg-white shadow-xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                  <MessageCircle size={18} className="text-rose-500" /> Chats
                </h3>
                <button
                  className="relative bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-2 rounded-lg text-sm shadow"
                  onClick={() => setShowRequests((prev) => !prev)}
                >
                  {showRequests ? "Hide Messages" : "View Messages"}
                  {newRequestCount > 0 && (
                    <span className="ml-2 inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white">
                      {newRequestCount}
                    </span>
                  )}
                </button>
              </div>

              {showRequests && (
                <div className="mt-4 space-y-3">
                  {participants.length === 0 ||
                  participants.every(
                    (p) => !p.lastMessage || !p.lastMessage.text
                  ) ? (
                    <div className="text-gray-500 text-sm">
                      No messages yet.
                    </div>
                  ) : (
                    participants
                      .filter((p) => p.lastMessage && p.lastMessage.text)
                      .map((p) => (
                        <div
                          key={p._id}
                          className="flex items-center gap-4 p-3 rounded-xl border border-gray-100 bg-gradient-to-r from-white to-indigo-50/40 hover:shadow-md transition-shadow"
                        >
                          <img
                            src={`http://localhost:5000/uploads/${p.photo}`}
                            alt={p.name}
                            className="w-12 h-12 rounded-full object-cover border"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-gray-800 truncate">
                              {p.name}
                            </div>
                            <div className="text-xs text-gray-500 truncate">
                              {p.email}
                            </div>
                            {newRequests[p._id] && (
                              <span className="inline-block mt-1 text-[11px] text-rose-700 bg-rose-100 px-2 py-0.5 rounded-full">
                                New message request
                              </span>
                            )}
                          </div>
                          <button
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm shadow"
                            onClick={() => navigate(`/chat/${p._id}`)}
                          >
                            Open Chat
                          </button>
                        </div>
                      ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkerDashboard;
