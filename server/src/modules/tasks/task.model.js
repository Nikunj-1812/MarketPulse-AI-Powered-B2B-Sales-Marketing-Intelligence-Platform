import mongoose from 'mongoose';

export const STORED_TASK_STATUSES = Object.freeze([
  'Pending',
  'In Progress',
  'Completed',
]);

export const ALL_TASK_STATUSES = Object.freeze([
  'Pending',
  'In Progress',
  'Completed',
  'Overdue',
]);

export const TASK_PRIORITIES = Object.freeze(['Low', 'Medium', 'High']);

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: 2,
      maxlength: 180,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1500,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task assignee is required'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    companyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      default: null,
    },
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      default: null,
    },
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: 'Medium',
    },
    dueAt: {
      type: Date,
      required: [true, 'Task due date is required'],
    },
    status: {
      type: String,
      enum: STORED_TASK_STATUSES,
      default: 'Pending',
      required: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

taskSchema.index({ assignedTo: 1, status: 1, dueAt: 1 });
taskSchema.index({ companyId: 1 });
taskSchema.index({ leadId: 1 });
taskSchema.index({ dueAt: 1 });

export const Task = mongoose.model('Task', taskSchema);
