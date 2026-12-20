import mongoose, { Schema, type Document, type Types } from 'mongoose';
import type {
  OwnershipInput,
  OwnershipResult,
  RegretAnalysisResult,
} from '../modules/calculations/types.js';

export type ScenarioKind = 'custom' | 'optimistic' | 'realistic' | 'pessimistic';

export interface IScenario extends Document {
  userId: Types.ObjectId;
  simulationId: Types.ObjectId;
  scenarioName: string;
  notes?: string;
  kind: ScenarioKind;
  assumptions: OwnershipInput;
  results: OwnershipResult;
  regretAnalysis: RegretAnalysisResult;
  createdAt: Date;
  updatedAt: Date;
}

const scenarioSchema = new Schema<IScenario>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    simulationId: { type: Schema.Types.ObjectId, ref: 'Simulation', required: true, index: true },
    scenarioName: { type: String, required: true, trim: true, maxlength: 120 },
    notes: { type: String, trim: true, maxlength: 500 },
    kind: {
      type: String,
      enum: ['custom', 'optimistic', 'realistic', 'pessimistic'],
      default: 'custom',
    },
    assumptions: { type: Schema.Types.Mixed, required: true },
    results: { type: Schema.Types.Mixed, required: true },
    regretAnalysis: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

scenarioSchema.index({ userId: 1, simulationId: 1, createdAt: 1 });

export const ScenarioModel = mongoose.model<IScenario>('Scenario', scenarioSchema);
