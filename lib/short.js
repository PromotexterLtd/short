/**
 * @list dependencies
 */

var ID = require('short-id')
  , mongoose = require('mongoose')
  , ShortURLModule = require('../models/ShortURL');
const shortid = require('shortid');

var ShortURL; // populated in connect()

/**
 * @configure short-id
 */

ID.configure({
  length: 1, // for testing only
  algorithm: 'sha1',
  salt: Math.random
});

/**
 * @method connect
 * @param {String} mongdb Mongo DB String to connect to
 */

exports.connect = function(mongodb, options) {
  if (!exports.connection) {
    exports.connection = mongoose.createConnection(mongodb, options);
  }
  ShortURL = ShortURLModule.init(exports.connection);
  return exports.connection;
};

/**
 * @method generate
 * @param {Object} options Must at least include a `URL` attribute
 */
var maxRetry = 100;
exports.generate = async function(document, numberOfRetries) {
  if (numberOfRetries === undefined) numberOfRetries = 0;

  document['data'] = document.data || null;

  try {
    if (document.hasOwnProperty('hash') && numberOfRetries === 0) {
      return await ShortURL.create(document);
    } else {
      document['hash'] = shortid.generate().substring(0, 6);
      return await ShortURL.findOrCreate({ URL: document.URL }, document, {});
    }
  } catch (error) {
    if (numberOfRetries > maxRetry) {
      console.log('MAX RETRY......');
      throw error;
    }
    console.log('Duplicate Key: Generate New.....', document['hash']);
    return exports.generate(document, numberOfRetries + 1);
  }
};

/**
 * @method retrieve
 * @param {Object} options Must at least include a `hash` attribute
 */

exports.retrieve = async function(hash) {
  var query = { hash: hash }
    , update = { $inc: { hits: 1 } }
    , options = {};

  var ShortURLObject = await ShortURL.findOne(query);
  if (!ShortURLObject) {
    throw new Error('MongoDB - Cannot find Document');
  }
  ShortURL.update(query, update, options); // fire-and-forget hit counter increment
  return ShortURLObject;
};

/**
 * @method update
 * @param {String} hash - must include a `hash` attribute
 * @param {Object} updates - must include either a `URL` or `data` attribute
 */

exports.update = async function(hash, updates) {
  var doc = await ShortURL.findOne({ hash: hash });
  if (updates.URL) {
    doc.URL = updates.URL;
  }
  if (updates.data) {
    doc.data = extend(doc.data, updates.data);
    doc.markModified('data'); //Required by mongoose, as data is of Mixed type
  }
  return doc.save();
};

/**
 * @method hits
 * @param {Object} options Must at least include a `hash` attribute
 */

exports.hits = async function(hash) {
  var ShortURLObject = await ShortURL.findOne({ hash: hash });
  if (!ShortURLObject) {
    throw new Error('MongoDB - Cannot find Document');
  }
  return ShortURLObject.hits;
};

/**
 * @method list
 * @description List all Shortened URLs
 */

exports.list = function() {
  return ShortURL.find({});
};

/**
 * @method extend
 * @description Private function to extend objects
 * @param {Object} original The original object to extend
 * @param {Object} updated The updates; new keys are added, existing updated
 */

var extend = function(original, updates) {
  Object.keys(updates).forEach(function(key) {
    original[key] = updates[key];
  });
  return original;
};
