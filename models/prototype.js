
/**
 * @description wrapper for models to return promises versus executing immediately
 */

exports.Model = function(mongooseModel) {
  this.baseModel = mongooseModel;
};

/**
 * @method find
 * @description wraps mongodb find with a promise
 */

exports.Model.prototype.find = function(query, fields, options) {
  return this.baseModel.find(query, fields, options);
};

/**
 * @method findOne
 * @description wraps mongodb findOne with a promise
 */

exports.Model.prototype.findOne = function(query, fields, options) {
  return this.baseModel.findOne(query, fields, options);
};

/**
 * @method update
 * @description wraps mongodb updateOne with a promise
 */

exports.Model.prototype.update = function(query, document, options) {
  return this.baseModel.updateOne(query, document, options).then(function(result) {
    if (result.matchedCount === 0) {
      throw new Error('MongoDB - Cannot find Document');
    }
  });
};

/**
 * @method create
 * @description wraps mongodb create with a promise
 */

exports.Model.prototype.create = function(data) {
  return this.baseModel.create(data).catch(function(error) {
    if (error.message && error.message.match(/E11000/i)) {
      throw new Error('Duplicate Key Error');
    }
    throw error;
  });
};

/**
 * @method findOrCreate
 * @description searches for a document, otherwise creates it.
 */

exports.Model.prototype.findOrCreate = async function(query, document, options) {
  var result = await this.findOne(query);
  if (result && result !== null) {
    return result;
  }
  return this.create(document);
};
