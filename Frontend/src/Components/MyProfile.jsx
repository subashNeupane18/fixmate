import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Camera,
  Loader,
  UserCircle,
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Settings,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

const MyProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newPhoto, setNewPhoto] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const navigate = useNavigate();

  const fetchProfile = async () => {
    try {
      const { data } = await axios.get("http://localhost:5000/api/users/me", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      setProfile(data);
    } catch (error) {
      console.error("Failed to fetch profile", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setNewPhoto(e.target.files[0]);
    }
  };

  const handleUpdatePhoto = async (e) => {
    e.preventDefault();
    if (!newPhoto) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("photo", newPhoto);

    try {
      const { data } = await axios.put(
        "http://localhost:5000/api/users/me/photo",
        formData,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      setProfile((prevProfile) => ({
        ...prevProfile,
        photo: data.photo,
      }));
      setNewPhoto(null);
    } catch (error) {
      console.error("Failed to update photo", error);
    } finally {
      setIsUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-900 via-purple-900 to-blue-900 p-4">
        {/* Floating particles background */}
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full animate-float"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                width: `${Math.random() * 50 + 10}px`,
                height: `${Math.random() * 50 + 10}px`,
                background: `radial-gradient(circle, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 70%)`,
                animationDuration: `${Math.random() * 10 + 10}s`,
                animationDelay: `${Math.random() * 5}s`,
              }}
            />
          ))}
        </div>

        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="relative">
            <div className="w-24 h-24 rounded-full bg-indigo-700/20 animate-pulse"></div>
            <div className="absolute -inset-2 border-2 border-dashed border-white/20 rounded-full animate-spin"></div>
          </div>
          <div className="h-4 w-48 bg-indigo-700/20 rounded-full animate-pulse"></div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-900 via-purple-900 to-blue-900 p-4">
        {/* Floating particles background */}
        <div className="absolute inset-0 overflow-hidden">
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full animate-float"
              style={{
                top: `${Math.random() * 100}%`,
                left: `${Math.random() * 100}%`,
                width: `${Math.random() * 50 + 10}px`,
                height: `${Math.random() * 50 + 10}px`,
                background: `radial-gradient(circle, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 70%)`,
                animationDuration: `${Math.random() * 10 + 10}s`,
                animationDelay: `${Math.random() * 5}s`,
              }}
            />
          ))}
        </div>

        <div className="text-center p-8 bg-white/10 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl max-w-md">
          <div className="w-16 h-16 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
            <Settings className="text-red-400" size={24} />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Profile Error</h2>
          <p className="text-indigo-200 mb-6">
            We couldn't load your profile information.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl hover:opacity-90 transition-opacity shadow-lg"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 p-6 md:p-10">
        <div className="max-w-3xl mx-auto space-y-8">
          {/* Header card */}
          <div className="relative overflow-hidden rounded-2xl bg-white shadow-xl p-8 flex flex-col items-center gap-6">
            <div className="w-24 h-24 rounded-2xl overflow-hidden ring-2 ring-indigo-200 mb-2 relative">
              {profile.photo ? (
                <img
                  src={`http://localhost:5000/uploads/${profile.photo}`}
                  className="w-full h-full object-cover"
                  alt={profile.name}
                />
              ) : (
                <div className="w-full h-full grid place-items-center bg-indigo-100 text-indigo-700 text-3xl font-bold">
                  {profile.name ? profile.name[0].toUpperCase() : "👤"}
                </div>
              )}
              <label
                htmlFor="photo-upload"
                className="absolute bottom-2 right-2 bg-white border border-indigo-200 rounded-full p-2 shadow cursor-pointer hover:bg-indigo-50 transition-colors"
              >
                <Camera size={20} className="text-indigo-600" />
                <input
                  id="photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
            <div className="text-center">
              <h2 className="text-2xl md:text-3xl font-bold text-gray-800">
                {profile.name}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700 mt-2">
                {profile.role}
              </span>
            </div>
            <button
              onClick={() => navigate(-1)}
              className="absolute top-6 left-6 flex items-center gap-2 text-indigo-600 hover:text-indigo-800 font-medium transition-colors group"
            >
              <ArrowLeft
                size={18}
                className="group-hover:-translate-x-1 transition-transform"
              />
              Back
            </button>
          </div>

          {/* Details grid */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <UserCircle size={16} className="text-indigo-400" /> Personal
                  Information
                </h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <Mail
                      size={18}
                      className="text-indigo-400 mt-0.5 flex-shrink-0"
                    />
                    <div>
                      <p className="text-xs text-gray-400">Email</p>
                      <p className="font-medium text-gray-800">
                        {profile.email || "Not provided"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone
                      size={18}
                      className="text-indigo-400 mt-0.5 flex-shrink-0"
                    />
                    <div>
                      <p className="text-xs text-gray-400">Contact</p>
                      <p className="font-medium text-gray-800">
                        {profile.contact || "Not provided"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Calendar
                      size={18}
                      className="text-indigo-400 mt-0.5 flex-shrink-0"
                    />
                    <div>
                      <p className="text-xs text-gray-400">Joined</p>
                      <p className="font-medium text-gray-800">
                        {profile.createdAt
                          ? new Date(profile.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              }
                            )
                          : "N/A"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <MapPin size={16} className="text-indigo-400" /> Location &
                  Services
                </h3>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <MapPin
                      size={18}
                      className="text-indigo-400 mt-0.5 flex-shrink-0"
                    />
                    <div>
                      <p className="text-xs text-gray-400">Address</p>
                      <p className="font-medium text-gray-800">
                        {profile.address || "Not provided"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-indigo-400 mt-0.5 flex-shrink-0"
                    >
                      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                      <circle cx="12" cy="10" r="3"></circle>
                    </svg>
                    <div>
                      <p className="text-xs text-gray-400">Location</p>
                      <p className="font-medium text-gray-800">
                        {profile.location?.coordinates?.join(", ") || "Unknown"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="text-indigo-400 mt-0.5 flex-shrink-0"
                    >
                      <rect
                        x="2"
                        y="7"
                        width="20"
                        height="14"
                        rx="2"
                        ry="2"
                      ></rect>
                      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                    </svg>
                    <div>
                      <p className="text-xs text-gray-400">Services</p>
                      <p className="font-medium text-gray-800">
                        {(() => {
                          const services = Array.isArray(
                            profile.servicesOffered
                          )
                            ? profile.servicesOffered
                            : profile.servicesOffered
                            ? [profile.servicesOffered]
                            : [];
                          return services.length > 0
                            ? services.join(", ")
                            : "None";
                        })()}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Photo Upload Form */}
          {newPhoto && (
            <form onSubmit={handleUpdatePhoto} className="animate-fade-in">
              <div className="p-5 bg-white rounded-2xl border border-gray-100 shadow-sm">
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-4">
                  New Photo Preview
                </h3>
                <div className="flex flex-col items-center space-y-5">
                  <div className="relative rounded-full p-1 bg-gradient-to-tr from-indigo-500 to-purple-500">
                    <img
                      src={URL.createObjectURL(newPhoto)}
                      alt="Preview"
                      className="w-24 h-24 rounded-full object-cover border-4 border-white/30"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isUploading}
                    className={`w-full max-w-xs flex justify-center items-center py-3 px-6 rounded-xl text-white font-medium transition-all ${
                      isUploading
                        ? "bg-indigo-700/50 cursor-not-allowed"
                        : "bg-indigo-600 hover:bg-indigo-700 shadow-lg"
                    }`}
                  >
                    {isUploading ? (
                      <>
                        <Loader className="animate-spin mr-2" size={18} />
                        Uploading...
                      </>
                    ) : (
                      "Update Profile Picture"
                    )}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
