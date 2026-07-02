const Task = require('../models/Task');
const Event = require('../models/Event');

// @desc    Create a new task
// @route   POST /api/tasks/event/:eventId
// @access  Private (Organizer/Admin)
exports.createTask = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const { title, department, assignedTo, priority } = req.body;

    const task = await Task.create({
      eventId: req.params.eventId,
      title,
      department,
      assignedTo,
      priority
    });

    // Populate assigned users for returning
    await task.populate('assignedTo', 'name email');

    res.status(201).json({ success: true, data: task });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Get all tasks for an event
// @route   GET /api/tasks/event/:eventId
// @access  Private (Organizer/Admin/Volunteer)
exports.getEventTasks = async (req, res, next) => {
  try {
    const eventId = req.params.eventId;
    const event = await Event.findById(eventId);
    if (!event) return res.status(404).json({ success: false, message: 'Event not found' });

    const isVolunteer = event.volunteers.includes(req.user.id);
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin' && !isVolunteer) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    const tasks = await Task.find({ eventId })
      .populate('assignedTo', 'name email')
      .sort('-createdAt');

    res.status(200).json({ success: true, count: tasks.length, data: tasks });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};

// @desc    Update task status
// @route   PUT /api/tasks/:id/status
// @access  Private (Organizer/Admin/Assigned Volunteer)
exports.updateTaskStatus = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' });

    const event = await Event.findById(task.eventId);

    const isAssigned = task.assignedTo.includes(req.user.id);
    if (event.organizer.toString() !== req.user.id && req.user.role !== 'admin' && !isAssigned) {
      return res.status(401).json({ success: false, message: 'Not authorized' });
    }

    task.status = req.body.status;
    await task.save();

    await task.populate('assignedTo', 'name email');

    res.status(200).json({ success: true, data: task });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
};
