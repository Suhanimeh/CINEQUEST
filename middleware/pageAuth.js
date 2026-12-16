
const jwt = require("jsonwebtoken");

function pageAuth(req, res, next) {
    const token = req.cookies?.cinequestToken;

    if (!token) {
        return res.redirect("/login");
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = { id: decoded.userId };

        next();

    } catch (error) {
        res.clearCookie("cinequestToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/"
        });

        return res.redirect("/login");
    }
}

module.exports = pageAuth;
