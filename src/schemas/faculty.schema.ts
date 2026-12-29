import mongoose from 'mongoose';

const facultySchema = new mongoose.Schema({
  uid: String,
  name: String,
  department: { type: String, required: true },
});

export default facultySchema;
