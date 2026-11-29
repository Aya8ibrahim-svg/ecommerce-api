const authRoutes = require('express').Router();

const { login } = require('../controllers/users_controller');

authRoutes.post('/login', login);

module.exports = authRoutes;