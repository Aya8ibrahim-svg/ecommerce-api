const validate = (schema, source = 'body') => (req, res, next) => {
    const { error, value } = schema.validate(req[source] || {}, {
        abortEarly: false,   // report ALL errors, not just the first
        stripUnknown: true,  // drop fields that are not in the schema
    });

    if (error) {
        return res.status(400).json({
            status: 400,
            message: 'Validation failed.',
            errors: error.details.map((d) => ({
                field: d.path.join('.'),
                message: d.message,
            })),
        });
    }

    if (source === 'body') req.body = value; // the controller gets clean data
    next();
};

module.exports = validate;