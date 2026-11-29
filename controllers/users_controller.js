const bcrypt = require('bcryptjs');
const userModel = require('../models/User');
const jwt = require('jsonwebtoken');

const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. validate input
        if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
            return res.status(400).json({
                status: 400,
                message: 'Email and password are required.'
            });
        }

        // 2. find user (password is select:false, so ask for it)
        const user = await userModel
            .findOne({ email: email.trim().toLowerCase() })
            .select("+password");
        if (!user) {
            return res.status(401).json({
                status: 401,
                message: 'Invalid email or password.'
            });
        }

        // 3. compare password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({
                status: 401,
                message: 'Invalid email or password.'
            });
        }

        // 4. check if user is verified
        if (user.isVerified === false) {
            return res.status(403).json({
                status: 403,
                message: 'Please verify your email first.'
            });
        }

        // 5. token
        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET_KEY, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
        return res.status(200).json({
            status: 200,
            message: 'Login successful.',
            token: token,
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
            }
        });
    } catch (err) {
        console.error('login error:', err);
        return res.status(500).json({
            status: 500,
            message: 'internal server error'
        });
    }

}

module.exports = {
    login,
};