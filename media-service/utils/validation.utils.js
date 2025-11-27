const Joi = require("joi");

const validationPostCreation = (data) => {
  const schema = Joi.object({
    title: Joi.string().min(5).max(100).required(),
    description: Joi.string().min(10).max(500).required(),
  });

  return schema.validate(data);
};

module.exports = { validationPostCreation };
