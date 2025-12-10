const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const bodyParser = require("body-parser");

const app = express();
app.use(cors());
app.use(bodyParser.json());

// TODO: yaha apna real email + app password use karo (Gmail app password)
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "learnrefill@gmail.com",
    pass: "jzav uqay zwtf glmp", // Gmail App Password, normal password mat daalna
  },
});

// ICS (calendar invite) generate helper
function buildICS({ summary, description, startDate }) {
  const dtStart =
    startDate.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  return `
BEGIN:VCALENDAR
VERSION:2.0
CALSCALE:GREGORIAN
METHOD:REQUEST
BEGIN:VEVENT
DTSTART:${dtStart}
DTEND:${dtStart}
SUMMARY:${summary}
DESCRIPTION:${description}
END:VEVENT
END:VCALENDAR
`.trim();
}

// API: send reminder email
app.post("/send-reminder", async (req, res) => {
  try {
    const { toEmail, toName, fromName, title, description, dateTimeISO } =
      req.body;

    if (!toEmail || !title || !dateTimeISO) {
      return res
        .status(400)
        .json({ success: false, message: "Missing fields" });
    }

    const startDate = new Date(dateTimeISO);

    const icsContent = buildICS({
      summary: title,
      description: description || "",
      startDate,
    });

    // Google Calendar URL (user click kare to direct event create page open)
    const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      title
    )}&details=${encodeURIComponent(description || "")}&dates=${
      startDate.toISOString().replace(/[-:]/g, "").split(".")[0]
    }Z/${startDate.toISOString().replace(/[-:]/g, "").split(".")[0]}Z`;

    const mailOptions = {
      from: `"${fromName || "Reminder App"}" <yourgmail@gmail.com>`,
      to: toEmail,
      subject: `Reminder from ${fromName || "your friend"}: ${title}`,
      text: `
Hi ${toName || ""},

${fromName || "Your friend"} sent you a reminder:

Title: ${title}
Description: ${description || "-"}

Date & Time: ${startDate.toString()}

Click here to add to Google Calendar:
${googleCalendarUrl}
`,
      alternatives: [
        {
          contentType: "text/calendar; method=REQUEST",
          content: icsContent,
        },
      ],
      icalEvent: {
        filename: "invite.ics",
        method: "REQUEST",
        content: icsContent,
      },
    };

    await transporter.sendMail(mailOptions);

    res.json({ success: true, message: "Reminder email sent" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error sending email" });
  }
});

const PORT = 4000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
