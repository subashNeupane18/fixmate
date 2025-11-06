import { createEmailTransporter } from "../utils/email.js";

export const sendWorkNotificationEmail = async (req, res) => {
  const { workerEmail, workerName } = req.body;
  if (!workerEmail) {
    return res.status(400).json({ error: "Worker email is required." });
  }

  try {
    // Configure transporter (use your SMTP credentials)
    const transporter = createEmailTransporter();

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: workerEmail,
      subject: "New Work Available!",
      text: `Hi ${
        workerName || ""
      },\n\nYou may have a new work available on Sewamate. Please check your dashboard for details.\n\nBest regards,\nSewamate Team`,
    };

    await transporter.sendMail(mailOptions);
    res.json({ success: true, message: "Email sent successfully." });
  } catch (err) {
    console.error("Email error:", err);
    res.status(500).json({ error: "Failed to send email." });
  }
};
