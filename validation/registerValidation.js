const joi =require('joi')

const registerSchema=joi.object({
   username:joi.string().min(3).max(10).required(),
   email:joi.string().email().required(),
   password:joi.string().min(8).required(),
   phone:joi.string().length(11).required()

})


//function middleware
const validateRegister = (req, res, next) => {                    //next ,دا برامتر بستدعيه من اكسبريس هدفه تقول ان كل تمام مفيش ايرورauth 
  const result = registerSchema.validate(req.body);

  if (result.error) {
    return res.status(400).json({
      message: result.error.details[0].message,
    });
  }

  next();
};

module.exports = { validateRegister };
