const jwt = require('jsonwebtoken');
const userModel = require('../models/User');

const protect = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                status: 401,
                message: 'Unauthorized.'
            });
        }
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET_KEY
        );
        const user = await userModel.findById(decoded.id).select('-password');
        if (!user) {
            return res.status(401).json({
                status: 401,
                message: 'User not found',
            });
        }
        if (user.isVerified === false) {
            return res.status(403).json({
                status: 403,
                message: 'Please verify your email first.',
            });
        }
        req.user = user;
        next();
    } catch (e) {
        if (e.name === 'JsonWebTokenError' || e.name === 'TokenExpiredError') {
            return res.status(401).json({
                status: 401,
                message: 'Invalid or expired token.'
            });
        }
        next(e);
    }
};

module.exports = { protect };