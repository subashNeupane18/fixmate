import mongoose from "mongoose";
import Chat from "../model/messageModel.js";
import User from "../model/userModel.js";
import { createEmailTransporter } from "../utils/email.js";

export const sendMessage = async (req, res) => {
  try {
    console.log("Received sendMessage:", req.body);
    console.log("Received file:", req.file);

    if (
      !mongoose.Types.ObjectId.isValid(req.body.senderId) ||
      !mongoose.Types.ObjectId.isValid(req.body.receiverId)
    ) {
      return res.status(400).json({ error: "Invalid sender or receiver ID" });
    }

    const senderId = new mongoose.Types.ObjectId(req.body.senderId);
    const receiverId = new mongoose.Types.ObjectId(req.body.receiverId);
    const text = req.body.text || "";
    const image = req.file ? req.file.filename : null;

    let chat = await Chat.findOne({
      participants: { $all: [senderId, receiverId], $size: 2 },
    });

    const newMessage = {
      senderId,
      receiverId,
      text,
      image,
    };

    const isFirstMessage = !chat;
    if (!chat) {
      chat = new Chat({
        participants: [senderId, receiverId],
        messages: [newMessage],
      });
    } else {
      chat.messages.push(newMessage);
    }

    const savedChat = await chat.save();
    const lastMessage = savedChat.messages[savedChat.messages.length - 1];

    req.io
      .to(String(senderId))
      .to(String(receiverId))
      .emit("newMessage", {
        ...lastMessage.toObject(),
        image: lastMessage.image ? `/uploads/${lastMessage.image}` : null,
      });

    // If this was the first message (new chat), send email to the receiver
    if (isFirstMessage) {
      try {
        const receiver = await User.findById(receiverId);
        const sender = await User.findById(senderId);
        if (receiver?.email) {
          const transporter = createEmailTransporter();
          await transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: receiver.email,
            subject: "You may have a new work request",
            text: `Hi ${
              receiver.name || "there"
            },\n\nYou may have a new work request from ${
              sender?.name || "a user"
            } on Sewamate. Please check your dashboard/chat for details.\n\nBest regards,\nSewamate Team`,
          });
        }
      } catch (mailErr) {
        console.error("Failed to send first-message notification:", mailErr);
      }
    }

    res.status(201).json(savedChat);
  } catch (err) {
    console.error("SendMessage error:", err);
    res
      .status(500)
      .json({ error: "Failed to send message", details: err.message });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { userId, receiverId } = req.params;

    const chat = await Chat.findOne({
      participants: { $all: [userId, receiverId], $size: 2 },
    }).sort({ "messages.timestamp": 1 });

    if (!chat) {
      return res.json([]);
    }

    const messages = chat.messages.map((msg) => ({
      ...msg.toObject(),
      image: msg.image ? `/uploads/${msg.image}` : null,
    }));

    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch messages" });
  }
};

export const getChatParticipants = async (req, res) => {
  try {
    const { userId } = req.params;
    // Find all chats where this user is a participant
    const chats = await Chat.find({ participants: userId });

    // Build map: otherParticipantId -> lastMessage
    const otherIdToLastMessage = new Map();
    const participantIds = new Set();
    chats.forEach((chat) => {
      const lastMessage = chat.messages?.[chat.messages.length - 1] || null;
      chat.participants.forEach((pid) => {
        const pidStr = pid.toString();
        if (pidStr !== userId) {
          participantIds.add(pidStr);
          if (lastMessage) {
            otherIdToLastMessage.set(pidStr, lastMessage);
          }
        }
      });
    });

    // Fetch user details for these participants
    const users = await User.find(
      { _id: { $in: Array.from(participantIds) } },
      "name photo email"
    );

    // Attach last message info
    const result = users.map((u) => {
      const lm = otherIdToLastMessage.get(u._id.toString());
      return {
        _id: u._id,
        name: u.name,
        photo: u.photo,
        email: u.email,
        lastMessage: lm
          ? {
              senderId: lm.senderId?.toString?.() || lm.senderId,
              receiverId: lm.receiverId?.toString?.() || lm.receiverId,
              text: lm.text || "",
              image: lm.image || null,
              timestamp: lm.timestamp,
            }
          : null,
      };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch chat participants" });
  }
};
