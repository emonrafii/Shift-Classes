const jwt = require('jsonwebtoken');

const TOKEN_COOKIE = 'adminToken';
const TOKEN_EXPIRES_IN = '1d';

const createToken = (admin) => {
    return jwt.sign({
            sub: admin._id.toString(),
            role: 'admin'
        }, process.env.JWT_SECRET, {expiresIn: TOKEN_EXPIRES_IN}
    );
};
const setTokenCookie = (res, token) => {
    res.cookie(TOKEN_COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 24 * 60 * 60 * 1000,
        path: '/'
    });
};
const clearTokenCookie = (res) => {
    res.clearCookie(TOKEN_COOKIE, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/'
    });
};
const requireAdmin = (req, res, next) => {
    const token = req.cookies[TOKEN_COOKIE];
    if (!token) {
        return res.status(401).json({
            message: 'admin login required'
        });
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.role !== 'admin' || !decoded.sub) {
            return res.status(401).json({
                message: 'invalid admin token'
            });
        }
        req.adminId = decoded.sub;
        next();
    } catch (error) {
        return res.status(401).json({
            message: 'admin session is invalid or expired'
        });
    }
};

module.exports = {createToken, setTokenCookie, clearTokenCookie, requireAdmin};