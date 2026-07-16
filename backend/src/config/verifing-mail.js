import nodeMailer from "nodemailer";

export const verify = async (token, email) => {
  //!Step1- Create a transport
  const transport = nodeMailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.AUTH_USER,
      pass: process.env.AUTH_PASS,
    },
  });

  //! Step2- Configure A mail
  const mailConfiguration = {
    from: process.env.AUTH_USER,
    to: email,
    subject: "Verification Email",
    html: `
  <h1>Welcome user</h1>
  <p>Please verify yourself</p>
  <a  href= 'http://localhost:5173/verify-email/${token}'><button>Verify</button></a>
  `,
  };

  //! Step3- Send a Mail
  transport.sendMail(mailConfiguration, (err, info) => {
    if (err) {
      throw new Error(err);
    }
    console.log("Email sent successfully", info);
  });
};
