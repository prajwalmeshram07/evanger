import mongoose from 'mongoose';

const volunteerTeamSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Event",
    required: true,
  },
  leader: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  volunteers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  }],
  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "ChatRoom",
  }
}, { timestamps: true });

const VolunteerTeam = mongoose.model('VolunteerTeam', volunteerTeamSchema);
export default VolunteerTeam;
