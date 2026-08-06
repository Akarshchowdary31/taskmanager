const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
    try {
        const authorization = req.header("Authorization");
        const token = authorization && authorization.replace(/^Bearer\s+/i, "");

        if (!token) {
            return res.status(401).json({
                message: "Access Denied",
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = decoded;

        next();
    } catch (error) {
        res.status(401).json({
            message: "Invalid Token",
        });
    }
};

module.exports = authMiddleware;
