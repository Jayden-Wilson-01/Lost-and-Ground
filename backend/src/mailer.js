// Development stand-in for sending email: the message is printed in the API terminal instead.
// To send real emails later, replace the body of sendEmail (e.g. with nodemailer and an SMTP service).
// Don't use this in production - it would write password reset links into the server logs.

export async function sendEmail({ to, subject, text }) {
  console.log(`\n----- Email to ${to} -----\nSubject: ${subject}\n\n${text}\n----- End of email -----\n`);
}
