module.exports = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) return res.status(401).json({ msg: "Unauthorized" });
        if (allowedRoles.includes(req.user.role_name)) {
            next();
        } else {
            res
                .status(403)
                .json({
                    msg: "Access denied. Required role: " + allowedRoles.join(" or "),
                });
        }
    };
};